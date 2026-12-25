#!/bin/sh
# Build everything and put the stand-alone page on the branch that GitHub Pages serves. Usage: tools/deploy.sh "what changed"
set -e
cd "$(dirname "$0")/.."
sh tools/build.sh
python3 tools/site.py
W=/home/claude/web
[ -d $W/.git ] || { rm -rf $W; mkdir -p $W; git -C $W init -q -b web; git -C $W remote add origin https://github.com/MichalKrausino/vyhen; git -C $W fetch -q --depth 1 origin web 2>/dev/null && git -C $W reset -q --soft FETCH_HEAD || true; }
find $W -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -R site/. $W/
cd $W && git add -A && git -c user.name="$(git -C "$OLDPWD" config user.name || echo Claude)" -c user.email="$(git -C "$OLDPWD" config user.email || echo noreply@anthropic.com)" commit -qm "${1:-Nová verze}" || echo "beze změny"
git push -q -u origin web 2>&1 | grep -v "negotiation" | tail -3
git log -1 --format='%h %s'
