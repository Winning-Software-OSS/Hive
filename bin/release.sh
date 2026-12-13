#!/usr/bin/env bash
# Sync the README version badge with the latest CHANGELOG version, then commit and push.
# The Release workflow tags the version once this lands on main.
set -euo pipefail

cd "$(dirname "$0")/.."

VERSION=$(grep -oP '^## \[\K[^\]]+' CHANGELOG.md | head -1)

if [[ ! "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    echo "Could not read a valid version from CHANGELOG.md (got '${VERSION}')" >&2
    exit 1
fi

sed -i -E \
    -e "s#(img\.shields\.io/badge/Version-)[0-9]+\.[0-9]+\.[0-9]+(-blue)#\1${VERSION}\2#" \
    -e "s#(alt=\"Version )[0-9]+\.[0-9]+\.[0-9]+\"#\1${VERSION}\"#" \
    README.md

if git diff --quiet -- README.md; then
    echo "README badge already at ${VERSION}, nothing to commit."
    exit 0
fi

git add README.md
git commit -m "Update README version badge to ${VERSION}"
git push

echo "Badge updated to ${VERSION} and pushed."
