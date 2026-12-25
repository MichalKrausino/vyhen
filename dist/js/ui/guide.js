import { KEY } from '../sim/defs.js';
import { btn, cz, h, icon, put } from './dom.js';
import { S, save } from './settings.js';
export class Guide {
    m;
    el = h('section', 'guide');
    n = -1;
    t = 0;
    done = 0;
    lit = null;
    title = h('b');
    text = h('p');
    cnt = h('span', 'g-n');
    steps;
    x0;
    z0;
    d0;
    far = 0;
    zoomed = 0;
    over = false;
    constructor(m) {
        this.m = m;
        const { s, ctl, cam, hud } = m, w = s.w, p = s.p, all = (k) => p.all[KEY[k].id], got = (k) => p.cnt[KEY[k].id];
        this.x0 = cam.x;
        this.z0 = cam.z;
        this.d0 = cam.dist;
        /** Steps for putting up a building: open the tab, choose the card, confirm. */
        const place = (tab, k) => () => ctl.mode.k === 'stavba' ? (ctl.mode.def.key === k ? (ctl.mode.set ? '.act.main' : '') : '.act:not(.main)') : hud.tab === tab ? `.card[data-k=${k}]` : `.tab[data-t=${tab}]`;
        const hq = w.ents.find(e => e.owner !== s.me && e.def.key === 'velitelstvi');
        const goal = this.halfway(hq.x, hq.y);
        this.steps = [
            { title: 'Rozhlédni se', text: t => t ? 'Jedním prstem posuň mapu, dvěma ji přibliž nebo oddal.' : 'Mapu posuneš dvěma prsty na trackpadu nebo šipkami, přiblížíš sevřením prstů nebo kolečkem.', ok: () => this.far > 5 && this.zoomed > 0.12 },
            { title: 'Postav dva doly', text: t => `Otevři Zdroje, vyber Důl a ${t ? 'klepni' : 'klikni'} poblíž rudné žíly. Postaví ho nejbližší stavitel sám.`, ok: () => all('dul') >= 2, count: () => Math.min(2, all('dul')) + ' ze 2', look: place('eko', 'dul') },
            { title: 'Přidej elektřinu', text: () => 'Postav parní elektrárnu kamkoli na rovinu. Když proud dojde, výroba i štíty zpomalí.', ok: () => all('parni') >= 1, look: place('eko', 'parni') },
            { title: 'Postav Dílnu', text: () => 'Najdeš ji v záložce Výroba. Vyjedou z ní první tanky. Počkej, než ji stavitelé dokončí.', ok: () => got('dilna') >= 1, count: () => { const e = w.ents.find(q => q.owner === s.me && q.def.key === 'dilna'); return e && e.build < 1 ? Math.floor(e.build * 100) + '\u00a0%' : ''; }, look: () => all('dilna') ? '' : place('vyroba', 'dilna')() },
            { title: 'Vyrob čtyři tanky', text: t => `V záložce Stroje ${t ? 'klepni čtyřikrát' : 'klikni čtyřikrát'} na Kladivo. Podržením tlačítka zjistíš, proti čemu je dobré.`.replace('Podržením tlačítka', t ? 'Podržením tlačítka' : 'Najetím kurzoru'), ok: () => got('kladivo') >= 4, count: () => Math.min(4, got('kladivo')) + ' ze 4', look: () => this.queued('kladivo') + got('kladivo') >= 4 ? '' : hud.tab === 'stroje' || ctl.own().some(e => e.def.key === 'dilna') ? '.card[data-k=kladivo]' : '.tab[data-t=stroje]' },
            { title: 'Pošli je vpřed', text: t => t ? 'Klepni na Armáda a potom na označené místo na mapě. Stroje cestou samy bojují.' : 'Klikni na Armáda, stiskni A a klikni na označené místo. Stroje cestou samy bojují.', ok: () => w.ents.some(e => e.owner === s.me && !e.def.b && e.def.weapons.length > 0 && Math.hypot(e.x - goal.x, e.y - goal.y) < 7), look: () => ctl.units().some(e => e.def.weapons.length > 0) ? '' : '.sb[data-t=armada]', at: () => goal },
            { title: 'Kryj si záda', text: () => 'Postav u základny Dělo ze záložky Obrana. Věže střílejí samy a stavitelé je opravují.', ok: () => all('delo') + all('kulomet') >= 1, look: place('obrana', 'delo') },
            { title: 'Teď ho poraz', text: () => 'Vyráběj dál, sbírej hodnosti a znič nepřátelské Velitelství. Na malé mapě vlevo dole ho najdeš v opačném rohu.', ok: () => this.t > 14, at: () => ({ x: hq.x, y: hq.y }) },
        ];
        const skip = btn('g-x', () => this.end(), icon('zavrit'));
        skip.setAttribute('aria-label', 'Ukončit průvodce');
        this.el.append(h('div', 'g-t', this.title, this.cnt), this.text, skip);
        this.el.setAttribute('aria-live', 'polite');
        hud.mid.prepend(this.el);
        this.next();
    }
    /** A spot on the way to the enemy, reachable for tanks. */
    halfway(x, y) {
        const { w, p } = this.m.s, q = w.nav.nearest(p.sx + (x - p.sx) * 0.42, p.sy + (y - p.sy) * 0.42, 0, p.team, 24);
        return q ? { x: q.x, y: q.y } : { x: p.sx + 10, y: p.sy };
    }
    queued(k) { let n = 0; for (const e of this.m.s.w.ents)
        if (e.owner === this.m.s.me)
            for (const q of e.q)
                if (q === KEY[k].id)
                    n++; return n; }
    next() {
        this.n++;
        this.t = 0;
        this.done = 0;
        if (this.n >= this.steps.length) {
            this.end();
            return;
        }
        if (this.n >= 5) {
            S.guided = true;
            save();
        }
        const q = this.steps[this.n];
        this.el.classList.remove('done');
        put(this.title, cz(q.title));
        put(this.text, cz(q.text(this.m.hud.touch)));
    }
    /** Beacon on the ground for the current step. */
    beacon() { const a = this.over ? null : this.steps[this.n]?.at?.(); return a ? [a] : []; }
    frame(dt) {
        if (this.over)
            return;
        const { cam, hud } = this.m, q = this.steps[this.n];
        this.t += dt;
        this.far = Math.max(this.far, Math.hypot(cam.x - this.x0, cam.z - this.z0));
        this.zoomed = Math.max(this.zoomed, Math.abs(Math.log(cam.dist / this.d0)));
        if (this.done > 0) {
            if ((this.done -= dt) <= 0)
                this.next();
            return;
        }
        put(this.cnt, q.count?.() ?? '');
        const sel = q.look?.() ?? '', e = sel ? hud.root.querySelector(sel) : null;
        if (e !== this.lit) {
            this.lit?.classList.remove('look');
            e?.classList.add('look');
            this.lit = e;
        }
        if (this.t > 0.6 && q.ok()) {
            this.done = 1.1;
            this.el.classList.add('done');
            put(this.cnt, 'Hotovo');
            this.lit?.classList.remove('look');
            this.lit = null;
            hud.c.beep('stavba');
        }
    }
    end() {
        this.over = true;
        this.lit?.classList.remove('look');
        this.el.remove();
        S.guided = true;
        save();
    }
}
