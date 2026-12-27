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
- Vývoj výzkumů v kanceláři (TECHS) zrušen, jejich bonusy jsou ve stromu. Hodnosti a posily (karty) nahradili ve verzi 7 velitelé.
- Rasy: každá má vlastní HQ, stavitele, důl, energii, továrnu, směry a evoluci staveb (tabulka RACES); kód se ptá na role, ne na klíče.
## Dění na mapě (sim/events.ts), vypínatelné v nastavení bitvy
- Zásilka: od 3:30 každé 2,5–3,5 min; 15 s předem značka; kov / stroj i z cizího směru / náskok ve vývoji.
- Laboratoř: 1–2 uprostřed, obsadí ji tým, který je tam sám 8 s; +35 % vývoje a výhled.
- Počasí: od 5:00 každé 3,5–5 min: bouře (výhled −40 %, letadla pomalejší), meteority (škoda + kov), nová žíla, výbuch průduchu. Hlášeno 8 s předem.
## Rasy, zvláštnosti
- Roj (fáze 2): bez elektřiny; dělnice stavbu jen zasadí a ta roste sama; staví jen na vosku kolem svých staveb (`Def.reach`, `Player.turf`), vosk hojí a zrychluje; líhne se ve snůškách (`litter`); požírá vraky (`maw`, `feast()`). Stroje Huti u Huti zůstaly, Roj má všechny vlastní.
- Krystaly (fáze 3, hotovo): 
  - ŽÁDNÍ stavitelé (`way: 'sama'`): `C.Build`/`C.Wall` bez stavitelů, `World.conjure()` stavbu založí a ta roste sama. Jen ve světle (turf) Zřídla a Obelisků; Obelisk (`RACES.beacon`) smí kamkoli, kam člověk zrovna vidí (důvod 6 v `canPlace`), počítač kam už viděl. Stavba mimo světlo zhasne (`Ent.dark`, `fade`): nevyrábí, nestřílí, štít se nedobíjí.
  - Štít `Def.shell` → `Ent.gd/gdm`: dostane zásah první, dobíjí se v `auras` po 5 s bez zásahu (u staveb se v žáru zpomaluje), EMP ho sundá. Stavby se ve světle i samy zacelí.
  - `ripen` (geoda dává časem víc, `World.yields/ripe`), `warp` (nový stroj se objeví u světla nejblíž srazu), `blink` + `Mods.hop` (skok k cíli a pryč, hodiny `bt`), `split` (rozpad, `shatter()`), `mirror` (vrací část zásahu), `juice` (dobíjí štíty), `WeaponDef.pull` (stáhne stroje k místu dopadu), superzbraň `zatmeni` (`emp` všem nepřátelům v kruhu na 12 s).
  - AI: `lamp()` staví světlo k rudě, `forward()` obelisk za útočící armádou (sraz `s.ax/ay`), neznámou rudu nejdřív obhlédne Jiskra (`lookT`).
  - Vzhled: `render/krystaly.ts`, `krystaly2.ts`, efekty `render/shine.ts`; v shaderu Fl.Gem (řezy uvnitř kamene se posouvají s pohledem), Fl.Basalt (světlo v prasklinách), vrstva 7 detailu = desky a žíly světla na zemi; části PK.Bob (levituje) a PK.Grow (roste s geodou); `Mesh.cut` (broušený kámen), `Mesh.plate`. Obrázky strojů při střelbě `test/ukaz.mjs KEYS=… FOE=…`.
- Rez (fáze 4, hotovo): 
  - ŽÁDNÍ stavitelé ani elektřina (`way: 'veze'`): `C.Build` pošle z Vrakoviště Tahač (`tahac`, `Ent.load` = id stavby), ten na místě stavbu rozloží (`World.haul`, `unload`, `deliver()` v orders.ts). Hotovou stavbu `C.Pack [x, y, id]` složí za 3 s (`Ent.fold`) a odveze jinam zadarmo. Tahač s nákladem jde vybrat a dát mu jiné místo (`C.Build` s jeho id). Nejvýš 16 tahačů s novými stavbami naráz.
  - Vraky (`sim/undead.ts`): `Def.raise` (Pohřebák po jednom, zvony víc naráz) staví vraky obou stran v mých barvách s podílem síly `WAKE` a za `STAY` s se rozpadnou (`Ent.ebb`); `again` (Kostlivec, Kostěj vstanou sami, `Wreck.up`); `grind` (Drtič, Vrakoviště, Moloch) a `maw` (Hyena, Slátanina, Drtikol) dělají z vraků kov; `bulge` = Slátanina roste; `soul` = Lucerna chytá duše; `crash` = Vrakoplán po sestřelení vybuchne. Hyeny (`cast.scav`) sbírají samy a utíkají před nepřítelem, tlačítko Hyeny v HUD vybere všechny.
  - Koroze `WeaponDef.rust` → `Ent.rust`: užírá procenta výdrže (stroje 1,1 %/s, stavby 0,45, kolosové 0,35), štít ze světla ji nepustí. `hook` (Harpuna přitáhne stroj), `awe` (Strašák zpomalí palbu), `mist` (střely zčásti projdou), superzbraň `soud` (vstanou všechny vraky v kruhu 9 polí).
  - Vzhled: `render/rez.ts`, `rez2.ts`, efekty `render/rust.ts`; shader Fl.Junk (snýtované plechy, rez stéká od spár, zelené světlo), Fl.Cloth; vzkříšený stroj cizí rasy se kreslí s bity rasy 3 (rez a zelené praskliny), stav 48 = užírá ho rez. Zkoušky `test/stavba3.mjs` (tahače a stěhování rukou), `test/vraky.mjs` (křísení, zvon, harpuna, soudný den zblízka), `test/zdroje.mjs`.
- Přežití: v každé vlně útočí jiná rasa (`Horde.race`, `MatchCfg.foe` −1 = pokaždé jiná, volba „Kdo útočí“); složení vln v `sim/survival.ts` WAVES[].mix[rasa].
### Architektura ras (platí pro všechny)
- `sim/tree.ts` `RACES[]`: hq, worker, mine, factory, power, way ('stavi' | 'sama' | 'veze'), turf, fade, beacon, warp, crew, `cast` (role pro AI: mine, land, air, node, mg, gun, flak, arty…), `base` (co odemkne stupeň základny), `grow` (samopřestavba), start (tři směry), drop (Výsadek), loot (zásilky), `say` (slova do rozhraní). AI, HUD i texty se ptají na role a na `say`, ne na klíče.
- Jednotky rasy v `sim/<rasa>.ts` (funkce volaná v defs.ts před škálováním), perky a směry v `sim/tree.ts`.
- Modely `render/<rasa>.ts` + `<rasa>2.ts` (stavby), registrace `BUILD.klic`, rekvizity `PROPS.x`; vzhled v shaderu podle `Fl` (Horn, Wax, Gem, Junk) a bitů rasy `rc` (instance team = barva + rasa*64); efekty `render/alive.ts`; `WeaponDef.skin` určuje podobu i zvuk střely.
- UI: `ui/races.ts` (`racePick`, `foePick`, `FACE` = kdo je na obrázku), `S.race` moje rasa, `Setup.foe` rasa soupeře (−1 náhodná), ve dvou `bag.r`. Ikony směrů a perků `ui/tree.ts` PATH_IC, PERK_IC; mapové ikony `render/icons.ts` KEYI; pořadí ve výrobě `hud.ts` ORDER.
- Vyvážení ras se měří celým kolem: `sh tools/kolo.sh jmeno seed` (každý s každým, 25 bitev na dvojici, asi 20 minut) a `python3 tools/kolo.py jmeno…` (součet po rasách, dvojicích a směrech). Jedno kolo má u rasy odchylku ±6 %, u směru ±13 %, takže směr se hodnotí až ze součtu dvou až tří kol. `node test/skody.mjs . 1 3 jed 5 71000` ukáže, který stroj kolik zničil za vložený kov (tak se našly příliš silné louže a příliš slabá Drúza), `node test/stopa.mjs . 2 0 ozvena ocel 61000 1` vypráví jednu bitvu minutu po minutě.
- Vyvažování: `test/smes.mjs faze=1|2|3` (stejně drahé smíšené armády), `test/eko.mjs` (růst příjmu bez rušení), `test/rasy.mjs a=1 b=0` (celé bitvy AI), obrázky `test/roj.mjs`, obrazovky `test/rasa.mjs`.

## Stav fáze 1 (hotovo 25. 12. 23:30)
- UI: záložka Vývoj + celý strom + výběr směru v `src/ui/tree.ts` (karta `pk`, `pathPick`, `treePanel`), otevírání směrů mezi bitvami `S.dirs`/`S.fresh` (App.over, App.start), arzenál „Směry“, průvodce má kroky Zvol směr a Vyvíjej dál.
- Dění na mapě kreslí `src/render/happen.ts` (modely laborator, bedna, padak, meteorit; bouře = `STORM_FS` + `Renderer.gloom/haze`), zvuky hrom, svist, radio, jadro, vitr.
- Žár: od 20. minuty `World.heat` zesiluje poškození staveb o 1/8 za minutu, takže bitva vždycky skončí. Lehčí soupeři navíc po čase ztrácejí dech (`SKILL.tire`).
- Povýšení a posily na tlačítku nahradili ve verzi 7 velitelé, trvalé bonusy jsou ve stromu.
- Měření: `test/liga.mjs` (směr proti směru, `log=3` ukáže složení armád), `test/novice.mjs`, obrazovky `test/vyvoj.mjs`, `deni.mjs`, `smery.mjs`, `labs_ok.mjs`, WebKit `STEPS=./wk_vyvoj.mjs node test/wk.mjs 1000 1000`.
- Dlouhá měření pouštět z kopie: `sh tools/snap.sh jmeno`, pak `/tmp/snap-jmeno/test/…`.

# Verze 7 (26. 12. 2026 večer) – velitelé
Michal řekl „Pokračuj ve vývoji“ a v dotazníku vybral dvě věci: velitele a dobývání planety. Velitel má být silný, ale rozhoduje armáda.
- Každý hráč má jednoho velitele své rasy od začátku bitvy: Hutmistr (kráčí, buchar a pec), Mravkolev (skáče, kusadla), Světlonoš (levituje, paprsek, štít), Převozník (loď, létající lebky, kosa). Stroje `sim/herodefs.ts`, schopnosti a pravidla `sim/heroes.ts`.
- Úrovně 1–6 za hodnotu zničených nepřátel (`LEVELS`, 1500 až 92000 kovu, zhruba 3., 5., 8., 11. a 16. minuta). Když je u boje blíž než 16 polí, učí se za 125 %, jinak za 75 %. Každá úroveň +34 % výdrže a +24 % síly, na 4. a 6. zesílí schopnosti (`might`).
- Místa pro schopnosti: 0 od začátku, 1 na 2. úrovni, 2 (aura) na 3., 3 (nejsilnější) na 5.; vybírá se buď, anebo ze dvou (`asks`, `C.Card [0|1]`).
- `C.Power [místo, x*8, y*8]`, `C.Auto [místo, 0|1]` = používá ji sám (`consider` – stejná úvaha jako u počítače). Místo 0 má hráč na začátku na automatice.
- Když padne, vrátí se za 22 + 7 × úroveň vteřin před hlavní stavbu. Nezabírá místo v armádě a nenechá vrak.
- Dočasné účinky na strojích jsou tikety do kdy platí: `firm` (odolnost), `brisk` (palba), `swift` (běh), `fierce` (síla), `leech` (hojení z ran), `rage`, `veil` (mlha), `mire` (brodí se). Co leží na zemi, je `Zone` (tavba, past, nova, mlha, lod).
- Vzhled: `render/heroes.ts` (modely, i loď mrtvých a polní výheň), `render/feats.ts` (efekty schopností, kruh pod velitelem, příchod, pád, úroveň); disk 9 = láva, 10 = trychtýř. Velitel s úrovní roste (`Vis.k`). Zvuky `CAST`, `LAND` v `audio/sound.ts`.
- Ovládání: obrázek velitele v rohu (vybere, podruhé ukáže), pod ním schopnosti (klepnout a ukázat, nebo přetáhnout z tlačítka na místo; podržet = nechat na něm), pás nad rozkazy vysvětluje, co umí. Mac: Tab, X, C, D.
- Zkoušky: `test/hrdina.mjs a= b= games=` (kdy přijdou úrovně, pády, podíl na zkáze), `test/umeni.mjs SKILLS=` (obrázky schopností), `test/velitel.mjs` (obrazovky), `test/postavy.mjs KEYS=` (modely dokola).

# Verze 8 (26. a 27. 12. 2026) – dobývání planety
Rozhodnutí z dotazníku: asi 25 bitev na jedno dobývání; po prohře nic neztratím, ale soupeři získají tah; kamarád se může přidat do kterékoli bitvy; velitel silný, ale rozhoduje armáda.
- `camp/globe.ts`: koule ze 42 území (12 pětiúhelníků, 30 šestiúhelníků), sousedé, `steps`, `under`. `camp/camp.ts`: celý stav (`Camp`, čistá data, v 2) a pravidla: `found` (krajiny po shlucích, led na pólech, 4 hlavní města co nejdál od sebe), `stars` (1–5, rostou s časem a s každým padlým městem), `why` (proč to teď nejde), `SIEGE` = 3 území kolem hlavního města, `settle` (výsledek a tahy soupeřů: po prohře hrají všichni, po výhře asi polovina), `leave`, `fightAt`.
- Bitvy: `dobyt` (základna s posádkou, věžemi a kovem podle hvězd, `GUARD`), `srazka` (dvě hotové armády, ruda není), `branit` (omezený počet vln, `MatchCfg.hold/from`). Zvláštnosti území `Twist` mění dění na mapě nebo pravidla (`sim/gift.ts`). `camp/battle.ts` z území udělá nastavení bitvy; s kamarádem dva proti dvěma, nebo společná obrana.
- `sim/gift.ts`: co si kdo do bitvy nese (`Gift`: kov, armáda, věže, dílna, úroveň velitele, násobiče). `basis` se počítá znovu při každé změně, takže platí i po načtení.
- `camp/store.ts`: uloženo v prohlížeči pod `vyhen.tazeni`; bitva se k tažení hlásí přes `MatchCfg.tour` (semínko, území, jméno), takže `report` funguje i po uložení a návratu nebo po hře ve dvou. U kamaráda se nic nezapisuje.
- `render/planet.ts`: vlastní malý WebGL2 renderer jen pro obrazovku planety (povrch se jednou namaluje do krychlové textury, 42 desek se zkosenou hranou, města podle ras). Po odchodu se kontext zahodí; hlavní scéna mezitím stojí (`App.globe`).
- `ui/planet.ts`: obrazovka: nejdřív výsledek bitvy, pak odměna, pak tahy soupeřů, nakonec volba. `Duo.job` = bitva připravená pro kamaráda.
- **Postup** (zpráva z 27. 12.: „vymysli, co budu získávat z dobíjení té planety, ať tam je dynamický progres, zlepšování se… a na základě toho bych si mohl určit směr“). `camp/ways.ts` = všechna obsahová data:
  - Čtyři směry `WAYS` (Síla, Průmysl, Obrana, Velitel). Území dá svému směru 1 bod, hlavní město 3, vylepšení 1. Území je pro každý směr asi čtvrtina a leží ve skupinkách, takže směr je i směr pochodu. Čím začne, volí hráč; vlastní hlavní město mu dá první 3 body.
  - Velké odměny `MILES`: za 3, 7, 12 a 18 bodů, vždy jedna ze dvou (32 celkem). Rozhoduje nejvyšší dosažený počet (`top`), ztráta území nic nebere. První stupeň jsou hlavně tlačítka podpory z oběžné dráhy (`sim/aids.ts`).
  - Vylepšení `BOONS` po vítězství: tři karty ze tří směrů, hlavní směr je mezi nimi vždycky.
  - Velitel: zkušenosti `hero` a 10 hodností (`RANKS`, +4 % síly za hodnost, na 4. a 8. začíná o úroveň výš). Dlouhá bitva dá asi 300, na konci první planety je hodnost 7 až 8.
  - Výcvik posádek `kinds`: hodnota zničených nepřátel podle druhu stroje, 5 stupňů (`TRAIN`, +3 % síly i výdrže za stupeň), z jedné bitvy se počítá nejvýš `DRILL`.
  - Kořist `loot`: elitní stroj poražené rasy přistane ve třetí minutě každé bitvy.
  - Další planeta (`onward`): o půl stupně těžší, velitel, výcvik a kořist letí s sebou.
  - Hlavní města mají od střední obtížnosti vlastní podporu (`SUPPORT`, počítač ji používá přes `considerAid`).
- Každá velká odměna postaví věž u vlastního hlavního města na planetě (`CellLook.pylons`, `Globe.raise`), pohled se k ní na chvíli přiblíží.
- Vyvážení po kole h10 (27. 12.): rohovina nerezaví jako železo (`stain` 0,55, `FLESH` 0,75 pro kov i vzkříšené), Krunýř a Ocel +25 % výdrže. Výsledek všech šesti dvojic dohromady 50 % ± 3 %.
- `ui/empire.ts`: desky zisku z bitvy, velké odměny a „Moje říše“. Pořadí po bitvě: výsledek na glóbu → zisk → velké odměny → vylepšení → tahy soupeřů (`next()` v `ui/planet.ts`).
- `render/orbit.ts`: přistávající moduly, salva, bedna s kovem, horečka, vzkříšení hlavní stavby.
- Bitva z dobývání se ukládá zvlášť (`vyhen.boj`), aby ji nepřepsala rychlá bitva (`vyhen.hra`). „Pokračovat“ v nabídce vezme tu novější.
- Zkoušky: `test/dary.mjs` (každý dar zvlášť i po uložení), `test/podpora.mjs WHAT= DEV=` (obrázky podpory), `test/tazeni.mjs win=0.8 n= (délka tažení bez bitev), `test/boje.mjs who=novice|learned diffs= only=1..5,srazka,branit` (bitvy s naskriptovaným člověkem), `test/planeta.mjs` a `test/planeta_ui.mjs DEV= STEPS=` (obrázky), `test/tazeni_uloz.mjs` (odchod, návrat, prohra, vzdání, obrana), `test/spolu.mjs KIND=dobyt|branit` (dvě okna).
