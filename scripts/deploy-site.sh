#!/usr/bin/env bash
# Publishes the built site in out/ to S3 and clears the CloudFront cache.
# Needs AWS credentials, SITE_BUCKET and DISTRIBUTION_ID.
set -euo pipefail

: "${SITE_BUCKET:?set SITE_BUCKET to the BucketName output of the CDK stack}"
: "${DISTRIBUTION_ID:?set DISTRIBUTION_ID to the DistributionId output of the CDK stack}"

cd "$(dirname "$0")/.."

# The sync below deletes files that out/ doesn't have, so never run it on a missing or partial build.
for file in index.html 404.html _next/static interpreter/monkey.wasm; do
  if [[ ! -e "out/$file" ]]; then
    echo "out/$file is missing. Run npm run build first." >&2
    exit 1
  fi
done

# Browsers always check for a new version; CloudFront keeps its copy until the invalidation below.
revalidate="public, max-age=0, s-maxage=31536000, must-revalidate"

# File names here change with their content. They go first, so new pages never point to missing
# files, and old ones are kept for tabs that were opened before this deploy.
aws s3 cp out/_next/static "s3://$SITE_BUCKET/_next/static" --recursive --no-progress \
  --cache-control "public, max-age=31536000, immutable"

# Not every machine knows the type of .wasm files, and browsers insist on the right one.
aws s3 cp out/interpreter/monkey.wasm "s3://$SITE_BUCKET/interpreter/monkey.wasm" --no-progress \
  --content-type application/wasm --cache-control "$revalidate"

aws s3 sync out "s3://$SITE_BUCKET" --delete --no-progress \
  --exclude "_next/static/*" --exclude "*.wasm" --exclude "*.DS_Store" \
  --cache-control "$revalidate"

invalidation="$(aws cloudfront create-invalidation --distribution-id "$DISTRIBUTION_ID" \
  --paths "/*" --query Invalidation.Id --output text)"
aws cloudfront wait invalidation-completed --distribution-id "$DISTRIBUTION_ID" --id "$invalidation"
echo "Published to $SITE_BUCKET"
