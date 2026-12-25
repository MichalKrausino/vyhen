# Subset Barlow (OFL) to the characters the game uses and inline it as CSS.
import base64, io, sys
from fontTools.ttLib import TTFont
from fontTools.merge import Merger
from fontTools import subset
B='/tmp/fonts/node_modules/@fontsource/'
chars=''.join(chr(c) for c in range(32,127))+'áčďéěíňóřšťúůýžÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ„“‚‘…–—×·°−+%\u00a0→←↑↓•№'
out=[]
for fam,name,ws in [('barlow-condensed','Barlow Condensed',[500,600,700]),('barlow','Barlow',[400,600])]:
    for w in ws:
        for part,rng in [('latin','U+0000-00FF,U+2000-206F,U+2190-21FF,U+2212'),('latin-ext','U+0100-02AF')]:
            f=TTFont(f'{B}{fam}/files/{fam}-{part}-{w}-normal.woff2')
            o=subset.Options(); o.flavor='woff2'; o.layout_features=['*']; o.hinting=False
            s=subset.Subsetter(o); s.populate(text=chars); s.subset(f)
            b=io.BytesIO(); f.flavor='woff2'; f.save(b); d=base64.b64encode(b.getvalue()).decode()
            out.append(f"@font-face{{font-family:'{name}';font-weight:{w};font-style:normal;font-display:block;src:url(data:font/woff2;base64,{d}) format('woff2');unicode-range:{rng}}}")
            print(name,w,part,len(d))
open(sys.argv[1],'w').write('/* Barlow by Jeremy Tribby, SIL Open Font License 1.1 */\n'+'\n'.join(out)+'\n')
t=TTFont(f'{B}barlow-condensed/files/barlow-condensed-latin-600-normal.woff2'); cm=t.getBestCmap(); print('digits',[t['hmtx'][cm[ord(c)]][0] for c in '0123456789'], sorted({r.FeatureTag for r in t['GSUB'].table.FeatureList.FeatureRecord}) if 'GSUB' in t else 'no GSUB')
