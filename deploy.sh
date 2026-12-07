#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

MESSAGE="${1:-update: rebuild and publish site}"
BRANCH="${DEPLOY_BRANCH:-main}"

echo "==> [1/4] Checking toolchain..."
for cmd in node npm git; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Error: '$cmd' is not installed or not in PATH." >&2
    exit 1
  fi
done

if [ ! -d "node_modules" ]; then
  echo "==> Installing npm dependencies..."
  npm ci
fi

export ASTRO_TELEMETRY_DISABLED=1

echo "==> [2/4] Running TypeScript check..."
npx tsc --noEmit

echo "==> [3/4] Building static site into dist/..."
rm -rf dist
npm run build

for file in \
  dist/index.html \
  dist/zh/index.html \
  dist/projects/index.html \
  dist/blog/index.html \
  dist/CNAME \
  dist/rss.xml \
  dist/sitemap-index.xml; do
  if [ ! -f "$file" ]; then
    echo "Error: missing expected build output '$file'." >&2
    exit 1
  fi
done

echo "==> [4/4] Committing and pushing to origin/$BRANCH..."
git add -A
if [ -n "$(git status --porcelain)" ]; then
  git commit -m "$MESSAGE"
else
  echo "    No working tree changes to commit."
fi

git push origin "$BRANCH"

echo ""
echo "Deploy pushed successfully!"
echo "GitHub Actions: https://github.com/George-Gou/George-Gou.github.io/actions"
echo "Live site:      https://jianinggou.top"
