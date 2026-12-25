# VÝHEŇ — original RTS (iPhone + MacBook)

Original game in the classic base-building RTS genre. Own name, units, art, maps, sound. Not a clone.
Owner: Michal (Czech UI only). Does not code. No Xcode on his Mac (M2 Air, 8 GB) -> web build, published as artifact.

## User decisions (from interview)
- World: industrial planet (heavy metal machines, molten slag, red desert, cliffs, fire, smoke)
- Focus: GIANT BATTLES, BASE BUILDING + DEFENCE, GIANT MACHINES + SUPERWEAPONS. (Factorio economy NOT chosen -> 2 resources only)
- Modes: vs AI skirmish, TWO PLAYERS (co-op + versus), SURVIVAL waves. No campaign. Short guided first game instead.
- Friend has a claude.ai account -> multiplayer through artifact `room` capability, exactly 2 humans.
- He wants to be asked (AskUserQuestion) when a decision matters.

## Research conclusions
- Loved in the genre reference: huge battles, strategic zoom, no microtransactions, fast interface, experimentals.
- Complaints: weak predictable AI, bad pathfinding, dated graphics, shallow base game.
- Workflow: spec -> deterministic core with headless AI-vs-AI tests -> screenshots -> really play it with Playwright
  (touch + mouse) -> sceptical review against hard criteria. "Make visuals look better" matters.

## Hard rules
- Sim (src/sim, src/core) is DETERMINISTIC: only + - * / sqrt floor and core/math.ts sin/cos/atan2. No Math.random/Date/sin/pow/hypot.
- 20 ticks/s, render interpolates. All player input goes through World.apply(player, cmd[]) as integer arrays.
- Coordinates: map plane x (east), y (south). 3D: X=x, Y=height, Z=y. Model forward = +X, up = +Y, right = +Z.
- TypeScript in src -> tsc -> dist/js as plain readable ES modules (imports end with .js). No bundling/minifying.
- UI strings Czech with correct typography. 

## Modules
core/math.ts · sim/defs.ts (all data) · sim/map.ts · sim/nav.ts · sim/world.ts (state+tick) · sim/move.ts · sim/combat.ts ·
sim/orders.ts · sim/fog.ts · sim/ai.ts · sim/survival.ts · sim/doctrine.ts · sim/save.ts
render/* (WebGL2) · ui/* · audio/* · net/* · app.ts

## Design pillars
1. Heat is the visual signature: things are forged red-hot, cool down, wrecks glow, giants burn.
2. Terrain matters: high ground vision + range, cliffs, ramps, superweapons reshape the map.
3. Defence is deep: walls, gates, turret branches, shields, repair, artillery, anti-missile.
4. AI fights fair and clever: scouts, counters, raids, retreats, uses giants and superweapons.

## Acceptance criteria
- Works with touch (iPhone portrait+landscape) and trackpad/mouse/keyboard (Mac).
- 1000 units: sim tick < 8 ms average in Node on this box; no unit permanently stuck.
- AI vs AI games finish; no personality wins > 70 % ; every unit type gets built and is useful.
- Two clients stay in sync (hash) for a whole game with lag + drops.
- No console errors. Every screen looks like a finished product.

# Verze 2 (25. 12. 2026) – podle Michalových odpovědí
Odpovědi: iPhone 50+ snímků; vadí mu VÝBĚR STROJŮ; líp má vypadat: stroje a stavby, krajina, menu a tlačítka; chce VĚTŠÍ ARMÁDY i VÍC DRUHŮ strojů; přidat nové stroje a kolosy, nové krajiny a mapy.
Celá obrazovka: hotovo jako samostatná stránka https://michalkrausino.github.io/vyhen/ (repo MichalKrausino/vyhen, větev main = zdroj, větev web = stránka; `sh tools/deploy.sh "popis"`). iPhone: iOS 27.2, 402x874.
Ve dvou mimo Claude: src/net/web.ts (kód místnosti, Supabase Realtime projekt Todo-app jen jako ústředna, pak WebRTC). Ukládání jen v zařízení (tak si vybral).
Artefakt v Claude zůstává (slug 959ba30b-…), stejný dist/.

Postup:
1. Výběr strojů (kreslení prstem, filtry druhů, živý náhled, skupiny)  2. Větší armády (stropy, ekonomika, výroba)  3. Shader a materiály strojů + detaily
4. Krajina: nové povrchy, rekvizity, nové krajiny a typy map  5. Nové UI (plechové panely)  6. Nové stroje a kolosy  7. Testy, vyvážení, výkon, nasazení

Obtížnost (25. 12.: "i nejlehčí je moc těžká"): pět stupňů v jedné tabulce `SKILL` v sim/ai.ts, pro Přežití `EASE` v sim/survival.ts. Lehčí soupeři mají klid na začátku, strop příjmu a armády podle síly hráče a první útoky jen na okraje základny.
Zkouška: `node test/novice.mjs diffs=0,1,2` (začátečník, jedno rozhodnutí za 7 s) a `who=learned` (už hru zná), s `mode=preziti` pro vlny; `test/trace.mjs` ukáže průběh po minutách.
Cíl: Klidnou začátečník vyhraje vždy, Lehkou většinou, Střední je půl na půl pro toho, kdo hru zná.
Stroje hráče bez rozkazu brání základnu samy (World.watch, idle v sim/orders.ts); rozkaz Držet to vypne.

# Verze 3 (25. 12. 2026 večer) – strom vývoje, dění na mapě, rasy
Michal: víc komplexní, ale ne zmatené; technologický strom, volba směru (ekonomika / síla…), který odemyká jednotky; každá bitva jiná. Potom: "chci různé rasy".
Rozhodl v dotaznících: hlavní směr + v půlce bitvy druhý do poloviny stromu; mezi bitvami se směry odemykají postupně (začíná třemi, za každou dohranou bitvu další, ve dvou má každý všechno); na mapě zásilky z oběžné dráhy, opuštěné laboratoře, počasí a katastrofy (úkoly NE); běžná bitva 20 až 30 minut; rasy Huť (dnešní) + Roj + Krystaly + Rez; liší se ÚPLNĚ (stroje, stavby, vzhled, stavění i vydělávání). Nasazovat po částech: 1. strom + dění na mapě, 2. Roj, 3. Krystaly, 4. Rez.

## Strom (sim/tree.ts)
- Rasa před bitvou, směr v bitvě. Když stojí první továrna, hráč vybírá hlavní směr ze tří vylosovaných (jednou smí přelosovat). Zdarma a hned: kořen směru = stroj + bonus.
- Hlavní směr má 4 další stupně, každý "buď, anebo" ze dvou věcí vylosovaných ze zásoby 2–4: 1 stroj (T2), 2 zázemí (stavba nebo bonus), 3 těžký stroj (T3), 4 vrchol (kolos nebo superzbraň). Nevybrané je do konce bitvy zamčené. Strom je vidět dopředu celý.
- Po 2. stupni hlavního směru se otevře druhý směr: kořen + stupně 1–2.
- Vyvíjí se jedna věc naráz, stojí kov a čas. Zrychluje kancelář (+50 %) a držená laboratoř na mapě (+35 %).
- Stupeň základny = 1 + hotové stupně hlavního směru. Doly a továrny se s ním přestavují samy a zdarma (dul→dul2 na 3, dul3 na 5; dilna→strojirna na 2, zbrojovka na 4 …), výroba při tom běží.
- Společný základ Huti: Cvrček, Kladivo, Dikobraz, Mravenec; stavby po stupních. V nabídkách je vidět jen odemčené.
- Vývoj výzkumů v kanceláři (TECHS) zrušen, jejich bonusy jsou ve stromu. Hodnosti a posily (karty) zůstávají.
- Rasy: každá má vlastní HQ, stavitele, důl, energii, továrnu, směry a evoluci staveb (tabulka RACES); kód se ptá na role, ne na klíče.
## Dění na mapě (sim/events.ts), vypínatelné v nastavení bitvy
- Zásilka: od 3:30 každé 2,5–3,5 min; 15 s předem značka; kov / stroj i z cizího směru / náskok ve vývoji.
- Laboratoř: 1–2 uprostřed, obsadí ji tým, který je tam sám 8 s; +35 % vývoje a výhled.
- Počasí: od 5:00 každé 3,5–5 min: bouře (výhled −40 %, letadla pomalejší), meteority (škoda + kov), nová žíla, výbuch průduchu. Hlášeno 8 s předem.
## Rasy, zvláštnosti
- Roj: bez elektřiny; dělnice stavbu jen zasadí a ta roste sama; staví jen na vosku kolem svých staveb, vosk hojí a zrychluje; všechno se líhne ve snůškách; požírá vraky. Přejdou k němu Blecha, Pavouk, Kudlanka, Úl.
- Krystaly: štít na všem, dobíjí se mimo boj; stavby jen v poli obelisku; krystal na žíle roste a časem vynáší víc; stroje se zhmotní u obelisku nejblíž srazu; vznášejí se nad vodou i struskou.
- Rez: vydělává z vraků; padlé stroje vstávají v jeho barvách; koroze; levné a rozpadlé.

## Stav fáze 1 (hotovo 25. 12. 23:30)
- UI: záložka Vývoj + celý strom + výběr směru v `src/ui/tree.ts` (karta `pk`, `pathPick`, `treePanel`), otevírání směrů mezi bitvami `S.dirs`/`S.fresh` (App.over, App.start), arzenál „Směry“, průvodce má kroky Zvol směr a Vyvíjej dál.
- Dění na mapě kreslí `src/render/happen.ts` (modely laborator, bedna, padak, meteorit; bouře = `STORM_FS` + `Renderer.gloom/haze`), zvuky hrom, svist, radio, jadro, vitr.
- Žár: od 20. minuty `World.heat` zesiluje poškození staveb o 1/8 za minutu, takže bitva vždycky skončí. Lehčí soupeři navíc po čase ztrácejí dech (`SKILL.tire`).
- Povýšení dává už jen schopnosti na tlačítku (7 karet, 4 povýšení), trvalé bonusy jsou ve stromu.
- Měření: `test/liga.mjs` (směr proti směru, `log=3` ukáže složení armád), `test/novice.mjs`, obrazovky `test/vyvoj.mjs`, `deni.mjs`, `smery.mjs`, `labs_ok.mjs`, WebKit `STEPS=./wk_vyvoj.mjs node test/wk.mjs 1000 1000`.
- Dlouhá měření pouštět z kopie: `sh tools/snap.sh jmeno`, pak `/tmp/snap-jmeno/test/…`.
