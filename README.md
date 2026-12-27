# Výheň

Strategie v reálném čase s obřími bitvami, pro iPhone a počítač. Hraje se na https://michalkrausino.github.io/vyhen/

- `src` – hra v TypeScriptu: `sim` (pravidla a výpočet bitvy), `render` (3D grafika), `ui`, `play` (ovládání), `audio`, `net` (hra ve dvou)
- `web` – styly, písma, ikony a šablony stránky
- `tools/build.sh` přeloží hru do `dist`, `tools/site.py` z ní udělá samostatnou stránku v `site`, `tools/deploy.sh` ji nahraje do větve `web`, ze které běží GitHub Pages
- `test` – zkoušky, které hru samy hrají: souběh dvou hráčů, vyvážení, rozložení obrazovek, výkon

Rasy: Huť (tanky a elektřina), Roj (brouci, vosk a snůšky), Krystaly (štíty ze světla, obelisky, žádní stavitelé) a Rez (křísí vraky obou stran, stavby vozí na tahačích). Každá má vlastní stroje, stavby, směry vývoje i způsob, jak staví a vydělává.

Dobývání planety: 42 území, tři nepřátelská hlavní města, asi 25 bitev. Území a vylepšení posouvají hráče ve čtyřech směrech a přinášejí velké odměny, velitel i stroje se učí z bitvy do bitvy a letí s ním i na další planetu. Soupeři mezi bitvami hrají také a kamarád se může přidat do kterékoli z nich (`src/camp`, `src/render/planet.ts`, `src/ui/planet.ts`).

Hra je původní dílo inspirované klasickými strategiemi.
