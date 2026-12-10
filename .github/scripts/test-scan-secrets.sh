#!/usr/bin/env bash
set -euo pipefail

scanner="$1"
root="$(git rev-parse --show-toplevel)"
scan_script="$root/.github/scripts/scan-secrets.sh"
test_repo="$(mktemp -d "${RUNNER_TEMP:-${TMPDIR:-/tmp}}/ajeito-secrets-test.XXXXXXXX")"
trap 'rm -rf -- "$test_repo"' EXIT

cd "$test_repo"
git init -q --initial-branch=main
git config user.name "Ajeito Teste"
git config user.email "teste@example.invalid"
git config commit.gpgsign false
cp "$root/.gitleaks.toml" .
git add .gitleaks.toml
git commit -qm "Base da fixture"
before="$(git rev-parse HEAD)"
bash "$scan_script" "$scanner" '' main

expect_detection() {
  local description="$1" base="$2" status=0
  bash "$scan_script" "$scanner" "$base" main >/dev/null 2>&1 || status=$?
  if [[ "$status" -ne 42 ]]; then
    printf '%s (esperado: 42, recebido: %s)\n' "$description" "$status" >&2
    return 1
  fi
}

# Credencial fictícia. Gitleaks recebe a assinatura inteira apenas na fixture.
printf 'ghp_%s\n' '8ZRvwPN4p3hHeBbNHTVx6kYm2DVw6QnxQMcz' > sample.txt
expect_detection 'Segredo detectado na árvore atual' ''
git add sample.txt
git commit -qm "Insere fixture de segredo"
git rm -q -- sample.txt
git commit -qm "Remove fixture de segredo"
bash "$scan_script" "$scanner" '' main
expect_detection 'Segredo removido em commit posterior do push' "$before"

git update-ref refs/remotes/origin/main "$before"
expect_detection 'Segredo no primeiro push de uma branch' 0000000000000000000000000000000000000000
