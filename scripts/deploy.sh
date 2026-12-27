#!/bin/sh
# Tests and builds the site, then puts it on the gh-pages branch, which GitHub Pages serves.
set -e
cd "$(dirname "$0")/.."
npm test
npm run build
touch dist/.nojekyll
GIT_INDEX_FILE="$(mktemp -u)"
export GIT_INDEX_FILE
git --work-tree=dist add -A -f .
tree=$(git write-tree)
rm -f "$GIT_INDEX_FILE"
commit=$(git commit-tree "$tree" -m "yayin: $(git rev-parse --short HEAD)")
git push -f origin "$commit:refs/heads/gh-pages"
