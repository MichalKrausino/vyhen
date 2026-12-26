#!/bin/sh
# Every race against every other from a frozen copy, 25 battles a pair (each direction meets each), two pairs at a time. About 20 minutes.
# sh tools/kolo.sh name seed, then: python3 tools/kolo.py name [name…]
cd "$(dirname "$0")/.." && sh tools/snap.sh "$1" > /dev/null
go() { s=$1; seed=$2; shift 2; cd /tmp/snap-$s; while [ $# -gt 1 ]; do node test/rasy.mjs a=$1 b=$2 games=25 diff=3 seed=$seed > /tmp/kolo_${s}_$1$2.txt 2>&1; shift 2; done; }
(go "$1" "$2" 3 0 2 1 1 0) & (go "$1" "$2" 3 1 3 2 2 0) & wait
