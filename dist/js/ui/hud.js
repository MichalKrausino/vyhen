// In-game interface. Refreshes about ten times a second; every change of the game goes through Control or Session.send.
import { COLORS, css } from '../render/looks.js';
import { DEFS, KEY, TECHS, TPS, reqMet } from '../sim/defs.js';
import { CARDS, LEVELS } from '../sim/doctrine.js';
import { SUN_T } from '../sim/supers.js';
import { WAVES } from '../sim/survival.js';
import { Card } from './card.js';
import { add, attr, btn, clock, flag, h, icon, num, num1, plural, put } from './dom.js';
import { Minimap } from './minimap.js';
import { S, save } from './settings.js';
import { ARMOR, CARD_IC, CARD_SHORT, TABS, moves, reach, short, versus } from './texts.js';
/** Order of production buttons: what is needed most comes first. */
const ORDER = ['mravenec', 'cvrcek', 'kladivo', 'dikobraz', 'hmozdir', 'rejnok', 'kovadlina', 'salamandr', 'perlik', 'prubojnik', 'ostnac', 'golem', 'pavouk', 'hrom', 'svarec', 'stitonos', 'bagr'];
const place = (d) => { const i = ORDER.indexOf(d.key); return i < 0 ? 100 + d.id : i; };
const KEYS = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyU', 'KeyI', 'KeyO', 'KeyJ', 'KeyK', 'KeyL'];
const NOTE = {
    [1 /* Note.NoSpace */]: 'Tam se stavět nedá, místo je obsazené.', [2 /* Note.Cap */]: 'Armáda je na maximu, výroba čeká.', [3 /* Note.NoMetal */]: 'Došel kov.',
    [5 /* Note.NoPath */]: 'Cesta tam nevede.', [6 /* Note.Req */]: 'Chybí stavba, která to odemyká.', [8 /* Note.NoGeo */]: 'Stojí jen na horkém průduchu.',
};
export class Hud {
    s;
    c;
    rig;
    sc;
    P;
    app;
    root = h('div', 'hud');
    mid = h('div', 'mid');
    mini;
    tab = '';
    kV = h('b');
    kI = h('i');
    pV = h('b');
    pF = h('span', 'fill');
    aV = h('b');
    tV = h('span');
    kov;
    proud;
    pop;
    lvl;
    lvN = h('b');
    lvF = h('span', 'fill');
    pickB;
    bSpeed;
    spT = h('b');
    newsE = h('div', 'news');
    list = [];
    left = h('nav', 'left');
    right = h('div', 'right');
    bArmy;
    bIdle;
    idleN = h('span', 'n');
    bBox;
    grp = h('div', 'groups');
    strip = h('div', 'strip');
    bar = h('div', 'bar');
    dock;
    tip = h('div', 'tip');
    tipFor = null;
    tipT = 0;
    tipTouch = false;
    wave = h('div', 'wave');
    wT = h('b');
    wN = h('span', 'w-name');
    wH = h('span', 'w-hint');
    wB;
    boss = h('div', 'boss');
    bN = h('span');
    bF = h('span', 'fill');
    rectE = h('div', 'rect');
    heldE = h('div', 'held');
    cards = [];
    live = [];
    state = '';
    t = 0;
    mt = 0;
    lowT = 0;
    alert = null;
    grpS = '';
    rightS = '';
    sellT = 0;
    wide = false;
    foes;
    /** Partner in a two-player match. */
    mate = null;
    bPing = null;
    constructor(s, c, rig, sc, P, app) {
        this.s = s;
        this.c = c;
        this.rig = rig;
        this.sc = sc;
        this.P = P;
        this.app = app;
        const me = s.p, p0 = () => s.p;
        this.foes = s.w.cfg.mode === 'preziti';
        this.root.style.setProperty('--hrac', css(COLORS[me.color].hex));
        /* Top */
        this.kov = h('div', 'res kov', icon('kov'), this.kV, this.kI);
        this.proud = h('div', 'res proud', icon('proud'), h('span', 'gauge', this.pV, h('span', 'meter', this.pF)));
        this.pop = h('div', 'res pop', icon('armada'), this.aV);
        this.bSpeed = btn('tb speed', () => app.speed(), icon('rychle'), this.spT);
        this.lvl = btn('lvl', () => { if (this.s.p.pick > 0)
            app.pick();
        else
            this.levelInfo(); }, icon('hvezda'), h('span', 'gauge', this.lvN, h('span', 'meter', this.lvF)));
        this.pickB = btn('pickme', () => app.pick(), icon('hvezda'), h('span', '', 'Vyber posilu'));
        const menu = btn('tb', () => app.pause(), icon('menu'));
        menu.setAttribute('aria-label', 'Zastavit hru a otevřít nabídku');
        this.bSpeed.setAttribute('aria-label', 'Rychlost hry');
        const top = h('header', 'top', menu, h('div', 'stock', this.kov, this.proud, this.pop), h('div', 'side', h('div', 'time', icon('cas'), this.tV), s.src.solo ? this.bSpeed : this.mateChip(), this.lvl));
        /* Left column */
        this.bArmy = btn('sb', () => { if (!c.army())
            c.say('Zatím nemáš žádnou armádu.'); }, icon('tank'), h('span', '', 'Armáda'));
        this.bArmy.dataset.t = 'armada';
        this.bIdle = btn('sb', () => c.nextIdle(), icon('stavitel'), h('span', '', 'Stavitel'), this.idleN);
        this.bBox = btn('sb touch', () => { c.mode = c.mode.k === 'ramecek' ? { k: 'nic' } : { k: 'ramecek' }; app.click(); }, icon('ramecek'), h('span', '', 'Rámeček'));
        this.left.append(this.bArmy, this.bIdle, this.bBox);
        if (!s.src.solo) {
            this.bPing = btn('sb', () => { c.mode = c.mode.k === 'signal' ? { k: 'nic' } : { k: 'signal' }; app.click(); }, icon('cil'), h('span', '', 'Ukázat'));
            this.left.append(this.bPing);
            const q = s.w.players.find(o => o.kind === 'human' && o.id !== s.me);
            if (q && q.team === s.team)
                this.left.append(btn('sb', () => { const a = Math.min(200, Math.floor(p0().metal)); if (a < 1) {
                    c.say('Nemáš co poslat, kov je na nule.');
                    c.beep('chyba');
                    return;
                } s.send([24 /* C.Gift */, q.id, a]); this.news('info', 'Posláno ' + num(a) + ' kovu. ' + q.name + ' ho má hned.', undefined, 'dar'); app.click(); }, icon('kov'), h('span', '', 'Dát 200')));
        }
        this.left.append(this.grp);
        this.left.setAttribute('aria-label', 'Výběr');
        /* Minimap */
        const cv = h('canvas'), mm = h('div', 'mini', cv);
        this.mini = new Minimap(cv, s.w, s.team);
        this.miniInput(cv);
        /* Survival */
        this.wB = btn('w-btn', () => { s.send([23 /* C.NextWave */]); app.click(); });
        this.wave.append(h('div', 'w-top', icon('vlna'), this.wN, this.wT), this.wH, this.wB);
        this.wave.hidden = !this.foes;
        this.boss.append(icon('pozor'), h('span', 'gauge', this.bN, h('span', 'meter', this.bF)));
        this.boss.hidden = true;
        /* Bottom */
        this.dock = h('section', 'dock', this.strip, this.bar);
        this.dock.setAttribute('aria-label', 'Rozkazy a stavby');
        this.newsE.setAttribute('aria-live', 'polite');
        this.tip.hidden = true;
        this.rectE.hidden = this.heldE.hidden = true;
        this.mid.append(this.wave, this.boss, this.newsE);
        // Upright phones: the side buttons start below whatever hangs at the top.
        new ResizeObserver(() => { let b = 0; for (const c of this.mid.children)
            if (c !== this.newsE)
                b = Math.max(b, c.offsetTop + c.offsetHeight); this.root.style.setProperty('--mid', b + 'px'); }).observe(this.mid);
        this.root.append(top, this.mid, this.left, h('div', 'rcol', this.pickB, this.right), h('div', 'foot', mm, this.dock), this.tip, this.rectE, this.heldE);
        this.pickB.hidden = true;
        for (const p of s.w.players)
            if (!p.alive)
                this.gone.add(p.id);
        c.say = t => this.news('info', t, undefined, t);
        this.tip.addEventListener('pointerdown', e => e.stopPropagation());
        this.refresh();
    }
    /** Name and connection of the partner. */
    mateChip() {
        const q = this.s.w.players.find(o => o.kind === 'human' && o.id !== this.s.me);
        if (!q)
            return null;
        const dot = h('span', 'dot'), b = btn('mate', () => { const e = this.s.w.ents.find(o => o.owner === q.id && o.def.key === 'velitelstvi' && this.sc.sees(o, this.s.team)); if (e)
            this.rig.jump(e.x, e.y); }, dot, h('b', '', q.name));
        dot.style.background = css(COLORS[q.color].hex);
        this.mate = { b, dot };
        return b;
    }
    mateState(ok) { if (this.mate)
        flag(this.mate.b, 'off', !ok); }
    /** Ping from me or the partner. */
    ping(x, y, who, color) { this.mini.ping(x, y, css(COLORS[color].hex)); this.alert = { x, y }; if (who)
        this.news('info', who + ' ukazuje na mapu.', { x, y }, 'signal'); }
    /* ───────────── Frame ───────────── */
    frame(dt) {
        this.t += dt;
        this.mt += dt;
        if (this.mt > 0.14) {
            this.mini.draw(this.rig.cam, this.mt, this.sc.open, this.foes && this.s.w.horde ? this.gates() : null);
            this.mt = 0;
        }
        if (this.t > 0.1) {
            this.t = 0;
            this.refresh();
        }
    }
    gates() { const hd = this.s.w.horde, left = (hd.next - this.s.w.tick) / TPS; return left < 26 || hd.queue.length ? hd.gates.map(i => this.s.w.map.gates[i]) : []; }
    refresh() {
        const { s, c } = this, { w, p } = s;
        c.clean();
        this.wide = innerWidth >= 1000 && innerHeight >= 560;
        put(this.kV, num(p.metal));
        put(this.kI, '+' + (p.inc < 20 ? num1(Math.round(p.inc * 10) / 10) : num(p.inc)));
        flag(this.kov, 'bad', p.metal < 5 && p.spend > p.inc * 0.8 && p.spend > 1);
        put(this.pV, num(p.dem) + '/' + num(p.sup));
        this.pF.style.transform = `scaleX(${Math.min(1, p.dem / Math.max(1, p.sup)).toFixed(3)})`;
        flag(this.proud, 'bad', p.dem > p.sup);
        put(this.aV, num(p.pop) + '/' + num(p.cap));
        flag(this.pop, 'bad', p.pop >= p.cap - 1);
        put(this.tV, clock(w.tick / TPS));
        put(this.spT, s.paused ? '0×' : num1(s.speed) + '×');
        const lv = p.lvl, a = lv ? LEVELS[lv - 1] : 0, b = LEVELS[lv] ?? 0;
        put(this.lvN, 'Hodnost ' + (lv + 1));
        this.lvF.style.transform = `scaleX(${b ? Math.min(1, (p.xp - a) / (b - a)).toFixed(3) : 1})`;
        this.pickB.hidden = p.pick <= 0 || s.over;
        const idle = c.idleBuilders().length;
        put(this.idleN, idle ? String(idle) : '');
        flag(this.bIdle, 'hot', idle > 0);
        flag(this.bBox, 'on', c.mode.k === 'ramecek');
        if (this.bPing)
            flag(this.bPing, 'on', c.mode.k === 'signal');
        /* Low power is worth a warning once it lasts */
        if (p.eff < 0.97 && w.tick > 100) {
            if (++this.lowT === 25)
                this.news('pozor', 'Chybí elektřina: výroba, štíty a doly zpomalují. Postav elektrárnu.', undefined, 'proud');
            if (this.lowT > 600)
                this.lowT = 0;
        }
        else
            this.lowT = Math.min(0, this.lowT);
        this.groups();
        this.powers();
        if (this.foes)
            this.waves();
        this.giants();
        const st = this.stateKey();
        if (st !== this.state) {
            this.state = st;
            this.build();
        }
        for (const q of this.cards)
            q.up();
        for (const f of this.live)
            f();
        this.list = this.list.filter(n => { if (performance.now() - n.t < 5200)
            return true; n.el.remove(); return false; });
        if (this.tipFor && !this.tipTouch && !this.tipFor.el.isConnected)
            this.info(false, this.tipFor, false);
    }
    /* ───────────── News ───────────── */
    news(k, text, pos, key = text) {
        const now = performance.now(), old = this.list.find(n => n.key === key);
        if (old) {
            old.t = now;
            if (pos) {
                old.x = pos.x;
                old.y = pos.y;
                this.alert = pos;
            }
            return;
        }
        const go = pos ? btn('nw ' + k, () => { this.rig.jump(this.list.find(n => n.key === key)?.x ?? pos.x, this.list.find(n => n.key === key)?.y ?? pos.y); }, icon(k === 'zle' || k === 'pozor' ? 'pozor' : k === 'dobre' ? 'ano' : 'info'), h('span', '', text), h('span', 'jump', icon('cil'))) : h('div', 'nw ' + k, icon(k === 'zle' || k === 'pozor' ? 'pozor' : k === 'dobre' ? 'ano' : 'info'), h('span', '', text));
        if (pos) {
            this.alert = pos;
            this.mini.ping(pos.x, pos.y, k === 'zle' || k === 'pozor' ? '#ff5a3c' : '#ffe2ad');
        }
        this.newsE.append(go);
        this.list.push({ el: go, t: now, key, x: pos?.x ?? 0, y: pos?.y ?? 0 });
        const most = innerHeight < 480 || innerWidth < 700 ? 2 : 3;
        while (this.list.length > most)
            this.list.shift().el.remove();
    }
    jumpAlert() { if (this.alert)
        this.rig.jump(this.alert.x, this.alert.y); }
    /** Translate what happened in the last tick into messages. */
    gone = new Set();
    /** Who has just been knocked out while the others play on. */
    fallen(w) {
        if (w.winner >= 0)
            return;
        for (const p of w.players) {
            if (p.alive || p.kind === 'horde' || this.gone.has(p.id))
                continue;
            this.gone.add(p.id);
            if (w.tick < 2)
                continue;
            const mate = w.players.find(q => q.alive && q.team === p.team);
            if (p.id === this.s.me)
                this.news('zle', 'Vypadl jsi ze hry.' + (mate ? ' ' + mate.name + ' bojuje dál, můžeš se dívat.' : ''));
            else
                this.news(p.team === this.s.team ? 'zle' : 'dobre', p.name + ' je ze hry.');
        }
    }
    events(w) {
        if (w.tick % 20 === 0)
            this.fallen(w);
        const me = this.s.me, T = this.s.team;
        for (let i = 0; i < w.evN; i++) {
            const e = w.ev[i], d = DEFS[e.a], mine = e.o === me, at = { x: e.x, y: e.y };
            switch (e.k) {
                case 13 /* EK.Under */:
                    if (mine)
                        this.news('zle', e.a ? 'Základna je pod palbou.' : 'Tvoje stroje jsou pod palbou.', at, 'palba' + e.a);
                    break;
                case 9 /* EK.Built */:
                    if (mine && d.cost >= 300)
                        this.news('dobre', 'Dokončeno: ' + d.name, at, 'b' + d.key);
                    break;
                case 11 /* EK.Morph */:
                    if (mine)
                        this.news('dobre', 'Přestavěno: ' + d.name, at, 'm' + d.key);
                    break;
                case 10 /* EK.Made */:
                    if (d.giant && (mine || w.players[e.o].team === T))
                        this.news('dobre', 'Z kolosárny vyjíždí ' + d.name + '.', at);
                    break;
                case 12 /* EK.Tech */:
                    if (mine)
                        this.news('dobre', 'Vyvinuto: ' + TECHS[e.a].name, at);
                    break;
                case 19 /* EK.Level */:
                    if (mine)
                        this.news('dobre', 'Povýšení. Vyber si posilu.', undefined, 'lvl');
                    break;
                case 20 /* EK.Wave */:
                    this.news('pozor', 'Vlna ' + e.a + ': ' + WAVES[e.b].name, w.map.gates[w.horde?.gates[0] ?? 0] ? undefined : undefined, 'vlna');
                    break;
                case 16 /* EK.Launch */: {
                    const foe = w.players[e.o].team !== T, sec = Math.round(e.a / TPS);
                    this.news(foe ? 'zle' : 'info', foe ? 'Soupeř odpálil Moranu. Dopad za ' + sec + ' s.' : 'Morana letí. Dopad za ' + sec + ' s.', { x: e.x2, y: e.y2 }, 'morana' + w.tick);
                    break;
                }
                case 31 /* EK.SunOn */:
                    if (w.players[e.o].team !== T)
                        this.news('zle', 'Soupeř zapálil Slunovrat. Uhni z paprsku.', at);
                    break;
                case 30 /* EK.Quake */:
                    if (w.players[e.o].team !== T)
                        this.news('zle', 'Země se třese. Krtek je pod tebou.', at);
                    break;
                case 28 /* EK.Intercept */:
                    this.news('dobre', 'Deštník sestřelil Moranu.', { x: e.x2, y: e.y2 });
                    break;
                case 8 /* EK.Death */:
                    if (mine && !e.x2 && (d.giant || d.key === 'velitelstvi'))
                        this.news('zle', (d.giant ? 'Padl tvůj kolos ' : 'Přišel jsi o ') + d.name + '.', at);
                    else if (d.giant && w.players[e.o].team !== T)
                        this.news('dobre', 'Nepřátelský ' + d.name + ' je šrot.', at);
                    break;
                case 21 /* EK.Note */:
                    if (mine) {
                        if (e.a === 7 /* Note.Ready */)
                            this.news('dobre', 'Superzbraň je nabitá.', at, 'ready');
                        else {
                            const t = NOTE[e.a];
                            if (t)
                                this.news('info', t, undefined, 'n' + e.a);
                        }
                    }
                    break;
                case 18 /* EK.Deform */:
                    this.mini.terrain();
                    break;
                case 34 /* EK.Gift */:
                    if (mine)
                        this.news('dobre', (w.players[e.b]?.name ?? 'Spoluhráč') + ' ti poslal ' + num(e.a) + ' kovu.', undefined, 'dar2');
                    break;
            }
        }
    }
    /* ───────────── Sides ───────────── */
    groups() {
        const { c } = this, on = [];
        for (let i = 1; i < 10; i++)
            if (c.group(i).length)
                on.push(i);
        const max = this.wide ? 9 : 4, free = [1, 2, 3, 4, 5, 6, 7, 8, 9].find(i => !on.includes(i)), has = c.own().length > 0 && free !== undefined && on.length < max;
        const st = on.map(i => i + ':' + c.group(i).length).join() + (has ? '+' + free : '');
        if (st === this.grpS)
            return;
        this.grpS = st;
        this.grp.replaceChildren();
        for (const i of on) {
            const a = c.group(i), b = btn('gb', () => c.callGroup(i, false), h('b', '', String(i)), h('span', '', String(a.length)));
            b.setAttribute('aria-label', 'Vybrat skupinu ' + i);
            let t = 0;
            b.addEventListener('pointerdown', () => { t = window.setTimeout(() => { c.setGroup(i); c.groups[i].length && this.news('info', 'Skupina ' + i + ' přepsána výběrem.', undefined, 'g'); this.grpS = ''; }, 520); });
            for (const n of ['pointerup', 'pointerleave', 'pointercancel'])
                b.addEventListener(n, () => clearTimeout(t));
            b.addEventListener('dblclick', () => c.callGroup(i, true));
            this.grp.append(b);
        }
        if (has) {
            const b = btn('gb add', () => { c.setGroup(free); this.grpS = ''; }, icon('plus'), h('b', '', String(free)));
            b.setAttribute('aria-label', 'Uložit výběr jako skupinu ' + free);
            this.grp.append(b);
        }
    }
    /** Commander powers and superweapons with their charge. */
    powers() {
        const { s, c } = this, p = s.p;
        const act = p.cards.map((id, i) => ({ id, i })).filter(q => CARDS[q.id].cd > 0);
        const sup = s.w.ents.filter(e => c.mine(e) && e.def.sup && e.def.sup !== 'destnik' && e.build >= 1);
        const st = act.map(q => q.id).join() + '|' + sup.map(e => e.id).join();
        if (st !== this.rightS) {
            this.rightS = st;
            this.right.replaceChildren();
            for (const q of act) {
                const k = CARDS[q.id], b = btn('pw', () => c.startPower(q.id), h('span', 'ring', icon(CARD_IC[k.key])), h('span', '', CARD_SHORT[k.key]));
                b.title = k.desc;
                b.dataset.c = String(q.i);
                this.right.append(b);
            }
            for (const e of sup) {
                const b = btn('pw sup', () => { if (c.sel.size && !c.sel.has(e.id))
                    c.sel.clear(); c.startSuper(e.id); }, h('span', 'ring', icon(e.def.key === 'morana' ? 'raketa' : e.def.key === 'krtek' ? 'dilna' : 'cil')), h('span', '', e.def.name));
                b.title = e.def.desc;
                b.dataset.e = String(e.id);
                this.right.append(b);
            }
        }
        for (const b of this.right.children) {
            let f = 1, on = false;
            if (b.dataset.c) {
                const i = Number(b.dataset.c), k = CARDS[p.cards[i]];
                f = 1 - p.cd[i] / (k.cd * TPS);
                on = c.mode.k === 'sila' && c.mode.card === p.cards[i];
            }
            else {
                const e = s.w.byId[Number(b.dataset.e)];
                if (e) {
                    f = e.beam > 0 ? e.beam / SUN_T : e.charge;
                    on = (c.mode.k === 'zbran' || c.mode.k === 'paprsek') && c.mode.id === e.id;
                }
            }
            b.style.setProperty('--p', Math.max(0, Math.min(1, f)).toFixed(3));
            flag(b, 'ready', f >= 1);
            flag(b, 'on', on);
        }
    }
    waves() {
        const hd = this.s.w.horde;
        if (!hd)
            return;
        const left = Math.max(0, (hd.next - this.s.w.tick) / TPS), n = hd.wave + 1, k = WAVES[hd.kind], bonus = Math.round(left * (4 + hd.wave));
        put(this.wN, 'Vlna ' + n + ' · ' + k.name);
        put(this.wT, clock(left));
        put(this.wH, k.hint);
        flag(this.wave, 'near', left < 12);
        const can = left > 4 && !hd.queue.length;
        this.wB.hidden = !can;
        put(this.wB, 'Zavolat hned, +' + num(bonus) + '\u00a0kovu');
    }
    /** Health of the enemy giant that matters most right now. */
    giants() {
        const { w, team } = this.s, cam = this.rig.cam;
        let b = null, bd = 1e9;
        for (const e of w.ents)
            if (e.def.giant && e.team !== team && !e.dead && this.sc.sees(e, team)) {
                const d = Math.hypot(e.x - cam.x, e.y - cam.z);
                if (d < bd) {
                    bd = d;
                    b = e;
                }
            }
        this.boss.hidden = !b;
        if (b) {
            put(this.bN, b.def.name + ' · ' + b.def.role.toLowerCase());
            this.bF.style.transform = `scaleX(${(b.hp / b.hpm).toFixed(3)})`;
        }
    }
    miniInput(cv) {
        let on = false;
        const go = (e) => { const p = this.mini.at(e); this.rig.jump(p.x, p.y, 0, e.type === 'pointermove'); };
        cv.addEventListener('pointerdown', e => {
            e.preventDefault();
            const p = this.mini.at(e), m = this.c.mode;
            if (e.button === 2) {
                this.c.orderAt(p.x, p.y, e.shiftKey, S.right);
                return;
            }
            if (m.k === 'signal') {
                this.c.signal(p.x, p.y);
                this.c.mode = { k: 'nic' };
                return;
            }
            if (m.k === 'rozkaz') {
                this.c.orderAt(p.x, p.y, e.shiftKey, 'postup');
                return;
            }
            if (m.k === 'sila' || m.k === 'zbran') {
                this.c.moveAim(p.x, p.y);
                m.set = true;
                this.rig.jump(p.x, p.y);
                return;
            }
            on = true;
            try {
                cv.setPointerCapture(e.pointerId);
            }
            catch { /* synthetic */ }
            go(e);
        });
        cv.addEventListener('pointermove', e => { if (on)
            go(e); });
        for (const n of ['pointerup', 'pointercancel'])
            cv.addEventListener(n, () => { on = false; });
        cv.addEventListener('contextmenu', e => e.preventDefault());
    }
    rect(r) {
        this.rectE.hidden = !r;
        if (r)
            this.rectE.style.cssText = `transform:translate(${r.x}px,${r.y}px);width:${r.w}px;height:${r.h}px`;
    }
    held(p) {
        this.heldE.hidden = !p;
        if (p)
            this.heldE.style.transform = `translate(${p.x}px,${p.y}px)`;
    }
    /* ───────────── Bottom panel ───────────── */
    stateKey() {
        const { c } = this, m = c.mode, w = this.wide ? 'W' : '';
        if (m.k === 'stavba')
            return 'stavba:' + m.def.key + w;
        if (m.k === 'sila')
            return 'sila:' + m.card;
        if (m.k === 'zbran' || m.k === 'paprsek')
            return m.k + ':' + m.id;
        const a = c.ents(), arm = m.k === 'rozkaz' ? '!' + m.o : '';
        if (!a.length)
            return 'nic:' + this.tab + w + this.facKey();
        const own = a.filter(e => e.owner === this.s.me);
        if (!own.length)
            return 'cizi:' + a[0].id;
        const us = own.filter(e => !e.def.b);
        if (us.length) {
            const k = [...new Set(us.map(e => e.def.id))].sort((p, q) => p - q);
            return 'stroje:' + k.join() + '|' + (us.some(e => e.def.bp > 0) ? 'b' + this.tab : '') + w + arm;
        }
        const d = own[0].def;
        return 'stavba-' + own.map(e => e.id + (e.build < 1 ? 'r' : '') + (e.morph >= 0 ? 'p' : '') + (e.tech >= 0 ? 't' : '')).join() + ':' + d.key + w + arm + this.s.p.techs;
    }
    /** Which factories exist: decides what the "Stroje" tab offers. */
    facKey() {
        if (this.tab !== 'stroje')
            return '';
        const k = new Set();
        for (const e of this.s.w.ents)
            if (this.c.mine(e) && e.def.b && e.build >= 1 && e.def.builds.length)
                k.add(e.def.key);
        return [...k].sort().join();
    }
    build() {
        const { c, s } = this, m = c.mode;
        this.cards = [];
        this.live = [];
        this.sellT = 0;
        if (this.tipFor && !this.tipTouch)
            this.info(false, this.tipFor, false);
        if (this.tipTouch)
            this.closeTip();
        const keep = this.strip.scrollLeft;
        this.strip.replaceChildren();
        this.bar.replaceChildren();
        this.bar.className = 'bar';
        this.dock.dataset.k = 'nic';
        if (m.k === 'stavba')
            this.barBuild(m);
        else if (m.k === 'sila' || m.k === 'zbran' || m.k === 'paprsek')
            this.barAim(m);
        else {
            const a = c.ents(), own = a.filter(e => e.owner === s.me), us = own.filter(e => !e.def.b);
            if (!a.length)
                this.barIdle();
            else if (!own.length)
                this.barForeign(a[0]);
            else if (us.length)
                this.barUnits(us);
            else
                this.barHouse(own);
        }
        this.strip.hidden = !this.strip.childElementCount;
        this.hotkeys();
        this.strip.scrollLeft = keep;
    }
    hotkeys() {
        this.cards.forEach((q, i) => { q.key = KEYS[i] ?? ''; put(q.c.hot, q.key ? q.key.slice(3) : ''); });
    }
    /** Keyboard: card shortcuts and tabs. */
    key(e) {
        if (e.code === 'KeyB') {
            this.setTab(this.tab === 'eko' ? 'vyroba' : this.tab === 'vyroba' ? 'obrana' : this.tab === 'obrana' ? 'zbrane' : 'eko');
            if (this.c.units().length && !this.c.units().some(u => u.def.bp > 0))
                this.c.clear();
            return true;
        }
        if (e.code === 'KeyV') {
            this.c.clear();
            this.setTab('stroje');
            return true;
        }
        const q = this.cards.find(k => k.key === e.code);
        if (!q)
            return false;
        q.c.el.click();
        return true;
    }
    setTab(k) { this.tab = this.tab === k && !this.wide ? '' : k; this.app.click(); this.state = ''; this.refresh(); }
    tabs(list) {
        const t = h('div', 'tabs');
        t.setAttribute('role', 'tablist');
        for (const q of list) {
            const b = btn('tab', () => this.setTab(q.k), icon(q.ic), h('span', '', q.name));
            b.dataset.t = q.k;
            b.setAttribute('role', 'tab');
            b.setAttribute('aria-selected', String(this.tab === q.k));
            flag(b, 'on', this.tab === q.k);
            if (q.k === 'zbrane') {
                const lock = icon('zamek', 'mini-lock');
                b.append(lock);
                this.live.push(() => { flag(b, 'dim', !this.s.p.has('kancelar')); });
            }
            t.append(b);
        }
        return t;
    }
    barIdle() {
        this.bar.append(this.tabs(TABS));
        this.dock.dataset.k = 'nic';
        if (this.tab === 'stroje')
            this.stripMake(null);
        else if (this.tab)
            this.stripBuild(this.tab);
    }
    stripBuild(tab) {
        const p = this.s.p;
        for (const d of DEFS)
            if (d.b && d.tab === tab && !d.hidden && !(d.site === 3 && this.s.w.slag)) {
                const c = new Card(d, this.P, p.color, { tap: () => { this.c.startBuild(d); }, info: (on, k, t) => this.info(on, k, t) });
                this.strip.append(c.el);
                this.cards.push({ c, key: '', up: () => c.set({ cost: d.cost, afford: p.metal >= d.cost * 0.25, lock: !this.s.w.allowed(p, d) }) });
            }
    }
    /** Production buttons for the given factories, or for all of them. */
    stripMake(f) {
        const { s, c } = this, p = s.p, all = () => f ? f.filter(e => !e.dead) : s.w.ents.filter(e => c.mine(e) && e.def.b && e.build >= 1 && e.def.builds.length > 0);
        const keys = new Set();
        for (const e of all())
            for (const k of e.def.builds)
                keys.add(k);
        if (!f && keys.size <= 1)
            this.strip.append(h('p', 'hint', 'Bojové stroje vyrábí Dílna, Letiště nebo Loděnice. Postav je v záložce Výroba.'));
        for (const d of DEFS.filter(q => keys.has(q.key)).sort((a, b) => place(a) - place(b))) {
            const make = (n) => { const why = c.locked(d); if (why) {
                c.say(why);
                c.beep('chyba');
                return;
            } const ids = all().filter(e => e.def.builds.includes(d.key)).map(e => e.id); if (ids.length) {
                s.send([8 /* C.Produce */, d.id, n, ...ids]);
                c.beep(n > 0 ? 'stavba' : 'klik');
            } };
            const card = new Card(d, this.P, p.color, { tap: e => make(e.shiftKey ? 5 : 1), info: (on, k, t) => this.info(on, k, t, make), less: () => make(-1) });
            this.strip.append(card.el);
            this.cards.push({ c: card, key: '', up: () => {
                    let n = 0, pr = -1;
                    for (const e of all()) {
                        for (const q of e.q)
                            if (q === d.id)
                                n++;
                        if (e.q[0] === d.id && e.prog > pr)
                            pr = e.prog;
                    }
                    const cost = s.w.price(p, d);
                    card.set({ cost, afford: p.metal >= cost * 0.25, n, prog: n ? Math.max(0, pr) : -1, lock: !s.w.allowed(p, d) });
                } });
        }
    }
    head(pic, title, sub, onPic) {
        const cv = h('canvas'), t = h('b', 'h-t', title), u = h('span', 'h-s', sub), f = h('span', 'fill'), el = h('div', 'head', onPic ? btn('h-pic', onPic, cv) : h('span', 'h-pic', cv), h('div', 'h-txt', t, u, h('span', 'meter', f)));
        this.P.draw(cv, pic, this.s.p.color);
        if (onPic)
            el.firstElementChild.setAttribute('aria-label', 'Ukázat na mapě');
        return { el, title: t, sub: u, fill: f };
    }
    act(ic, label, f, cls = '', key = '') {
        const b = btn('act ' + cls, f, icon(ic), h('span', '', label), key && h('kbd', '', key));
        return b;
    }
    closer() { const b = btn('act slim', () => { this.c.clear(); this.app.click(); }, icon('zavrit')); b.setAttribute('aria-label', 'Zrušit výběr'); return b; }
    order(o, ic, label, key = '') {
        const { c } = this, b = this.act(ic, label, () => c.arm(o), '', key);
        this.live.push(() => { const on = c.mode.k === 'rozkaz' && c.mode.o === o; flag(b, 'on', on); attr(b, 'aria-pressed', String(on)); });
        return b;
    }
    barUnits(us) {
        const { c } = this, kinds = new Map(), bl = us.some(e => e.def.bp > 0), fight = us.some(e => e.def.weapons.length > 0);
        for (const e of us)
            kinds.set(e.def, (kinds.get(e.def) ?? 0) + 1);
        const top = [...kinds.keys()].sort((a, b) => b.cost * (kinds.get(b) ?? 0) - a.cost * (kinds.get(a) ?? 0))[0];
        const hd = this.head(top, '', '', () => c.centre(c.units()));
        this.live.push(() => {
            const a = c.units();
            if (!a.length)
                return;
            let hp = 0, mx = 0;
            for (const e of a) {
                hp += e.hp;
                mx += e.hpm;
            }
            put(hd.title, a.length === 1 ? a[0].def.name : plural(a.length, 'stroj', 'stroje', 'strojů'));
            put(hd.sub, a.length === 1 ? (a[0].rank ? ['', 'Zkušená posádka', 'Veteráni', 'Elita'][a[0].rank] : this.doing(a[0])) : kinds.size === 1 ? top.name : kinds.size + ' druhy'.replace('druhy', kinds.size > 4 ? 'druhů' : 'druhy'));
            hd.fill.style.transform = `scaleX(${(hp / mx).toFixed(3)})`;
            hd.el.dataset.hp = hp / mx > 0.6 ? 'ok' : hp / mx > 0.3 ? 'mid' : 'low';
        });
        this.dock.dataset.k = 'stroje';
        this.bar.append(hd.el);
        const acts = h('div', 'acts');
        if (bl && !fight) {
            acts.append(this.tabs(TABS.slice(1)), this.order('oprava', 'oprava', 'Opravit'), this.order('rozebrat', 'rozebrat', 'Rozebrat'));
            if (this.tab && this.tab !== 'stroje')
                this.stripBuild(this.tab);
        }
        else {
            /* On touch these two are a switch for what a tap means, with a mouse they arm the next click. */
            const sw = h('div', 'switch');
            for (const [k, ic, label, key] of [['postup', 'postup', 'Postup', 'A'], ['presun', 'presun', 'Přesun', 'M']]) {
                const b = btn('act', e => { if (e.pointerType === 'mouse')
                    c.arm(k);
                else {
                    S.tap = k;
                    save();
                    c.mode = { k: 'nic' };
                    this.app.click();
                } }, icon(ic), h('span', '', label), h('kbd', '', key));
                this.live.push(() => { const armed = c.mode.k === 'rozkaz' && c.mode.o === k, on = this.touch ? S.tap === k : armed; flag(b, 'on', on); attr(b, 'aria-pressed', String(on)); });
                sw.append(b);
            }
            if (fight)
                acts.append(sw);
            acts.append(this.act('drzet', 'Držet', () => c.hold(), '', 'H'), this.act('stop', 'Stát', () => c.stop(), '', 'S'), this.order('hlidka', 'hlidka', 'Hlídka', 'P'), this.order('doprovod', 'doprovod', 'Doprovod', 'G'));
            if (kinds.size > 1)
                for (const [d, n] of [...kinds].sort((a, b) => a[0].id - b[0].id)) {
                    const cv = h('canvas'), t = h('b', '', String(n)), b = btn('kind', e => { const a = c.units().filter(u => (e.shiftKey ? u.def !== d : u.def === d)); c.choose(a); }, cv, h('span', '', short(d)), t);
                    b.title = 'Vybrat jen tyto stroje (Shift: vyřadit)';
                    this.P.draw(cv, d, this.s.p.color);
                    this.live.push(() => put(t, String(c.units().filter(u => u.def === d).length)));
                    this.strip.append(b);
                }
        }
        acts.append(this.closer());
        this.bar.append(acts);
    }
    /** Set by the app: did the last input come from a finger? */
    touch = false;
    doing(e) {
        if (e.exit > 0)
            return 'Vyjíždí';
        if (e.emp > 0)
            return 'Vyřazen pulsem';
        if (e.hold)
            return 'Drží pozici';
        const o = e.orders[0];
        if (!o)
            return e.eng ? 'Střílí' : 'Čeká na rozkaz';
        switch (o.t) {
            case 1 /* OT.Move */: return 'Přesouvá se';
            case 2 /* OT.AMove */: return e.eng ? 'Bojuje' : 'Postupuje';
            case 3 /* OT.Attack */: return 'Útočí';
            case 4 /* OT.Patrol */: return 'Hlídkuje';
            case 5 /* OT.Guard */: return 'Doprovází';
            case 6 /* OT.Build */: return 'Staví: ' + short(DEFS[o.k]);
            case 7 /* OT.Repair */: return 'Opravuje';
            default: return 'Rozebírá vraky';
        }
    }
    barHouse(a) {
        const { s, c } = this, e = a[0], d = e.def, p = s.p, w = s.w, n = a.length;
        const hd = this.head(d, n > 1 ? n + '× ' + d.name : d.name, d.role, () => c.centre(c.own()));
        this.dock.dataset.k = 'stavba';
        this.bar.append(hd.el);
        const alive = () => a.filter(q => !q.dead);
        this.live.push(() => {
            const l = alive();
            if (!l.length)
                return;
            let hp = 0, mx = 0;
            for (const q of l) {
                hp += q.hp;
                mx += q.hpm;
            }
            let f = hp / mx, t = d.role;
            if (e.build < 1) {
                f = e.build;
                t = 'Staví se, ' + Math.floor(e.build * 100) + '\u00a0%';
            }
            else if (e.morph >= 0) {
                f = e.morph;
                t = 'Přestavba na ' + short(DEFS[e.morphTo]) + ', ' + Math.floor(e.morph * 100) + '\u00a0%';
            }
            else if (e.tech >= 0) {
                f = e.techP;
                t = TECHS[e.tech].name + ', ' + Math.floor(e.techP * 100) + '\u00a0%';
            }
            else if (d.sup && d.sup !== 'destnik')
                t = e.beam > 0 ? 'Paprsek hoří' : e.charge >= 1 ? 'Nabito' : 'Nabíjí, ' + Math.floor(e.charge * 100) + '\u00a0%';
            else if (d.sup === 'destnik')
                t = e.charge >= 1 ? 'Střela připravena' : 'Nabíjí, ' + Math.floor(e.charge * 100) + '\u00a0%';
            else if (d.shield)
                t = e.shOff > 0 ? 'Štít padl, obnovuje se' : 'Štít ' + num(e.sh) + '/' + num(e.shm);
            else if (d.power < 0 && p.eff < 0.97)
                t = 'Málo proudu, běží na ' + Math.round(p.eff * 100) + '\u00a0%';
            else if (d.income)
                t = '+' + num1(d.income * p.rate * (d.site === 1 ? p.m.ore : 1) * (d.power < 0 ? p.eff : 1)) + ' kovu za sekundu';
            else if (d.power > 0)
                t = '+' + num(d.power * p.m.power) + ' elektřiny';
            put(hd.sub, t);
            hd.fill.style.transform = `scaleX(${Math.min(1, f).toFixed(3)})`;
            hd.el.dataset.hp = e.build < 1 || e.morph >= 0 || e.tech >= 0 ? 'hot' : f > 0.6 ? 'ok' : f > 0.3 ? 'mid' : 'low';
        });
        const acts = h('div', 'acts');
        if (e.build < 1 || e.morph >= 0 || e.tech >= 0) {
            acts.append(this.act('zavrit', e.build < 1 ? 'Zrušit stavbu' : e.morph >= 0 ? 'Zrušit přestavbu' : 'Zrušit vývoj', () => { s.send([22 /* C.Cancel */, ...alive().map(q => q.id)]); this.app.click(); }), this.closer());
            this.bar.append(acts);
            return;
        }
        /* Upgrades first, they are the biggest decision */
        for (const k of d.up) {
            const u = KEY[k], card = new Card(u, this.P, p.color, { tap: () => { const why = c.locked(u); if (why) {
                    c.say(why);
                    c.beep('chyba');
                    return;
                } s.send([10 /* C.Morph */, u.id, ...alive().map(q => q.id)]); c.beep('stavba'); }, info: (on, q, t) => this.info(on, q, t) }, short(u), true);
            this.strip.append(card.el);
            this.cards.push({ c: card, key: '', up: () => card.set({ cost: u.cost, afford: p.metal >= u.cost * 0.25, lock: !w.allowed(p, u) }) });
        }
        if (d.up.length && (d.builds.length || d.key === 'kancelar'))
            this.strip.append(h('span', 'div'));
        if (d.builds.length) {
            this.stripMake(a);
            const q = h('div', 'queue'), sig = { v: '' };
            this.live.push(() => {
                const l = alive(), m = l.reduce((x, y) => (y.q.length > x.q.length ? y : x), l[0]);
                if (!m)
                    return;
                const g = [];
                for (const id of m.q)
                    if (g.length && g[g.length - 1][0] === id)
                        g[g.length - 1][1]++;
                    else
                        g.push([id, 1]);
                const v = m.id + ':' + g.join(';');
                if (v !== sig.v) {
                    sig.v = v;
                    q.replaceChildren();
                    for (const [i, [id, k]] of g.slice(0, this.wide ? 6 : 3).entries()) {
                        const cv = h('canvas'), b = btn('qi', () => { s.send([8 /* C.Produce */, id, -1, ...alive().map(z => z.id)]); this.app.click(); }, cv, k > 1 && h('b', '', String(k)), i === 0 && h('span', 'meter', h('span', 'fill')));
                        b.setAttribute('aria-label', 'Odebrat z fronty: ' + DEFS[id].name);
                        this.P.draw(cv, DEFS[id], p.color);
                        q.append(b);
                    }
                    if (!g.length)
                        q.append(h('span', 'q-none', 'Fronta je prázdná'));
                }
                const f = q.querySelector('.fill');
                if (f)
                    f.style.transform = `scaleX(${m.prog.toFixed(3)})`;
            });
            const rep = this.act('opakovat', 'Opakovat', () => { s.send([18 /* C.Repeat */, alive()[0]?.rep ? 0 : 1, ...alive().map(z => z.id)]); this.app.click(); });
            this.live.push(() => { const on = !!alive()[0]?.rep; flag(rep, 'on', on); attr(rep, 'aria-pressed', String(on)); });
            acts.append(q, rep, this.order('vlajka', 'vlajka', 'Sraz'));
        }
        if (d.key === 'kancelar') {
            for (const t of TECHS) {
                const b = btn('tech', () => { s.send([17 /* C.Tech */, t.id, e.id]); c.beep('stavba'); }, h('b', '', t.name), h('span', '', t.desc), h('span', 'c-cost', icon('kov'), h('b', '', num(t.cost))));
                this.live.push(() => { const done = (p.techs & (1 << t.id)) !== 0; b.disabled = done; flag(b, 'done', done); flag(b, 'poor', !done && p.metal < t.cost * 0.25); });
                this.strip.append(b);
            }
        }
        if (d.sup && d.sup !== 'destnik') {
            const f = this.act('cil', 'Zamířit', () => c.startSuper(e.id), 'main');
            this.live.push(() => { const ok = e.charge >= 1 || e.beam > 0; f.disabled = !ok; });
            acts.append(f);
        }
        if (d.key !== 'velitelstvi') {
            const back = () => Math.round(alive().reduce((v, q) => v + q.def.cost * 0.5 * (q.hp / q.hpm), 0));
            const t = h('span', '', 'Prodat'), b = btn('act sell', () => {
                if (this.sellT && performance.now() - this.sellT < 2600) {
                    s.send([13 /* C.Sell */, ...alive().map(q => q.id)]);
                    c.clear();
                    c.beep('klik');
                }
                else {
                    this.sellT = performance.now();
                    this.app.click();
                }
            }, icon('prodat'), t);
            this.live.push(() => { const arm = this.sellT > 0 && performance.now() - this.sellT < 2600; flag(b, 'sure', arm); put(t, arm ? 'Vážně? +' + num(back()) : 'Prodat'); });
            acts.append(b);
        }
        acts.append(this.closer());
        this.bar.append(acts);
    }
    barForeign(e) {
        const p = this.s.w.players[e.owner], hd = this.head(e.def, e.def.name, (e.team === this.s.team ? 'Spojenec ' : 'Nepřítel ') + p.name);
        this.P.draw(hd.el.querySelector('canvas'), e.def, p.color);
        this.live.push(() => { hd.fill.style.transform = `scaleX(${(e.hp / e.hpm).toFixed(3)})`; hd.el.dataset.hp = e.hp / e.hpm > 0.6 ? 'ok' : e.hp / e.hpm > 0.3 ? 'mid' : 'low'; });
        const v = versus(e.def);
        this.bar.append(hd.el, h('p', 'note', v.good.length ? 'Silný proti ' + v.good.join(' a ') + '.' : e.def.desc), h('div', 'acts', this.closer()));
    }
    barBuild(m) {
        const { c } = this, d = m.def, hd = this.head(d, d.name, ''), note = h('p', 'note');
        this.dock.dataset.k = 'mise';
        const ok = this.act('ano', d.wall ? 'Hotovo' : 'Postavit', () => { if (d.wall)
            c.mode = { k: 'nic' };
        else if (m.set)
            c.confirmBuild(false); }, 'main'), more = this.act('plus', 'A další', () => { if (m.set)
            c.confirmBuild(true); }, 'touch');
        hd.el.classList.add('bare');
        this.live.push(() => {
            put(hd.sub, num(d.cost) + ' kovu' + (d.power < 0 ? ', bere ' + num(-d.power) + ' elektřiny' : d.power > 0 ? ', dá ' + num(d.power) + ' elektřiny' : ''));
            put(note, c.whyText(m) || (d.wall ? 'Táhni po mapě a postavíš celou řadu.' : !m.set ? (d.site === 1 || d.site === 2 ? 'Klepni poblíž žíly, stavba si sedne sama.' : 'Klepni na mapu, kam má přijít.') : this.touch ? 'Posuň ji prstem, nebo potvrď.' : 'Klikni na místo. Se Shiftem jich postavíš víc.'));
            flag(note, 'bad', !!c.whyText(m));
            if (!d.wall)
                ok.disabled = !m.set || !!m.why;
            more.disabled = ok.disabled;
        });
        const no = this.act('zavrit', 'Zrušit', () => c.cancel());
        this.bar.append(hd.el, note, h('div', 'acts', d.wall ? null : no, !d.wall && more, ok));
    }
    barAim(m) {
        const { c, s } = this;
        this.dock.dataset.k = 'mise';
        if (m.k === 'paprsek') {
            const f = h('span', 'fill');
            this.live.push(() => { const e = s.w.byId[m.id]; f.style.transform = `scaleX(${e && e.beam > 0 ? (e.beam / SUN_T).toFixed(3) : 1})`; });
            this.bar.append(h('div', 'head bare', h('div', 'h-txt', h('b', 'h-t', 'Slunovrat hoří'), h('span', 'h-s', this.touch ? 'Veď paprsek prstem.' : 'Veď paprsek kurzorem.'), h('span', 'meter big', f))));
            return;
        }
        const name = m.k === 'sila' ? CARDS[m.card].name : s.w.byId[m.id]?.def.name ?? '', desc = m.k === 'sila' ? CARDS[m.card].desc : s.w.byId[m.id]?.def.desc ?? '';
        const go = this.act('cil', 'Odpálit', () => { if (m.set)
            c.fire(); }, 'main danger');
        this.live.push(() => { go.disabled = !m.set; });
        this.bar.append(h('div', 'head bare', h('div', 'h-txt', h('b', 'h-t', name), h('span', 'h-s', m.set ? desc : 'Klepni na cíl.'))), h('p', 'note', desc), h('div', 'acts', this.act('zavrit', 'Zrušit', () => c.cancel()), go));
    }
    /* ───────────── Details of a card ───────────── */
    info(on, k, touch, make) {
        clearTimeout(this.tipT);
        if (!on) {
            if (this.tipFor === k && !this.tipTouch)
                this.closeTip();
            return;
        }
        const show = () => {
            const d = k.d, p = this.s.p, v = versus(d), row = (a, b) => h('div', 'tr', h('span', '', a), h('b', '', b)), why = this.c.locked(d);
            this.tip.replaceChildren(h('div', 't-h', h('b', '', d.name), h('span', '', d.role)), h('p', '', d.desc));
            if (why)
                this.tip.append(h('p', 't-why', icon('zamek'), h('span', '', why)));
            const g = h('div', 't-g', row('Cena', num(this.s.w.price(p, d)) + ' kovu'), row('Výroba', num(d.time / (d.b ? p.m.build : p.m.prod)) + ' s'), row('Výdrž', num(d.hp) + ', ' + ARMOR[d.arm]));
            if (reach(d))
                g.append(row('Dostřel', num1(reach(d))));
            if (d.pop > 1)
                g.append(row('Zabere v armádě', String(d.pop)));
            if (d.power)
                g.append(row('Elektřina', (d.power > 0 ? '+' : '−') + num(Math.abs(d.power))));
            if (d.income)
                g.append(row('Příjem', '+' + d.income + ' kovu/s'));
            if (!d.b)
                g.append(row('Pohyb', moves(d)));
            this.tip.append(g);
            if (v.good.length)
                this.tip.append(h('p', 't-ok', 'Silný proti ' + v.good.join(', ') + '.'));
            if (v.bad.length)
                this.tip.append(h('p', 't-no', 'Slabý proti ' + v.bad.join(', ') + '.'));
            if (touch) {
                const b = h('div', 't-b');
                if (make)
                    b.append(btn('act', () => make(-1), icon('minus'), h('span', '', 'Ubrat')), btn('act', () => make(5), icon('plus'), h('span', '', 'Přidat 5')));
                b.append(btn('act', () => this.closeTip(), icon('zavrit'), h('span', '', 'Zavřít')));
                this.tip.append(b);
            }
            this.tip.hidden = false;
            this.tipFor = k;
            this.tipTouch = touch;
            // Sit above the dock, centred on the card, inside the screen.
            const r = k.el.getBoundingClientRect(), o = this.root.getBoundingClientRect(), dk = this.dock.getBoundingClientRect(), W = this.tip.offsetWidth;
            this.tip.style.left = Math.round(Math.max(8, Math.min(o.width - W - 8, r.left - o.left + r.width / 2 - W / 2))) + 'px';
            this.tip.style.bottom = Math.round(o.bottom - dk.top + 8) + 'px';
        };
        if (touch)
            show();
        else
            this.tipT = window.setTimeout(show, this.tip.hidden ? 260 : 0);
    }
    closeTip() { clearTimeout(this.tipT); this.tip.hidden = true; this.tipFor = null; this.tipTouch = false; }
    /** Touching the battlefield closes what is only informative. */
    touched() { if (this.tipTouch)
        this.closeTip(); }
    levelInfo() {
        const p = this.s.p, next = LEVELS[p.lvl];
        this.news('info', next ? 'Do povýšení zbývá zničit stroje a stavby za ' + num(next - p.xp) + ' kovu.' : 'Máš nejvyšší hodnost.', undefined, 'hod');
    }
    static req = reqMet;
    static add = add;
}
