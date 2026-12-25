#!/bin/sh
# Compile and copy the static files. The result in dist/ is what gets published.
cd "$(dirname "$0")/.." && tsc -p . && cp web/index.html web/style.css dist/
