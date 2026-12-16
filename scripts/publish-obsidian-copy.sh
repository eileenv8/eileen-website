#!/usr/bin/env bash
set -euo pipefail

export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

DEFAULT_SOURCE="/Users/emvj/Documents/EMVJ/Projects/Personal Website/Eileen Website Copy.md"
SOURCE_FILE="${1:-$DEFAULT_SOURCE}"
REPO="eileenv8/eileen-website"
TARGET_PATH="content/home.md"
BRANCH="main"

if [ ! -f "$SOURCE_FILE" ]; then
  echo "Error: Obsidian copy file not found at: $SOURCE_FILE" >&2
  exit 1
fi

if ! command -v gh >/dev/null 2>&1; then
  echo "Error: GitHub CLI (gh) is not installed or not on PATH." >&2
  exit 1
fi

CURRENT_SHA=$(gh api "repos/${REPO}/contents/${TARGET_PATH}?ref=${BRANCH}" --jq '.sha')
CONTENT_B64=$(/usr/bin/perl -0777 -pe 's/\n*\x60{3}dataviewjs\b.*?\n\x60{3}[ \t]*\n*/\n\n/gs; s/\s+\z/\n/' "$SOURCE_FILE" | base64 | tr -d '\n')

gh api --method PUT "repos/${REPO}/contents/${TARGET_PATH}" \
  -f message="Update homepage copy from Obsidian" \
  -f content="$CONTENT_B64" \
  -f sha="$CURRENT_SHA" \
  -f branch="$BRANCH" \
  --jq '"Published commit: " + .commit.sha + " -> " + .commit.html_url'
