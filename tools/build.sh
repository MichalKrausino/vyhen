#!/bin/sh
# Compile and copy the static files. The result in dist/ is the version inside Claude; tools/site.py makes the stand-alone page from it.
cd "$(dirname "$0")/.." && tsc -p . && mkdir -p dist && cp web/style.css web/fonts.css dist/ && python3 tools/stamp.py > /dev/null && python3 tools/page.py
