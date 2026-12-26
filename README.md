# Výheň

Strategie v reálném čase s obřími bitvami, pro iPhone a počítač. Hraje se na https://michalkrausino.github.io/vyhen/

- `src` – hra v TypeScriptu: `sim` (pravidla a výpočet bitvy), `render` (3D grafika), `ui`, `play` (ovládání), `audio`, `net` (hra ve dvou)
- `web` – styly, písma, ikony a šablony stránky
- `tools/build.sh` přeloží hru do `dist`, `tools/site.py` z ní udělá samostatnou stránku v `site`, `tools/deploy.sh` ji nahraje do větve `web`, ze které běží GitHub Pages
- `test` – zkoušky, které hru samy hrají: souběh dvou hráčů, vyvážení, rozložení obrazovek, výkon

Rasy: Huť (tanky a elektřina), Roj (brouci, vosk a snůšky) a Krystaly (štíty ze světla, obelisky, žádní stavitelé). Každá má vlastní stroje, stavby, směry vývoje i způsob, jak staví a vydělává. Další přibývá.

Hra je původní dílo inspirované klasickými strategiemi.
