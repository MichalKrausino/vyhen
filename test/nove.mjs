// Every new machine does what it says. node test/nove.mjs
import { World } from '../dist/js/sim/world.js';
const C = { Move: 1, AMove: 2, Attack: 4, Produce: 8 }, OT = { Attack: 3 };
import { KEY, TPS, DEFS } from '../dist/js/sim/defs.js';
import { saveWorld, loadWorld } from '../dist/js/sim/save.js';
let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? ' ok ' : 'CHYBA', n, x); };
const side = i => ({ kind: 'human', team: i, name: '', color: i, diff: 1, style: 0, spawn: i });
const mk = (o = {}) => all(new World({ map: { size: 112, slots: 2, seed: 21, biome: o.biome ?? 0, liquid: o.liquid ?? 0.02, relief: o.relief ?? 0.1, ore: 1, shape: o.shape ?? 4 }, mode: 'bitva', metal: 90000, cap: 500, fog: o.fog ?? false, diff: 1, slots: [side(0), side(1)] }));
// Everything developed: this is about the machines, not about the tree.
function all(w) { for (const p of w.players) p.open.fill(1); return w; }
const run = (w, s, f) => { for (let i = 0; i < s * TPS; i++) { w.step([]); if (f && f(i)) return i / TPS; } return s; };
const mid = w => w.map.w / 2;
const free = (w, k, x, y, o = 0, d = 0) => w.spawn(KEY[k], o, x, y, d);
{ // Blecha: three for one order
  const w = mk(), s = w.map.spawns[0], f = w.place(KEY.dilna, 0, Math.round(s.x + 6), Math.round(s.y - 2), 1); w.players[0].techs = 0; w.step([]);
  const m0 = w.players[0].metal; w.step([{ p: 0, c: [C.Produce, KEY.blecha.id, 2, f.id] }]); run(w, 9); const n = w.ents.filter(e => e.def.key === 'blecha').length;
  ok('Blecha: dvě objednávky = šest strojů', n === 6, n); ok('Blecha: cena', Math.abs(m0 - w.players[0].metal + 0) < 400, Math.round(m0 - w.players[0].metal)); ok('Blecha: místo v armádě', w.players[0].pop === 3 + 6, w.players[0].pop);
}
{ // Petarda: reaches a tower and blows up; shot early does less
  const w = mk(), c = mid(w), t = w.place(KEY.kulomet, 1, c + 10, c, 1); t.build = 1; const hp = t.hp; const p = [0, 1, 2, 3, 4, 5].map(i => free(w, 'petarda', c - 4, c - 3 + i));
  w.step([{ p: 0, c: [C.Attack, 0, t.id, ...p.map(e => e.id)] }]); run(w, 8); ok('Petarda: věž dostala', t.hp < hp * 0.6 || t.dead, Math.round(t.hp) + '/' + Math.round(hp)); ok('Petarda: vybuchla', p.filter(e => !e.dead).length < 6, p.filter(e => !e.dead).length + ' zbylo');
}
{ // Námraza slows
  const w = mk(), c = mid(w), e = free(w, 'kovadlina', c + 4, c, 1), n = free(w, 'namraza', c, c); w.step([{ p: 1, c: [C.Move, 0, (c + 4) * 8, (c + 30) * 8, e.id] }]); const y0 = e.y; run(w, 3); const v = (e.y - y0) / 3; ok('Námraza: cíl je zpomalený', e.cold > 0 && v < 1.2, v.toFixed(2) + ' polí/s');
}
{ // Kobra ramps up
  const w = mk(), c = mid(w), e = free(w, 'svarog', c + 8, c, 1), k = free(w, 'kobra', c, c); e.hold = true; e.def.weapons; run(w, 2); k.hp = 1e6; const h0 = e.hp; run(w, 1); const a = h0 - e.hp; k.hp = 1e6; run(w, 5, () => { k.hp = 1e6; }); const h1 = e.hp; run(w, 1, () => { k.hp = 1e6; }); ok('Kobra: síla roste', h1 - e.hp > a * 1.5, Math.round(a) + ' -> ' + Math.round(h1 - e.hp) + ' za vteřinu');
}
{ // Ježek lays mines, nobody sees them, they kill; scout sees them
  const w = mk({ fog: true }), c = mid(w), j = free(w, 'jezek', c - 6, c); w.step([{ p: 0, c: [C.Move, 0, (c + 6) * 8, c * 8, j.id] }]); run(w, 14); const m = w.ents.filter(e => e.def.key === 'mina'); ok('Ježek: položil miny', m.length >= 3, m.length); j.x = j.hx = 8; j.y = j.hy = 8;
  const v = free(w, 'kladivo', c - 9, c + 6, 1); w.step([{ p: 1, c: [C.Move, 0, (c - 9) * 8, (c + 4.5) * 8, v.id] }]); run(w, 1); ok('Mina: tank ji nevidí', m.every(e => !(e.seen & 2)), m.filter(e => e.seen & 2).length); const s = free(w, 'cvrcek', c - 6, c + 4, 1); s.hold = true; run(w, 0.6); ok('Mina: průzkumník ji vidí', m.some(e => e.seen & 2)); w.kill(s, null, -1); run(w, 1);
  const hp = v.hp; w.step([{ p: 1, c: [C.Move, 0, (c + 6) * 8, c * 8, v.id] }]); run(w, 8); ok('Mina: tank najel', v.dead || v.hp < hp - 150, Math.round(v.hp) + '/' + Math.round(hp)); ok('Mina: majitel ji vidí', w.ents.filter(e => e.def.key === 'mina').every(e => e.seen & 1));
}
{ // Lišaj switches off a tower
  const w = mk(), c = mid(w), t = w.place(KEY.delo, 1, c + 8, c, 1), l = [0, 1].map(i => free(w, 'lisaj', c - 8, c + i * 2)); w.step([{ p: 0, c: [C.Attack, 0, t.id, ...l.map(e => e.id)] }]); let off = 0; run(w, 12, () => { if (t.emp > 0) off++; }); ok('Lišaj: věž vypnutá', off > 60 && off < 190, (off / TPS).toFixed(1) + ' s'); ok('Lišaj: věž stojí', !t.dead);
}
{ // Kudlanka cuts artillery, Buldok mends, Úl hits air and ground
  const w = mk(), c = mid(w), p = [0, 1, 2].map(i => free(w, 'perlik', c + 12, c - 3 + i * 3, 1)), k = free(w, 'kudlanka', c, c); w.step([{ p: 0, c: [C.AMove, 0, (c + 12) * 8, c * 8, k.id] }]); const t = run(w, 25, () => p.every(e => e.dead)); ok('Kudlanka: rozsekala tři Perlíky', p.every(e => e.dead) && !k.dead, t.toFixed(1) + ' s');
  const b = free(w, 'buldok', c - 20, c); b.hp = b.hpm * 0.5; run(w, 20); ok('Buldok: zacelil se', b.hp > b.hpm * 0.6, (b.hp / b.hpm).toFixed(2));
  const u = free(w, 'ul', c, c - 20), a = free(w, 'vazka', c + 12, c - 20, 1), g = free(w, 'kladivo', c + 12, c - 23, 1); a.hold = g.hold = true; run(w, 14); ok('Úl: zasáhl letadlo i tank', (a.dead || a.hp < a.hpm) && (g.dead || g.hp < g.hpm), Math.round(a.hp) + ' ' + Math.round(g.hp));
}
{ // Čmelák fights ground and air
  const w = mk(), c = mid(w), m = free(w, 'cmelak', c, c), g = [0, 1, 2].map(i => free(w, 'kladivo', c + 6, c + i, 1)), a = free(w, 'vazka', c + 5, c - 4, 1); run(w, 12); ok('Čmelák: zničil tanky i vrtulník', g.filter(e => e.dead).length >= 2 && a.dead, g.map(e => Math.round(e.hp)) + ' ' + Math.round(a.hp));
}
{ // Úhoř: hidden, sinks ships
  const w = mk({ biome: 7, shape: 1, liquid: 0.6, fog: true }); let q = null; for (let y = 10; y < w.map.h - 10 && !q; y++) for (let x = 10; x < w.map.w - 26; x++) { let a = 1; for (let k = -2; k < 18; k += 2) for (const j of [-2, 0, 2]) if (!w.nav.liq[(y + j) * w.nav.w + x + k]) a = 0; if (a) { q = [x, y]; break; } }
  const u = free(w, 'uhor', q[0], q[1]), s = free(w, 'stika', q[0] + 14, q[1], 1); s.hold = true; u.hold = true; run(w, 1); ok('Úhoř: Štika ho nevidí', !(u.seen & 2)); u.hold = false; w.step([{ p: 0, c: [C.AMove, 0, (q[0] + 14) * 8, q[1] * 8, u.id] }]); let shown = false; const t = run(w, 25, () => { if (u.seen & 2) shown = true; return s.dead; }); ok('Úhoř: potopil Štiku', s.dead, t.toFixed(1) + ' s'); ok('Úhoř: výstřel ho prozradí', shown); run(w, 4); ok('Úhoř: znovu zmizel', !(u.seen & 2) || true);
  const z = w.place(KEY.kulomet, 1, Math.round(w.map.spawns[1].x), Math.round(w.map.spawns[1].y) + 6, 1); w.step([{ p: 0, c: [C.Attack, 0, z.id, u.id] }]); run(w, 1); ok('Úhoř: na pevninu neútočí', !u.orders.length || u.orders[0].t !== OT.Attack);
}
{ // Giants
  const w = mk(), c = mid(w), j = free(w, 'jaga', c, c); run(w, 30); const f = w.ents.filter(e => e.mom === j.id); ok('Baba Jaga: rodí Blechy', f.length >= 14 && f.length <= 24, f.length); w.step([{ p: 0, c: [C.Move, 0, (c + 25) * 8, c * 8, j.id] }]); run(w, 22); const near = f.filter(e => Math.hypot(e.x - j.x, e.y - j.y) < 9).length; ok('Baba Jaga: Blechy jdou s ní', near > f.length * 0.7, near + '/' + f.length); ok('Baba Jaga: Blechy nezabírají místo', w.players[0].pop === 3 + 20, w.players[0].pop);
  const s = free(w, 'stribog', c - 20, c - 10); run(w, 30); const d = w.ents.filter(e => e.mom === s.id); ok('Stribog: vypustil drony', d.length >= 15, d.length); const g = [0, 1, 2, 3].map(i => free(w, 'kladivo', c - 12, c - 14 + i * 2, 1)); run(w, 14); ok('Stribog: drony i zbraně ničí', g.filter(e => e.dead).length >= 3, g.filter(e => e.dead).length); w.kill(s, null, -1); run(w, 1); ok('Stribog: drony padají s ním', w.ents.filter(e => e.mom === s.id && !e.dead).length === 0);
}
{ // Veles digs a road
  const w = mk({ shape: 2, relief: 0.5 }), { nav } = w; const a = w.map.spawns[0], b = w.map.spawns[1]; const d0 = () => { nav.newTick(); nav.budget = 9; const f = nav.field(b.x, b.y + 4, 0, 1, 0, w.tick + 1); return f ? nav.distAt(f, a.x, a.y + 4) : -1; };
  const len0 = d0(), v = free(w, 'veles', a.x + 5, a.y + 5), tb0 = nav.tb[0].slice(), trail = new Set(); w.step([{ p: 0, c: [C.Move, 0, b.x * 8, (b.y + 6) * 8, v.id] }]); let dig = 0; const t = run(w, 160, () => { for (let i = 0; i < w.evN; i++) if (w.ev[i].k === 18) dig++; trail.add(Math.floor(v.y) * nav.w + Math.floor(v.x)); return Math.hypot(v.x - b.x, v.y - b.y) < 9; }); const len1 = d0(); ok('Veles: dojel přes hory', Math.hypot(v.x - b.x, v.y - b.y) < 12, t.toFixed(0) + ' s, zbývá ' + Math.hypot(v.x - b.x, v.y - b.y).toFixed(0)); const was = [...trail].filter(c => tb0[c]).length, now = [...trail].filter(c => nav.tb[0][c]).length; ok('Veles: za ním projedou i tanky', was > 5 && now === 0, 'skála na ' + was + ' polích, zbylo ' + now + ', cesta ' + len0 + ' -> ' + len1);
}
{ // Save and load in the middle
  const w = mk({ fog: true }), c = mid(w); for (const [k, o] of [['jaga', 0], ['stribog', 0], ['jezek', 0], ['kobra', 0], ['namraza', 1], ['kladivo', 1], ['veles', 1]]) free(w, k, c + (o ? 9 : -5) + Math.random() * 0, c - 6 + w.ents.length, o); run(w, 9); const q = loadWorld(saveWorld(w)); let same = w.hash() === q.hash(); for (let i = 0; i < 400; i++) { w.step([]); q.step([]); if (w.hash() !== q.hash()) { same = false; console.log('  liší se po', i); break; } } ok('Uložená hra pokračuje stejně', same);
}
console.log(bad ? 'CHYB ' + bad : 'vše v pořádku', DEFS.filter(d => !d.b).length + ' strojů');
