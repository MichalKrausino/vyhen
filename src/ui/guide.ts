// The first battle: one instruction at a time, checked against what really happens in the game.
import type { Match } from '../play/match.js';
import { KEY } from '../sim/defs.js';
import { btn, cz, h, icon, put } from './dom.js';
import { S, save } from './settings.js';

interface Step {
  title: string;
  text: (touch: boolean) => string;
  ok: () => boolean;
  /** Progress such as "2 ze 4". */
  count?: () => string;
  /** Button to light up: CSS selector inside the panel. */
  look?: () => string;
  at?: () => { x: number; y: number } | null;
}

export class Guide {
  readonly el = h('section', 'guide');
  private n = -1;
  private t = 0;
  private done = 0;
  private lit: Element | null = null;
  private title = h('b'); private text = h('p'); private cnt = h('span', 'g-n');
  private readonly steps: Step[];
  private x0: number; private z0: number; private d0: number; private far = 0; private zoomed = 0;
  over = false;

  constructor(readonly m: Match) {
    const { s, ctl, cam, hud } = m, w = s.w, p = s.p, all = (k: string): number => p.all[KEY[k].id], got = (k: string): number => p.cnt[KEY[k].id];
    this.x0 = cam.x; this.z0 = cam.z; this.d0 = cam.dist;
    /** Steps for putting up a building: open the tab, choose the card, confirm. */
    const place = (tab: string, k: string) => (): string => ctl.mode.k === 'stavba' ? (ctl.mode.def.key === k ? (ctl.mode.set ? '.act.main' : '') : '.act:not(.main)') : hud.tab === tab ? `.card[data-k=${k}]` : `.tab[data-t=${tab}]`;
    const hq = w.ents.find(e => e.owner !== s.me && e.def.hq)!;
    const goal = this.halfway(hq.x, hq.y);
    this.steps = [
      { title: 'Rozhlédni se', text: t => t ? 'Jedním prstem posuň mapu, dvěma ji přibliž nebo oddal.' : 'Mapu posuneš dvěma prsty na trackpadu nebo šipkami, přiblížíš sevřením prstů nebo kolečkem.', ok: () => this.far > 5 && this.zoomed > 0.12 },
      { title: 'Postav dva doly', text: t => `Otevři Zdroje, vyber Důl a ${t ? 'klepni' : 'klikni'} poblíž rudné žíly. Postaví ho nejbližší stavitel sám.`, ok: () => all('dul') >= 2, count: () => Math.min(2, all('dul')) + ' ze 2', look: place('eko', 'dul') },
      { title: 'Přidej elektřinu', text: () => 'Postav parní elektrárnu kamkoli na rovinu. Když proud dojde, výroba i štíty zpomalí.', ok: () => all('parni') >= 1, look: place('eko', 'parni') },
      { title: 'Postav Dílnu', text: () => 'Najdeš ji v záložce Výroba. Vyjedou z ní první tanky. Počkej, než ji stavitelé dokončí.', ok: () => got('dilna') >= 1, count: () => { const e = w.ents.find(q => q.owner === s.me && q.def.key === 'dilna'); return e && e.build < 1 ? Math.floor(e.build * 100) + '\u00a0%' : ''; }, look: () => all('dilna') ? '' : place('vyroba', 'dilna')() },
      { title: 'Zvol směr', text: t => `Dílna stojí. ${t ? 'Klepni' : 'Klikni'} na Zvol směr a vyber si jeden ze tří. Podle něj se ti budou otevírat další stroje.`, ok: () => p.main >= 0, look: () => '.pickme' },
      { title: 'Vyrob čtyři tanky', text: t => `V záložce Stroje ${t ? 'klepni čtyřikrát' : 'klikni čtyřikrát'} na Kladivo. Podržením tlačítka zjistíš, proti čemu je dobré.`.replace('Podržením tlačítka', t ? 'Podržením tlačítka' : 'Najetím kurzoru'), ok: () => got('kladivo') >= 4, count: () => Math.min(4, got('kladivo')) + ' ze 4', look: () => this.queued('kladivo') + got('kladivo') >= 4 ? '' : hud.tab === 'stroje' || ctl.own().some(e => e.def.key === 'dilna') ? '.card[data-k=kladivo]' : '.tab[data-t=stroje]' },
      { title: 'Pošli je vpřed', text: t => t ? 'Klepni na Armáda a potom na označené místo na mapě. Stroje cestou samy bojují.' : 'Klikni na Armáda, stiskni A a klikni na označené místo. Stroje cestou samy bojují.', ok: () => w.ents.some(e => e.owner === s.me && !e.def.b && e.def.weapons.length > 0 && Math.hypot(e.x - goal.x, e.y - goal.y) < 7), look: () => ctl.units().some(e => e.def.weapons.length > 0) ? '' : '.sb[data-t=armada]', at: () => goal },
      { title: 'Vezmi s sebou velitele', text: t => `Hutmistr čeká u základny. ${t ? 'Klepni' : 'Klikni'} na jeho obrázek vpravo nahoře a pošli ho za tanky. Sílí s každým nepřítelem, který padne.`, ok: () => { const e = ctl.hero(); return !e || Math.hypot(e.x - p.sx, e.y - p.sy) > 9 || (ctl.sel.has(e.id) && e.orders.length > 0 && Math.hypot(e.vx, e.vy) > 0.5); }, look: () => { const e = ctl.hero(); return e && ctl.sel.has(e.id) ? '' : '.chief'; }, at: () => goal },
      { title: 'Vyvíjej dál', text: () => 'V záložce Vývoj čeká dvojice. Vyber jedno z nich, druhé se zamkne. Zaplatíš kovem a za chvíli ho máš.', ok: () => p.devW >= 0 || p.got.length > 0, look: () => hud.tab === 'vyvoj' ? '.dv-p .pk' : '.tab[data-t=vyvoj]' },
      { title: 'Kryj si záda', text: () => 'Postav u základny Dělo ze záložky Obrana. Věže střílejí samy a stroje bez rozkazu přijedou základně na pomoc.', ok: () => all('delo') + all('kulomet') >= 1, look: place('obrana', 'delo') },
      { title: 'Teď ho poraz', text: () => 'Vyráběj a vyvíjej dál, pak znič nepřátelské Velitelství. Na malé mapě vlevo dole ho najdeš v opačném rohu.', ok: () => this.t > 14, at: () => ({ x: hq.x, y: hq.y }) },
    ];
    const skip = btn('g-x', () => this.end(), icon('zavrit'));
    skip.setAttribute('aria-label', 'Ukončit průvodce');
    this.el.append(h('div', 'g-t', this.title, this.cnt), this.text, skip);
    this.el.setAttribute('aria-live', 'polite');
    hud.mid.prepend(this.el);
    this.next();
  }
  /** A spot on the way to the enemy, reachable for tanks. */
  private halfway(x: number, y: number): { x: number; y: number } {
    const { w, p } = this.m.s, q = w.nav.nearest(p.sx + (x - p.sx) * 0.42, p.sy + (y - p.sy) * 0.42, 0, p.team, 24);
    return q ? { x: q.x, y: q.y } : { x: p.sx + 10, y: p.sy };
  }
  private queued(k: string): number { let n = 0; for (const e of this.m.s.w.ents) if (e.owner === this.m.s.me) for (const q of e.q) if (q === KEY[k].id) n++; return n; }

  private next(): void {
    this.n++;
    this.t = 0;
    this.done = 0;
    if (this.n >= this.steps.length) { this.end(); return; }
    if (this.n >= 6) { S.guided = true; save(); }
    const q = this.steps[this.n];
    this.el.classList.remove('done');
    put(this.title, cz(q.title));
    put(this.text, cz(q.text(this.m.hud.touch)));
  }
  /** Beacon on the ground for the current step. */
  beacon(): { x: number; y: number }[] { const a = this.over ? null : this.steps[this.n]?.at?.(); return a ? [a] : []; }

  frame(dt: number): void {
    if (this.over) return;
    const { cam, hud } = this.m, q = this.steps[this.n];
    this.t += dt;
    this.far = Math.max(this.far, Math.hypot(cam.x - this.x0, cam.z - this.z0));
    this.zoomed = Math.max(this.zoomed, Math.abs(Math.log(cam.dist / this.d0)));
    if (this.done > 0) { if ((this.done -= dt) <= 0) this.next(); return; }
    put(this.cnt, q.count?.() ?? '');
    const sel = q.look?.() ?? '', e = sel ? hud.root.querySelector(sel) : null;
    if (e !== this.lit) { this.lit?.classList.remove('look'); e?.classList.add('look'); this.lit = e; }
    if (this.t > 0.6 && q.ok()) { this.done = 1.1; this.el.classList.add('done'); put(this.cnt, 'Hotovo'); this.lit?.classList.remove('look'); this.lit = null; hud.c.beep('stavba'); }
  }
  end(): void {
    this.over = true;
    this.lit?.classList.remove('look');
    this.el.remove();
    S.guided = true;
    save();
  }
}
