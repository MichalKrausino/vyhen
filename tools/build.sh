#!/bin/sh
# Compile and copy the static files. The result in dist/ is what gets published.
cd "$(dirname "$0")/.." && tsc -p . && cp web/style.css dist/ && python3 tools/page.py
