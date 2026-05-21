# ─────────────────────────────────────────────────────────────────────────────
# PowerShell port of s3-set-cache-control.sh — for systems without WSL/bash.
#
# Backfills `Cache-Control: public, max-age=31536000, immutable` on every
# image under nursing/ in the magnus-group S3 bucket. Re-copies each object
# onto itself with new metadata (image bytes unchanged).
#
# Usage (run from the project root, d:\nextjs\nursing):
#   .\scripts\s3-set-cache-control.ps1            # dry-run, no changes
#   .\scripts\s3-set-cache-control.ps1 -Apply     # actually apply
#
# Requires AWS CLI v2 configured (aws sts get-caller-identity must work).
# ─────────────────────────────────────────────────────────────────────────────
param(
  [switch]$Apply
)

$ErrorActionPreference = 'Stop'

$Bucket      = 'magnus-group'
$Prefix      = 'nursing/'
$CacheImages = 'public, max-age=31536000, immutable'
$CachePdfs   = 'public, max-age=86400'
$S3Uri       = "s3://$Bucket/$Prefix"

if ($Apply) { Write-Host "Mode: APPLY (writing metadata changes)" -ForegroundColor Yellow }
else        { Write-Host "Mode: DRY-RUN (use -Apply to write)"     -ForegroundColor Cyan   }

function Update-S3Group {
  param(
    [string[]]$Extensions,
    [string]$ContentType,
    [string]$CacheControl
  )

  # Build a flat string[] of args, then splat with @args. Avoids the PowerShell
  # quirk where ArrayList splatting can serialize single-element arrays
  # character-by-character to the native command's argv.
  $argList = @(
    's3', 'cp', $S3Uri, $S3Uri,
    '--recursive',
    '--metadata-directive', 'REPLACE',
    '--cache-control',      $CacheControl,
    '--content-type',       $ContentType,
    '--exclude',            '*'
  )
  if (-not $Apply) { $argList += '--dryrun' }
  foreach ($e in $Extensions) {
    $argList += @('--include', "*.$e")
  }
  $argList = [string[]]$argList

  Write-Host ">> $ContentType   ($($Extensions -join ', '))"
  & aws.exe @argList
  if ($LASTEXITCODE -ne 0) { throw "aws s3 cp failed with exit code $LASTEXITCODE" }
}

Update-S3Group -Extensions @('jpg','jpeg','JPG','JPEG') -ContentType 'image/jpeg'    -CacheControl $CacheImages
Update-S3Group -Extensions @('png','PNG')               -ContentType 'image/png'     -CacheControl $CacheImages
Update-S3Group -Extensions @('webp','WEBP')             -ContentType 'image/webp'    -CacheControl $CacheImages
Update-S3Group -Extensions @('svg','SVG')               -ContentType 'image/svg+xml' -CacheControl $CacheImages
Update-S3Group -Extensions @('pdf','PDF')               -ContentType 'application/pdf' -CacheControl $CachePdfs

Write-Host ""
Write-Host "Done. Verify with:" -ForegroundColor Green
Write-Host '  curl.exe -I https://magnus-group.s3.amazonaws.com/nursing/banner/nursing-1.jpg'
Write-Host "Expect:  Cache-Control: public, max-age=31536000, immutable"
