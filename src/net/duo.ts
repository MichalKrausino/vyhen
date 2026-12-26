// Everything around a two-player match: who is here, choosing the game, starting, losing and regaining the partner.
import { COLORS, css } from '../render/looks.js';
import { TPS } from '../sim/defs.js';
import { BIOME_NAMES, SHAPES } from '../sim/map.js';
import { newAi } from '../sim/ai.js';
import { V as RULES, loadWorld, pack, saveWorld, unpack } from '../sim/save.js';
import { MatchCfg, World } from '../sim/world.js';
import { btn, clock, flag, h, icon, num, put } from '../ui/dom.js';
import { seg, toggle } from '../ui/forms.js';
import { DIFFS, SURV } from '../ui/texts.js';
import { S, save, store } from '../ui/settings.js';
import { Setup, battle, mapPick, roll, survival } from '../ui/screens.js';
import { foePick, raceOk, racePick } from '../ui/races.js';
import { RACES } from '../sim/tree.js';
import type { Portraits } from '../ui/portraits.js';
import type { Job } from '../ui/planet.js';
import { Solo } from '../play/session.js';
import type { Match } from '../play/match.js';
import { Lockstep } from './lockstep.js';
import { SIM } from '../core/build.js';
import { LocalWire, Peer, RoomApi, RoomWire, Wire } from './wire.js';
import { WEB, WebWire, room, tidy } from './web.js';

type Kind = 'spolu' | 'preziti' | 'proti';
interface DuoSetup extends Setup { kind: Kind }
/** What the host shows to the guest while he chooses. */
type Offer = Partial<DuoSetup> & { job?: { name: string; rows: [string, string][] } };
/** First name from the account, until the player types another one. */
let account = '';
const netName = (): string => S.name.trim() || account || 'Spoluhráč';
const label = (p: Peer): string => p.own ? 'druhé zařízení' : clean(p.bag.n), up = (s: string): string => s[0].toUpperCase() + s.slice(1);
/** The guest's colour gives way when both picked the same one. */
const tint = (host: number, guest: number): number => Number.isInteger(guest) && guest >= 0 && guest < 9 && guest !== host ? guest : host === 1 ? 0 : 1;
interface Go { id: string; h: string; g: string; cfg: MatchCfg | null; seat?: number }
/** What a player in a match tells the lobby, so that a lost partner can find the way back. */
interface InMatch { id: string; free: number; lost: boolean; n: string }

export interface DuoShell {
  play(w: World, me: number, src: Lockstep | Solo): void;
  readonly match: Match | null;
  readonly P: Portraits;
  menu(): void;
  click(): void;
  /** Panel over the match, or null to take it away. */
  veil(e: HTMLElement | null): void;
  /** The partner ended my pause: put my menu away. */
  resumed(): void;
}
const KEY = 'vyhen.dva';
interface SavedPair { v?: number; name: string; sub: string; me: number; z: string; tour?: { seed: number; land: number } }
const NAMES: Record<Kind, string> = { spolu: 'Spolu proti počítači', preziti: 'Spolu přežít', proti: 'Proti sobě' };
const clean = (v: unknown): string => String(v ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, 18) || 'Spoluhráč';

const clean2 = (v: unknown): string => String(v ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').slice(0, 40);

export class Duo {
  wire: Wire | null = null;
  private tried: Promise<Wire | null> | null = null;
  private at = 0;
  private q: DuoSetup;
  private done = new Set<string>();
  private ls: Lockstep | null = null;
  private id = '';
  private name = '';
  private color = 1;
  private me = 0;
  private draw: (() => void) | null = null;
  private room: Wire | null = null;
  private veilKey = '';
  private lostAt = 0;
  private pingN = 0; private pingSeen = 0;
  onChange: () => void = () => {};
  /** A battle of my conquest that waits for the friend. */
  job: Job | null = null;

  constructor(readonly sh: DuoShell) {
    this.q = { kind: 'spolu', biome: 0, shape: 0, size: 144, seed: roll(), sides: '2v2', diff: 1, style: -1, metal: 900, army: 1, fog: true, events: true, foe: -1, ...(S.last.dva as Partial<DuoSetup> | undefined) };
    this.q.seed = roll();
  }

  /** Open the line once. Resolves null where the page has none. */
  connect(): Promise<Wire | null> {
    const ask = new URLSearchParams(location.search), local = ask.get('dva');
    if (WEB && !local && !room.get()) return Promise.resolve(null);
    return (this.tried ??= (async () => {
      if (local) this.wire = new LocalWire(local);
      else if (WEB) this.wire = new WebWire(room.get(), (location.hostname === 'localhost' && ask.get('relay')) || undefined);
      else {
        const c = (window as unknown as { claude?: { use(n: string): Promise<unknown> } }).claude, r = c ? ((await c.use('room').catch(() => null)) as RoomApi | null) : null;
        this.wire = r ? new RoomWire(r) : null;
      }
      this.wire?.set({ v: 1, b: SIM, n: netName(), c: S.color, r: raceOk(S.race) });
      if (!local && !WEB) void this.who1();
      this.wire?.on(() => this.hear());
      this.onChange();
      return this.wire;
    })());
  }
  /** Give up this room, to make or enter another one. */
  private forget(): void { this.wire?.close(); this.wire = null; this.tried = null; room.set(''); this.onChange(); }
  private async who1(): Promise<void> {
    const c = (window as unknown as { claude?: { use(n: string): Promise<unknown> } }).claude, u = (await c?.use('user').catch(() => null)) as { me(): Promise<{ name: string }> } | null, n = (await u?.me())?.name ?? '';
    const f = n.trim().split(/\s+/)[0]?.slice(0, 18) ?? '';
    account = f.length > 2 && f === f.toUpperCase() ? f[0] + f.slice(1).toLowerCase() : f;
    if (account) this.wire?.set({ n: netName() });
  }
  /** Other people first, my own second device after them. */
  /** Look at the line without waiting for a call, for a window that is covered. */
  poll(): void { this.hear(); this.ls?.hear(); }
  private others(): Peer[] { return this.wire?.peers().filter(p => !p.me && p.bag.v === 1).sort((a, b) => Number(a.own) - Number(b.own)) ?? []; }
  /** Somebody else has the game open. */
  online(): string | null { const p = this.others()[0]; return p && !p.own ? clean(p.bag.n) : null; }
  /** A match that waits for me after I dropped out. */
  waiting(): InMatch & { peer: string } | null { for (const p of this.others()) { const m = p.bag.m as InMatch | undefined; if (m?.lost && m.id !== this.id) return { ...m, peer: p.id, n: clean(m.n) }; } return null; }

  private hear(): void {
    const w = this.wire!, me = w.peers().find(p => p.me)?.id;
    if (this.at && !this.ls) for (const p of this.others()) {
      const go = p.bag.go as Go | undefined;
      if (go && go.g === me && !this.done.has(go.id)) { this.done.add(go.id); void this.enter(go.id, go.cfg ? 1 : go.seat === 0 ? 0 : 1, p.id, go.cfg ? new World(go.cfg) : null, clean(p.bag.n)); return; }
    }
    if (this.ls && !this.ls.here) {
      // The partner may come back under a new address.
      for (const p of this.others()) if (p.bag.j === this.id && p.id !== this.ls.mate) { this.ls.resync(p.id); this.lostAt = 0; }
    }
    this.draw?.();
    this.onChange();
  }

  /* ───────────── Starting and returning ───────────── */

  private async enter(id: string, me: number, mate: string, w: World | null, name: string, resync = false): Promise<void> {
    this.id = id; this.me = me; this.name = name;
    const lobby = this.wire!;
    this.room = null;
    if (lobby instanceof RoomWire && lobby.r.join) this.room = await lobby.r.join('hra-' + id).then(r => new RoomWire(r)).catch(() => null);
    const ls = (this.ls = new Lockstep(this.room ?? lobby, me, mate, { world: s => this.start(loadWorld(s), true), state: () => this.state() }));
    this.pingN = this.pingSeen = 0;
    lobby.set({ m: { id, free: 1 - me, lost: false, n: netName() }, j: w ? null : id, g: null });
    if (w) { if (!resync) ls.begin(); this.start(w, false); if (resync) ls.resync(mate); }
    else this.state();
  }
  private start(w: World, keep: boolean): void {
    const m = this.sh.match, cam = keep && m ? { x: m.rig.x, z: m.rig.z, d: m.rig.d, sel: [...m.ctl.sel], g: m.ctl.groups.map(a => [...a]), tab: m.hud.tab } : null, q = w.players[1 - this.me];
    if (q) { this.name = clean(q.name); this.color = q.color; }
    this.sh.play(w, this.me, this.ls!);
    const n = this.sh.match!;
    if (cam) { n.rig.jump(cam.x, cam.z, cam.d, true); for (const i of cam.sel) n.ctl.sel.add(i); cam.g.forEach((a, i) => { n.ctl.groups[i] = a; }); n.hud.tab = cam.tab; }
    n.ctl.signal = (x, y) => { this.pingN++; (this.room ?? this.wire)!.set({ P: [this.pingN, Math.round(x * 4) / 4, Math.round(y * 4) / 4] }); n.hud.ping(x, y, '', w.players[this.me].color); n.ctl.mark(x, y, 2); };
    this.veilKey = '';
    this.wire!.set({ j: null });
    this.state();
  }
  private host(seen: Peer): void {
    // The page was painted a while ago: the partner may have changed colour or race since then.
    const mate = this.others().find(p => p.id === seen.id) ?? seen, J = this.job;
    const q = this.q, id = Math.random().toString(36).slice(2, 10), hc = tint(J ? J.color : S.color, Number(mate.bag.c));
    if (!J) { S.last.dva = { ...q }; save(); }
    const cfg = J ? J.make({ name: clean(mate.bag.n), color: hc, race: raceOk(Number(mate.bag.r)) }) : this.cfg(q, clean(mate.bag.n), hc, raceOk(Number(mate.bag.r)));
    this.job = null;
    this.wire!.set({ go: { id, h: this.myId(), g: mate.id, cfg }, g: null });
    this.done.add(id);
    void this.enter(id, 0, mate.id, new World(cfg), clean(mate.bag.n));
  }
  private myId(): string { return this.wire!.peers().find(p => p.me)?.id ?? ''; }
  private cfg(q: DuoSetup, mate: string, color: number, race: number): MatchCfg {
    if (q.kind === 'preziti') { const c = survival(q, 2); c.slots[0].name = netName(); c.slots[1].name = mate; c.slots[1].color = color; c.slots[1].race = race; return c; }
    const c = battle({ ...q, sides: q.kind === 'spolu' ? '2v2' : '1v1' }), me = c.slots[0], k = q.kind === 'spolu' ? 2 : 1, h2 = c.slots[k];
    h2.kind = 'human'; h2.name = mate; me.name = netName();
    // Colours of the computer players must not clash with the partner's.
    const taken = new Set([me.color, color]);
    h2.color = color;
    h2.race = race;
    for (const s of c.slots) if (s !== me && s !== h2) { let i = s.color; while (taken.has(i)) i = (i + 1) % 9; s.color = i; taken.add(i); }
    // The two people are always players 0 and 1.
    if (k === 2) { const o = c.slots; c.slots = [o[0], o[2], o[1], o[3]]; }
    return c;
  }
  rejoin(): void {
    const g = this.waiting();
    if (!g) return;
    this.at = Date.now();
    void this.enter(g.id, g.free, g.peer, null, g.n);
  }

  /* ───────────── During the match ───────────── */

  private state(): void { this.veilKey = '?'; }
  /** Called every frame while a two-player match runs. */
  tick(): void {
    const ls = this.ls, m = this.sh.match;
    if (!ls) return;
    const p = (this.room ?? this.wire)!.peers().find(q => q.id === ls.mate), P = p?.bag.P as [number, number, number] | undefined;
    if (m && Array.isArray(P) && P[0] > this.pingSeen) { this.pingSeen = P[0]; if (Number.isFinite(P[1]) && Number.isFinite(P[2])) { m.hud.ping(P[1], P[2], this.name, this.color); m.ctl.mark(P[1], P[2], 2); } }
    if (this.held && !ls.pausedMe) { this.held = false; this.sh.resumed(); }
    const here = ls.here;
    if (!here && !this.lostAt) { this.lostAt = Date.now(); this.wire!.set({ m: { id: this.id, free: 1 - this.me, lost: true, n: netName() } }); }
    if (here && this.lostAt) { this.lostAt = 0; this.wire!.set({ m: { id: this.id, free: 1 - this.me, lost: false, n: netName() } }); }
    m?.hud.mateState(here && (m.s.wait < 1));
    if (m?.over) { this.show('', null); return; }
    const t = ls.transfer;
    if (t >= 0) { this.show('prenos', () => { const f = h('span', 'fill'), b = h('div', 'box b-wait', h('h2', '', 'Srovnávám hru'), h('p', 'sub', 'Oba teď dostávají stejnou kopii bojiště.'), h('span', 'meter big', f)); this.live = () => { f.style.transform = `scaleX(${Math.max(0.03, ls.transfer).toFixed(3)})`; }; return b; }); return; }
    if (!m) { this.show('hledam', () => h('div', 'box b-wait', h('h2', '', 'Vracím tě do hry'), h('p', 'sub', this.name + ' ti posílá kopii bojiště.'), h('div', 'row', btn('plain', () => { this.sh.click(); this.leave(); this.sh.menu(); }, 'Zrušit')))); return; }
    if (ls.paused && here) {
      const mine = ls.pausedMe;
      if (mine && !ls.pausedHim) { this.show('', null); return; }
      this.show('pauza', () => h('div', 'box b-wait', h('h2', '', this.name + ' zastavil hru'), h('div', 'row', btn('go', () => { this.sh.click(); ls.pause(false); }, h('span', '', 'Pokračovat')))));
      return;
    }
    if (!here || m.s.wait > 1.6) {
      const long = !here && Date.now() - this.lostAt > 6000;
      this.show(here ? 'ceka' : long ? 'pryc2' : 'pryc', () => {
        const s = h('p', 'sub'), t0 = Date.now() - m.s.wait * 1000;
        this.live = () => put(s, here ? 'Spojení je pomalé, hra za chvíli naskočí.' : 'Vypadl ze hry před ' + num((Date.now() - (this.lostAt || t0)) / 1000) + ' s. Když si ji znovu otevře, vrátí se přesně sem.');
        return h('div', 'box b-wait', h('h2', '', 'Čekám na hráče ' + this.name), s, long && h('div', 'row', btn('go', () => { this.sh.click(); this.alone(); }, h('span', '', 'Hrát dál sám')), btn('plain', () => { this.sh.click(); this.autosave(); this.leave(); this.sh.menu(); }, 'Uložit a odejít')));
      });
      return;
    }
    this.show('', null);
  }
  private live: (() => void) | null = null;
  private show(k: string, f: (() => HTMLElement) | null): void {
    if (this.veilKey !== k) { this.veilKey = k; this.live = null; this.sh.veil(f ? h('div', 'over soft', f()) : null); }
    this.live?.();
  }
  /** The computer takes over for the partner. */
  private alone(): void {
    const m = this.sh.match!, w = m.s.w, q = w.players[1 - this.me];
    if (q?.alive) { q.kind = 'ai'; q.ai = newAi(w, q, 1, 0); }
    this.leave();
    m.s.src = new Solo(this.me);
    this.sh.veil(null);
  }
  private held = false;
  pause(on: boolean): void { this.held = on; this.ls?.pause(on); }
  /** End of the two-player session, for whatever reason. */
  leave(): void {
    this.ls?.close();
    this.ls = null;
    this.room?.close();
    this.room = null;
    this.id = '';
    this.at = 0;
    this.lostAt = 0;
    this.veilKey = '';
    this.wire?.set({ m: null, go: null, j: null, g: null, P: null, at: null });
  }
  get active(): boolean { return this.ls !== null; }
  get ping(): number { return this.ls?.ping ?? 0; }

  /* ───────────── Saved two-player match ───────────── */

  autosave(): void {
    const m = this.sh.match;
    if (!m || !this.ls || m.over || m.s.w.tick < TPS * 30) return;
    const w = m.s.w, hd = { v: RULES, t: Date.now(), name: this.name, sub: BIOME_NAMES[w.cfg.map.biome] + ', ' + clock(w.tick / TPS), tour: w.cfg.tour };
    void pack(saveWorld(w)).then(z => store.set(KEY, JSON.stringify({ ...hd, me: this.me, z })));
  }
  dropSave(): void { store.del(KEY); }
  savedTour(): { seed: number; land: number } | undefined { return this.saved()?.tour; }
  /** Only from this version of the rules: an older match could not be played on. */
  private saved(): SavedPair | null { try { const d = JSON.parse(store.get(KEY) ?? 'null') as SavedPair | null; return d?.v === RULES ? d : null; } catch { return null; } }
  private async resume(mate: Peer): Promise<void> {
    const s = this.saved();
    if (!s) return;
    const w = loadWorld(await unpack(s.z)), id = Math.random().toString(36).slice(2, 10);
    // My old seat stays mine, whoever starts now.
    this.wire!.set({ go: { id, h: this.myId(), g: mate.id, cfg: null, seat: 1 - s.me }, g: null });
    this.done.add(id);
    void this.enter(id, s.me, mate.id, w, clean(mate.bag.n), true);
  }

  /* ───────────── The "Ve dvou" screen ───────────── */

  screen(root: HTMLElement, back: () => void): () => void {
    this.at = Date.now();
    const body = h('div', 'body'), foot = h('footer'), s = h('section', 'sheet', h('header', '', btn('back', () => { this.sh.click(); back(); }, icon('zpet'), h('span', '', 'Zpět')), h('h2', '', 'Ve dvou')), body, foot);
    root.append(s);
    let key = '';
    const paint = (force = false): void => {
      const o = this.others().sort((a, b) => Number(b.bag.at ?? 0) - Number(a.bag.at ?? 0)), mate = o.find(p => Number(p.bag.at) > 0) ?? null, near = o.find(p => !p.own) ?? o[0] ?? null;
      const J = this.job, first = !!mate && (this.at < Number(mate.bag.at) || (this.at === Number(mate.bag.at) && this.myId() < mate.id)), host = !!mate && (!!J === !!mate.bag.J ? first : !!J), g = mate?.bag.g as Offer | undefined;
      const k = this.keyless() ? 'kod' : mate && mate.bag.b !== SIM ? 'verze' + mate.id : !this.tried || (!this.wire && !this.gone) ? 'spojuji' : !this.wire ? 'nejde' : !mate ? 'sam' + (near ? near.own ? 'ja' : near.id : '') : host ? 'host' + (J ? 'J' : '') + mate.id + clean(mate.bag.n) : 'guest' + mate.id + JSON.stringify(g ?? null);
      if (host && mate) this.wire!.set({ g: J ? { job: { name: J.name, rows: J.rows } } : { ...this.q } });
      if (k === key && !force) { if (mate) { this.tints?.(Number(mate.bag.c)); this.theirs(mate); } return; }
      key = k;
      this.tints = null;
      s.classList.toggle('mala', k === 'spojuji' || k === 'nejde' || k === 'kod' || k.startsWith('verze') || !mate || (host ? !!J : typeof g?.seed !== 'number'));
      body.replaceChildren(J && (!mate || host) ? h('p', 'pl-job', icon('planeta'), h('span', '', 'Bitva o území ', h('b', '', J.name))) : ''); foot.replaceChildren();
      foot.hidden = false;
      if (k === 'kod') { this.startPage(body, () => { this.at = Date.now(); open(); paint(true); }); foot.hidden = true; return; }
      if (k.startsWith('verze')) { body.append(h('p', 'lead', up(label(mate!)) + ' má jinou verzi hry.'), h('p', 'txt', 'Hru zavřete a znovu otevřete na obou zařízeních. Stáhne se nejnovější verze a můžete začít.'), btn('go', () => { this.sh.click(); location.reload(); }, h('span', '', 'Načíst hru znovu'))); foot.hidden = true; return; }
      if (k === 'spojuji') { body.append(h('p', 'lead', 'Spojuji se…')); foot.hidden = true; return; }
      if (k === 'nejde') { body.append(h('p', 'lead', 'Tady se spojit nejde.'), h('p', 'txt', 'Hra ve dvou běží jen na stránce otevřené přes claude.ai, když jsou oba hráči přihlášení. Otevři ji ze svého účtu a zkus to znovu.')); foot.hidden = true; return; }
      if (!mate) { this.alonePage(body, near); foot.hidden = true; return; }
      if (host && J) this.jobPage(body, foot, mate, J);
      else if (host) this.hostPage(body, foot, mate, () => paint(true));
      else this.guestPage(body, foot, mate, g);
    };
    this.gone = false;
    this.draw = paint;
    const open = (): void => { void this.connect().then(w => { this.gone = !w; w?.set({ at: this.at, n: netName(), c: this.job?.color ?? S.color, r: this.job?.race ?? raceOk(S.race), J: this.job ? 1 : null }); paint(true); }); };
    paint();
    open();
    return () => { this.draw = null; this.job = null; if (!this.ls) { this.at = 0; this.wire?.set({ at: null, g: null, go: null, J: null, c: S.color, r: raceOk(S.race) }); } };
  }
  private gone = false;
  private keyless(): boolean { return WEB && !room.get() && !new URLSearchParams(location.search).get('dva'); }

  private nameField(): HTMLElement {
    const i = h('input'), l = h('label', 'f-l', 'Tvoje jméno');
    i.id = l.htmlFor = 'jmeno2'; i.type = 'text'; i.maxLength = 18; i.value = S.name; i.placeholder = 'Třeba Michal'; i.autocomplete = 'off';
    i.addEventListener('input', () => { S.name = i.value; save(); this.wire?.set({ n: netName() }); });
    return h('div', 'field', l, i);
  }
  private async share(): Promise<void> {
    const url = room.link(room.get()), text = 'Pojď si se mnou zahrát Výheň. Otevři odkaz a klepni na Ve dvou.', n = navigator as Navigator & { share?(d: ShareData): Promise<void> };
    if (n.share && matchMedia('(pointer:coarse)').matches) { try { await n.share({ title: 'Výheň', text, url }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
    let ok = false;
    try { await navigator.clipboard.writeText(url); ok = true; } catch { /* shown below for copying by hand */ }
    this.told?.(ok ? 'Odkaz je zkopírovaný. Pošli ho kamarádovi.' : url);
  }
  private told: ((t: string) => void) | null = null;
  /** No room yet: make one or enter a friend's. */
  private startPage(body: HTMLElement, go: () => void): void {
    const c = h('input'), l = h('label', 'f-l', 'Mám kód od kamaráda'), ok = btn('plain', () => enter(), h('span', '', 'Připojit'));
    const enter = (): void => { const v = tidy(c.value); if (v.length !== 6) { c.focus(); return; } this.sh.click(); room.set(v); go(); };
    c.id = l.htmlFor = 'kod'; c.type = 'text'; c.maxLength = 8; c.placeholder = 'Šest znaků'; c.autocomplete = 'off'; c.setAttribute('autocapitalize', 'characters'); c.spellcheck = false;
    c.addEventListener('input', () => { ok.disabled = tidy(c.value).length !== 6; });
    c.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') enter(); });
    ok.disabled = true;
    body.append(h('p', 'lead', 'Hrajte spolu, každý na svém zařízení.'), this.nameField(), h('div', 'field', btn('go', () => { this.sh.click(); room.make(); go(); void this.share(); }, icon('dva'), h('span', '', 'Pozvat kamaráda')), h('p', 'f-d', 'Pošleš mu odkaz. Jakmile ho otevře, objeví se tady.')),
      h('div', 'field', l, h('div', 'code-in', c, ok)));
  }
  private webAlone(body: HTMLElement): void {
    const c = room.get(), say = h('p', 'f-d'), other = btn('link', () => { this.sh.click(); this.forget(); this.gone = false; this.draw?.(); }, 'Použít jiný kód');
    this.told = t => put(say, t);
    say.setAttribute('role', 'status');
    body.append(h('p', 'lead', 'Čeká se na spoluhráče.'), h('ol', 'steps',
      h('li', '', h('b', '', 'Pošli mu odkaz.'), ' Otevře ho na telefonu nebo počítači.'),
      h('li', '', h('b', '', 'Ať klepne na Ve dvou.'), ' Objeví se tady sám a začnete.')),
    h('div', 'code-row', h('div', 'code', h('span', '', 'Kód místnosti'), h('b', '', c.slice(0, 3) + '\u2009' + c.slice(3))), btn('go', () => { this.sh.click(); void this.share(); }, icon('dva'), h('span', '', 'Poslat odkaz'))), say,
    S.name.trim() ? '' : this.nameField(), h('p', 'txt dim', 'Kód zůstává stejný, příště stačí, když oba otevřete Ve dvou.'), other);
  }

  private alonePage(body: HTMLElement, near: Peer | null): void {
    if (WEB && !(near && !near.own) && !this.keyless() && room.get()) { this.webAlone(body); return; }
    if (near && !near.own) { body.append(h('p', 'lead', clean(near.bag.n) + ' má hru otevřenou.'), h('p', 'txt', 'Ať v nabídce klepne na Ve dvou, a můžete začít.')); return; }
    const inv = btn('go', () => this.sh.click(), icon('dva'), h('span', '', 'Pozvat kamaráda')), tag = document.createElement('claude-share'), no = h('p', 'txt dim', 'Pozvat hráče může jen majitel hry, na stránce hry v Claude přes Sdílet.');
    tag.hidden = no.hidden = true;
    tag.append(inv);
    /* The button shows up by itself once this viewer may invite. */
    setTimeout(() => { no.hidden = !tag.hidden; new MutationObserver(() => { no.hidden = !tag.hidden; }).observe(tag, { attributes: true, attributeFilter: ['hidden'] }); }, 4000);
    body.append(h('p', 'lead', 'Čeká se na spoluhráče.'), h('ol', 'steps',
      h('li', '', h('b', '', 'Pozvi ho.'), ' Stačí jeho e-mail k účtu Claude.'),
      h('li', '', h('b', '', 'Ať si hru otevře'), ' z pozvánky na telefonu nebo počítači a klepne na Ve dvou.'),
      h('li', '', h('b', '', 'Objeví se tady sám.'), ' Pak vybereš hru a začnete.')), tag, no,
    h('p', 'txt dim', near ? 'Hru máš otevřenou i jinde. Klepni tam na Ve dvou a vyzkoušíš si to sám.' : 'Vyzkoušet si to můžeš i sám: otevři hru zároveň na iPhonu a na MacBooku.'));
  }
  /** Someone picked another colour: only the dot and the map change. */
  private tints: ((c: number) => void) | null = null;
  private who(p: Peer, color: number): HTMLElement { const d = h('span', 'dot'); d.style.background = css(COLORS[color]?.hex ?? 0xd8322a); this.raceE = h('span', 'lead-r'); this.theirs(p); return h('p', 'lead', d, up(label(p)) + ' je tady.', this.raceE); }
  /** What the partner has picked for himself. */
  private raceE: HTMLElement | null = null;
  private theirs(p: Peer): void { if (this.raceE) put(this.raceE, ' Hraje za rasu ' + RACES[raceOk(Number(p.bag.r))].name + '.'); }
  private myRace(): HTMLElement { return racePick(this.sh.P, S.color, () => raceOk(S.race), v => { S.race = v; save(); this.wire!.set({ r: v }); }); }

  /** A battle of my conquest: everything is given, only the friend chooses his race. */
  private jobPage(body: HTMLElement, foot: HTMLElement, mate: Peer, J: Job): void {
    const who = this.who(mate, tint(J.color, Number(mate.bag.c)));
    this.tints = c => { (who.firstChild as HTMLElement).style.background = css(COLORS[tint(J.color, c)].hex); };
    body.append(who, h('div', 't-g', ...J.rows.map(([a, b]) => h('div', 'tr', h('span', '', a), h('b', '', b)))), h('p', 'txt dim', 'Proti dvěma hráčům stojí dva soupeři. Do obrany nastoupí silnější vlny.'));
    foot.append(h('span', 'f-note', up(label(mate)) + ' si vybírá rasu a barvu.'), btn('go', () => { this.sh.click(); this.host(mate); }, h('span', '', 'Začít bitvu')));
  }
  private hostPage(body: HTMLElement, foot: HTMLElement, mate: Peer, again: () => void): void {
    const q = this.q, surv = q.kind === 'preziti', form = h('div', 'form'), sv = this.saved(), send = (): void => this.wire!.set({ g: { ...q } });
    const D = surv ? SURV : DIFFS;
    let hc = tint(S.color, Number(mate.bag.c));
    const map = mapPick(q, () => (surv ? 1 : q.kind === 'spolu' ? 4 : 2), surv, { me: 0, mate: surv ? -1 : 1, mine: () => S.color, color: () => hc, pick: true }), who = this.who(mate, hc);
    this.tints = c => { const n = tint(S.color, c); if (n === hc) return; hc = n; (who.firstChild as HTMLElement).style.background = css(COLORS[n].hex); map.dispatchEvent(new Event('barva')); };
    form.append(map, h('div', 'opts', who, this.myRace(),
      seg('Jak budete hrát', (Object.keys(NAMES) as Kind[]).map(k => ({ v: k, name: NAMES[k] })), () => q.kind, v => { q.kind = v; send(); again(); }, v => v === 'spolu' ? 'Vy dva proti dvěma počítačovým soupeřům.' : v === 'preziti' ? 'Společná pevnost proti vlnám, každý má svou základnu.' : 'Jeden na jednoho.'),
      q.kind !== 'proti' && seg('Obtížnost', D.map((d, i) => ({ v: i, name: d.name })), () => q.diff, v => { q.diff = v; send(); }, v => D[v].desc),
      (q.kind === 'spolu' || q.kind === 'preziti') && foePick(() => q.foe ?? -1, v => { q.foe = v; send(); }, q.kind === 'preziti' ? 'Kdo útočí' : 'Rasa soupeřů', q.kind === 'preziti'),
      seg('Zásoby kovu na začátku', [{ v: 500, name: '500' }, { v: 900, name: '900' }, { v: 2500, name: '2\u00a0500' }, { v: 8000, name: '8\u00a0000' }], () => q.metal, v => { q.metal = v; send(); }),
      !surv && seg('Velikost armád', [{ v: 0, name: 'Menší' }, { v: 1, name: 'Velké' }, { v: 2, name: 'Obří' }], () => q.army, v => { q.army = v; send(); }),
      toggle('Mlha války', 'Vidíte jen tam, kde máte stroje nebo stavby.', () => q.fog, v => { q.fog = v; send(); }),
      toggle('Dění na mapě', 'Zásilky z oběžné dráhy, laboratoře, bouře a meteority.', () => q.events, v => { q.events = v; send(); }),
    ));
    form.addEventListener('pointerup', () => setTimeout(send, 60));
    body.append(form);
    if (sv) foot.append(btn('plain', () => { this.sh.click(); void this.resume(mate); }, 'Pokračovat v rozehrané hře (' + sv.sub + ')'));
    else foot.append(h('span', 'f-note', up(label(mate)) + ' vidí, co vybíráš.'));
    foot.append(btn('go', () => { this.sh.click(); this.host(mate); }, h('span', '', 'Začít hru')));
  }
  private guestPage(body: HTMLElement, foot: HTMLElement, mate: Peer, g: Offer | undefined): void {
    let hc = Number(mate.bag.c);
    const who = this.who(mate, hc), J = g?.job;
    body.append(who);
    const paintMe = (after: () => void): HTMLElement => seg('Tvoje barva', COLORS.slice(0, 9).map((c, i) => { const p = h('span', 'sw-c'); p.style.background = css(c.hex); return { v: i, name: c.name, pic: p }; }), () => S.color, v => { S.color = v; save(); this.wire!.set({ c: v }); after(); }, v => v === hc ? `${COLORS[v].name}. Tu má ${label(mate)}, dostaneš jinou.` : COLORS[v].name, 'colors');
    if (J && Array.isArray(J.rows)) {
      this.tints = c => { if (c === hc || !COLORS[c]) return; hc = c; (who.firstChild as HTMLElement).style.background = css(COLORS[c].hex); };
      body.append(h('p', 'txt', up(label(mate)) + ' dobývá planetu a zve tě na pomoc. Až bitvu spustí, naskočí ti sama.'), h('p', 'pl-job', icon('planeta'), h('span', '', 'Bitva o území ', h('b', '', clean2(J.name)))),
        h('div', 't-g', ...J.rows.slice(0, 8).filter(r => Array.isArray(r)).map(r => h('div', 'tr', h('span', '', clean2(r[0])), h('b', '', clean2(r[1]))))), this.myRace(), paintMe(() => {}));
    } else if (g && typeof g.seed === 'number' && typeof g.biome === 'number' && BIOME_NAMES[g.biome] && SHAPES[g.shape ?? 0]) {
      const q: DuoSetup = { ...this.q, ...g, kind: g.kind && NAMES[g.kind] ? g.kind : 'spolu' }, surv = q.kind === 'preziti', row = (a: string, b: string): HTMLElement => h('div', 'tr', h('span', '', a), h('b', '', b));
      const mp = mapPick(q, () => (surv ? 1 : q.kind === 'spolu' ? 4 : 2), surv, { me: 1, mate: surv ? -1 : 0, mine: () => tint(hc, S.color), color: () => hc });
      this.tints = c => { if (c === hc || !COLORS[c]) return; hc = c; (who.firstChild as HTMLElement).style.background = css(COLORS[c].hex); mp.dispatchEvent(new Event('barva')); };
      body.append(h('div', 'form', mp, h('div', 'opts', h('p', 'txt', 'Hru vybírá ' + label(mate) + '. Až ji spustí, naskočí ti sama.'), h('div', 't-g', row('Hra', NAMES[q.kind]), row('Krajina', BIOME_NAMES[q.biome]), row('Typ mapy', SHAPES[q.shape].name), q.kind !== 'proti' ? row('Obtížnost', (surv ? SURV : DIFFS)[q.diff]?.name ?? '') : '', q.kind === 'spolu' ? row('Rasa soupeřů', RACES[q.foe ?? -1]?.name ?? 'Náhodná') : surv ? row('Kdo útočí', RACES[q.foe ?? -1]?.name ?? 'Pokaždé jiní') : '', row('Zásoby kovu', num(q.metal)), row('Mlha války', q.fog ? 'Ano' : 'Ne'), row('Dění na mapě', q.events ? 'Ano' : 'Ne')),
        this.myRace(), paintMe(() => mp.dispatchEvent(new Event('barva'))))));
    } else body.append(h('p', 'txt', 'Hru vybírá ' + label(mate) + '. Až ji spustí, naskočí ti sama.'));
    foot.hidden = true;
    void flag;
  }
}
