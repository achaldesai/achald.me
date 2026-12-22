#!/usr/bin/env bash
# Checks that every public URL of a deployed site responds as expected.
# Usage: bash scripts/smoke-test.sh https://achald.me
set -uo pipefail

if [[ $# -ne 1 ]]; then
  echo "usage: $0 <base-url>" >&2
  exit 2
fi

base="${1%/}"
failures=0

fail() {
  echo "FAIL $1"
  failures=$((failures + 1))
}

# check <path> <status> [content type]
check() {
  local path="$1" want_status="$2" want_type="${3:-}" result status type
  if ! result="$(curl -sS --max-time 30 --retry 2 -o /dev/null -w '%{http_code} %{content_type}' "$base$path")"; then
    fail "$path: request failed"
    return
  fi
  status="${result%% *}"
  type="${result#* }"
  if [[ "$status" != "$want_status" ]]; then
    fail "$path: status $status, expected $want_status"
  elif [[ -n "$want_type" && "$type" != "$want_type"* ]]; then
    fail "$path: content type '$type', expected '$want_type'"
  else
    echo "ok   $path"
  fi
}

# check_redirect <path> <path it should lead to>
check_redirect() {
  local path="$1" want="$2" result status target
  if ! result="$(curl -sS --max-time 30 --retry 2 -o /dev/null -w '%{http_code} %{redirect_url}' "$base$path")"; then
    fail "$path: request failed"
    return
  fi
  status="${result%% *}"
  target="${result#* }"
  if [[ "$status" != 301 && "$status" != 308 ]]; then
    fail "$path: status $status, expected a permanent redirect"
  elif [[ "$target" != "$base$want" ]]; then
    fail "$path: redirects to '$target', expected '$base$want'"
  else
    echo "ok   $path -> $want"
  fi
}

check / 200 text/html
check /resume 200 text/html
check_redirect /resume/ /resume
check /resume.json 200 application/json
check /robots.txt 200
check /sitemap.xml 200
# The file name changes with the resume, so follow the link visitors get.
pdf="$(curl -sS --max-time 30 --retry 2 "$base/resume" | grep -oE 'href="/[^"]+\.pdf"' | head -n 1 | cut -d '"' -f 2)"
if [[ -n "$pdf" ]]; then
  check "$pdf" 200 application/pdf
else
  fail "/resume: no link to the PDF"
fi
check /interpreter/monkey.wasm 200 application/wasm
check /api/visits 200 application/json
check /no-such-page 404 text/html

if ((failures > 0)); then
  echo "$failures check(s) failed" >&2
  exit 1
fi
echo "All checks passed"
