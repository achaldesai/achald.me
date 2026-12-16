#!/usr/bin/env bash
# Builds public/interpreter/monkey.wasm from a pinned commit of
# https://github.com/achaldesai/GoInterpreter and copies in the wasm_exec.js
# that ships with the same Go release. The two must always match.
#
# Needs git and Go 1.21 or newer. The same inputs give a byte-identical wasm file.
set -euo pipefail

REPO="https://github.com/achaldesai/GoInterpreter.git"
COMMIT="9b90f10980551440e3ca35615d1ed3d31e2018cd"
# Go fetches this exact release if a different one is installed.
export GOTOOLCHAIN="go1.23.1"

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
out="$root/public/interpreter"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

git clone --quiet "$REPO" "$work/src"
cd "$work/src"
git -c advice.detachedHead=false checkout --quiet "$COMMIT"

mkdir -p cmd/wasm
cp "$root/scripts/interpreter-wasm/main.go" cmd/wasm/main.go
GOOS=js GOARCH=wasm go build -trimpath -buildvcs=false -ldflags="-s -w" -o "$work/monkey.wasm" ./cmd/wasm

# Go 1.24 moved wasm_exec.js from misc/wasm to lib/wasm.
goroot="$(go env GOROOT)"
wasm_exec="$goroot/lib/wasm/wasm_exec.js"
[ -f "$wasm_exec" ] || wasm_exec="$goroot/misc/wasm/wasm_exec.js"

mkdir -p "$out"
{
  echo "/* eslint-disable -- unmodified below this line: wasm_exec.js from $(go env GOVERSION) */"
  cat "$wasm_exec"
} > "$out/wasm_exec.js"
cp "$work/monkey.wasm" "$out/monkey.wasm"
chmod 644 "$out/wasm_exec.js" "$out/monkey.wasm"

echo "Built from GoInterpreter ${COMMIT:0:7} with $(go env GOVERSION):"
ls -l "$out/monkey.wasm" "$out/wasm_exec.js"
