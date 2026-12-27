#!/bin/sh
cd "$(dirname "$0")/.." && node test/ui.mjs "$@" 2>&1 | grep --line-buffered -v "agent-proxy\|accounts.google\|llowed\|If a host\|Use the Read"
