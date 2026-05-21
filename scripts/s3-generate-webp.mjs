#!/usr/bin/env node
/* eslint-disable no-console */
// ─────────────────────────────────────────────────────────────────────────────
// Generate WebP variants for every JPG/PNG under materials/ on S3 and upload
// them alongside the originals (same key, new .webp extension).
//
// Why: Lighthouse estimates ~500 KiB savings on the homepage alone from WebP
// conversion. Generating server-side and uploading once is far cheaper than
// proxying through a Next.js route per request.
//
// After running this, the originals remain (so existing <img src="...jpg">
// keeps working), and a sibling .webp exists at the same key. The site code
// can then opt-in image-by-image to <picture><source srcset="<key>.webp"/>...
// </picture> markup, or you can add a global toWebPSiblingUrl() helper in
// lib/cms.ts that swaps the extension when the visible <img> renders.
//
// Requirements:
//   - Node 18+
//   - npm i @aws-sdk/client-s3 sharp     (sharp is already in node_modules)
//   - AWS credentials in env (AWS_ACCESS_KEY_ID + AWS_SECRET_ACCESS_KEY) or
//     a configured profile (set AWS_PROFILE).
//
// Usage:
//   node scripts/s3-generate-webp.mjs                # dry-run, lists files
//   node scripts/s3-generate-webp.mjs --apply        # actually convert+upload
//   node scripts/s3-generate-webp.mjs --apply --prefix materials/authors/  # subset
// ─────────────────────────────────────────────────────────────────────────────

import { S3Client, ListObjectsV2Command, GetObjectCommand, PutObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import sharp from "sharp";

const BUCKET = "magnus-group";
const DEFAULT_PREFIX = "materials/";
const QUALITY = 82;
const CACHE_VALUE = "public, max-age=31536000, immutable";

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const prefixIdx = args.indexOf("--prefix");
const PREFIX = prefixIdx !== -1 && args[prefixIdx + 1] ? args[prefixIdx + 1] : DEFAULT_PREFIX;

const s3 = new S3Client({ region: process.env.AWS_REGION || "us-east-1" });

async function* listAll(prefix) {
  let token;
  do {
    const res = await s3.send(new ListObjectsV2Command({ Bucket: BUCKET, Prefix: prefix, ContinuationToken: token }));
    for (const obj of res.Contents ?? []) yield obj;
    token = res.IsTruncated ? res.NextContinuationToken : undefined;
  } while (token);
}

async function streamToBuffer(stream) {
  const chunks = [];
  for await (const c of stream) chunks.push(c);
  return Buffer.concat(chunks);
}

async function alreadyExists(key) {
  try {
    await s3.send(new HeadObjectCommand({ Bucket: BUCKET, Key: key }));
    return true;
  } catch (e) {
    if (e?.name === "NotFound" || e?.$metadata?.httpStatusCode === 404) return false;
    throw e;
  }
}

console.log(`Mode: ${APPLY ? "APPLY" : "DRY-RUN"}  Bucket: ${BUCKET}  Prefix: ${PREFIX}  Quality: ${QUALITY}`);

let scanned = 0;
let willConvert = 0;
let alreadyHasWebp = 0;
let skipped = 0;
let bytesIn = 0;
let bytesOut = 0;

for await (const obj of listAll(PREFIX)) {
  scanned++;
  const key = obj.Key;
  if (!/\.(jpe?g|png)$/i.test(key)) { skipped++; continue; }
  const webpKey = key.replace(/\.(jpe?g|png)$/i, ".webp");
  if (await alreadyExists(webpKey)) { alreadyHasWebp++; continue; }

  willConvert++;
  console.log(`  ${APPLY ? "→" : "·"} ${key}  =>  ${webpKey}`);
  if (!APPLY) continue;

  const get = await s3.send(new GetObjectCommand({ Bucket: BUCKET, Key: key }));
  const inputBuf = await streamToBuffer(get.Body);
  bytesIn += inputBuf.length;

  let webpBuf;
  try {
    webpBuf = await sharp(inputBuf).rotate().webp({ quality: QUALITY, effort: 6 }).toBuffer();
  } catch (e) {
    console.warn(`    ! skipping (sharp failed): ${e.message}`);
    continue;
  }
  bytesOut += webpBuf.length;

  await s3.send(new PutObjectCommand({
    Bucket: BUCKET,
    Key: webpKey,
    Body: webpBuf,
    ContentType: "image/webp",
    CacheControl: CACHE_VALUE,
  }));
}

const savedKiB = ((bytesIn - bytesOut) / 1024).toFixed(1);
const reduction = bytesIn > 0 ? (((bytesIn - bytesOut) / bytesIn) * 100).toFixed(1) : "0";
console.log("");
console.log(`Scanned: ${scanned}`);
console.log(`Eligible (jpg/png without webp sibling): ${willConvert}`);
console.log(`Already had a webp sibling: ${alreadyHasWebp}`);
console.log(`Other (non-image, etc.): ${skipped}`);
if (APPLY && willConvert > 0) {
  console.log(`Total in:  ${(bytesIn / 1024).toFixed(1)} KiB`);
  console.log(`Total out: ${(bytesOut / 1024).toFixed(1)} KiB`);
  console.log(`Saved:     ${savedKiB} KiB  (${reduction}%)`);
}
