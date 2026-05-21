#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# Backfill Cache-Control on existing S3 images for the nursing site
#
# Why: Lighthouse flagged all 17 images on magnus-group.s3.amazonaws.com as
# having no Cache-Control header. The S3 PUT calls that uploaded them didn't
# set the metadata. This script re-copies every object onto itself with
# `Cache-Control: public, max-age=31536000, immutable` attached so browsers
# can cache aggressively. The actual image bytes are unchanged.
#
# Requirements:
#   - AWS CLI v2 installed and configured (aws sts get-caller-identity works)
#   - Credentials with s3:GetObject + s3:PutObject + s3:PutObjectAcl on the
#     magnus-group bucket
#
# Usage:
#   bash scripts/s3-set-cache-control.sh                # dry-run (no changes)
#   bash scripts/s3-set-cache-control.sh --apply        # actually apply
#
# Re-runnable — copying an object onto itself with new metadata is idempotent.
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

BUCKET="magnus-group"
PREFIX="nursing/"
CACHE_VALUE="public, max-age=31536000, immutable"

DRY="--dryrun"
if [[ "${1:-}" == "--apply" ]]; then
  DRY=""
  echo "Mode: APPLY (writing metadata changes)"
else
  echo "Mode: DRY-RUN (use --apply to write)"
fi

# 1) JPEG/WebP/PNG images — Cache-Control + correct Content-Type per ext
for ext in jpg jpeg JPG JPEG; do
  echo ">> images *.${ext}"
  aws s3 cp "s3://${BUCKET}/${PREFIX}" "s3://${BUCKET}/${PREFIX}" \
    --recursive ${DRY} \
    --metadata-directive REPLACE \
    --cache-control "${CACHE_VALUE}" \
    --content-type "image/jpeg" \
    --exclude "*" --include "*.${ext}"
done

for ext in png PNG; do
  echo ">> images *.${ext}"
  aws s3 cp "s3://${BUCKET}/${PREFIX}" "s3://${BUCKET}/${PREFIX}" \
    --recursive ${DRY} \
    --metadata-directive REPLACE \
    --cache-control "${CACHE_VALUE}" \
    --content-type "image/png" \
    --exclude "*" --include "*.${ext}"
done

for ext in webp WEBP; do
  echo ">> images *.${ext}"
  aws s3 cp "s3://${BUCKET}/${PREFIX}" "s3://${BUCKET}/${PREFIX}" \
    --recursive ${DRY} \
    --metadata-directive REPLACE \
    --cache-control "${CACHE_VALUE}" \
    --content-type "image/webp" \
    --exclude "*" --include "*.${ext}"
done

for ext in svg SVG; do
  echo ">> images *.${ext}"
  aws s3 cp "s3://${BUCKET}/${PREFIX}" "s3://${BUCKET}/${PREFIX}" \
    --recursive ${DRY} \
    --metadata-directive REPLACE \
    --cache-control "${CACHE_VALUE}" \
    --content-type "image/svg+xml" \
    --exclude "*" --include "*.${ext}"
done

# 2) PDFs (book/program PDFs) — shorter cache, they change between editions
for ext in pdf PDF; do
  echo ">> pdfs *.${ext}"
  aws s3 cp "s3://${BUCKET}/${PREFIX}" "s3://${BUCKET}/${PREFIX}" \
    --recursive ${DRY} \
    --metadata-directive REPLACE \
    --cache-control "public, max-age=86400" \
    --content-type "application/pdf" \
    --exclude "*" --include "*.${ext}"
done

echo
echo "Done. To verify: curl -I https://magnus-group.s3.amazonaws.com/nursing/banner/nursing-1.jpg"
echo "Expect:  Cache-Control: public, max-age=31536000, immutable"
