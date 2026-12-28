#!/usr/bin/env bash
set -Eeuo pipefail
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
python3 -m venv "$tmp/venv"
timeout 120 "$tmp/venv/bin/pip" install --disable-pip-version-check playwright==1.57.0
if ! command -v google-chrome >/dev/null && ! command -v chromium >/dev/null; then
  timeout 120 "$tmp/venv/bin/python" -m playwright install --with-deps chromium
fi
timeout 240 "$tmp/venv/bin/python" "$here/theme-shots-browser.py"
