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
