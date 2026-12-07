#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

MESSAGE="${1:-update: rebuild and publish site}"
SOURCE_BRANCH="${DEPLOY_BRANCH:-main}"
PAGES_BRANCH="${PAGES_BRANCH:-gh-pages}"

echo "==> [1/5] Checking toolchain..."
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

echo "==> [2/5] Running TypeScript check..."
npx tsc --noEmit

echo "==> [3/5] Building static site into dist/..."
rm -rf dist
npm run build

for file in \
  dist/index.html \
  dist/zh/index.html \
  dist/projects/index.html \
  dist/blog/index.html \
  dist/CNAME \
  dist/.nojekyll \
  dist/rss.xml \
  dist/sitemap-index.xml; do
  if [ ! -f "$file" ]; then
    echo "Error: missing expected build output '$file'." >&2
    exit 1
  fi
done

REMOTE_URL="$(git remote get-url origin)"
GIT_NAME="$(git config user.name || true)"
GIT_EMAIL="$(git config user.email || true)"

echo "==> [4/5] Committing and pushing source to origin/$SOURCE_BRANCH..."
git add -A
if [ -n "$(git status --porcelain)" ]; then
  git commit -m "$MESSAGE"
else
  echo "    No source changes to commit."
fi
git push origin "$SOURCE_BRANCH"

echo "==> [5/5] Publishing compiled dist/ to origin/$PAGES_BRANCH..."
TMP_DIR="$(mktemp -d)"
cleanup() {
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT

cp -a dist/. "$TMP_DIR"/
touch "$TMP_DIR/.nojekyll"

git -C "$TMP_DIR" init -b "$PAGES_BRANCH" >/dev/null
if [ -n "$GIT_NAME" ]; then git -C "$TMP_DIR" config user.name "$GIT_NAME"; fi
if [ -n "$GIT_EMAIL" ]; then git -C "$TMP_DIR" config user.email "$GIT_EMAIL"; fi
git -C "$TMP_DIR" add -A
git -C "$TMP_DIR" commit -m "$MESSAGE" >/dev/null
git -C "$TMP_DIR" push -f "$REMOTE_URL" "${PAGES_BRANCH}:${PAGES_BRANCH}"

echo ""
echo "Deploy pushed successfully!"
echo "Source branch: origin/$SOURCE_BRANCH"
echo "Pages branch:  origin/$PAGES_BRANCH"
echo "Live site:     https://jianinggou.top"
