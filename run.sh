#!/bin/sh
# Open the local copy of RL Studio in the default browser.
page="$(cd "$(dirname "$0")" && pwd)/index.html"
if command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$page"
elif command -v open >/dev/null 2>&1; then
  open "$page"
else
  echo "Open this file in your browser: $page"
fi
