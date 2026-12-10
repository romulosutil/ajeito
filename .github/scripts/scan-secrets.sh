#!/usr/bin/env bash
set -euo pipefail

scanner="$1"
before="$2"
default_branch="$3"
options=(--redact=100 --no-banner --exit-code=42 --config .gitleaks.toml)

"$scanner" dir "${options[@]}" .

if [[ "$before" =~ ^[a-f0-9]{40}$ ]] && git cat-file -e "$before^{commit}" 2>/dev/null; then
  "$scanner" git "${options[@]}" --log-opts="$before..HEAD" .
elif [[ -n "$before" ]] && git show-ref --verify --quiet "refs/remotes/origin/$default_branch"; then
  "$scanner" git "${options[@]}" --log-opts="origin/$default_branch..HEAD" .
fi
