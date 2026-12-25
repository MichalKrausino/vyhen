#!/bin/bash
# Round robin of AI styles over several seeds, two processes at a time.
job() { node test/match.mjs q=1 min=40 diff=2 "$@" | grep winner; }
export -f job
for s in ${SEEDS:-1 2 3 4}; do for p in 0,1 0,2 0,3 1,2 1,3 2,3; do echo "styles=$p seed=$s size=${SIZE:-128} biome=$((s%4)) liq=0.$((s*2%5))"; done; done | xargs -P 2 -L 1 bash -c 'job "$@"' _
