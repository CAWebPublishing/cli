#!/usr/bin/env bash
set -eu

version="${1:?A version is required}"
commit="${2:?A commit is required}"
ref="refs/heads/$version"
if ! git check-ref-format "$ref"; then
  echo "Invalid version branch name: $version" >&2
  exit 1
fi

if git ls-remote --exit-code --heads origin "$ref" >/dev/null; then
  echo "Branch $version already exists; leaving it unchanged."
  exit 0
else
  status=$?
  if [ "$status" -ne 2 ]; then
    exit "$status"
  fi
fi

if git push origin "$commit:$ref"; then
  echo "Created branch $version."
elif git ls-remote --exit-code --heads origin "$ref" >/dev/null; then
  echo "Branch $version was created concurrently; leaving it unchanged."
else
  echo "Failed to create branch $version." >&2
  exit 1
fi
