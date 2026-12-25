// What the game needs when it runs as its own page: a copy for playing without the net, updates, full screen.
import { WEB } from '../net/web.js';
import { btn, h, icon } from './dom.js';
import { overlay } from './screens.js';
import { store } from './settings.js';
const nav = navigator;
const IOS = /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
/** Started from its icon, without the bars of a browser. */
const APP = nav.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
/* ───────────── Full screen ───────────── */
/** iPhone allows full screen only to a page opened from the home screen. */
export const homeOnly = WEB && IOS && !APP;
export const full = {
    can: WEB && !IOS && document.fullscreenEnabled === true,
    get on() { return !!document.fullscreenElement; },
    flip() {
        if (document.fullscreenElement) {
            void document.exitFullscreen();
            return;
        }
        // Esc belongs to the game; holding it still leaves full screen.
        void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => nav.keyboard?.lock?.(['Escape'])).catch(() => { });
    },
};
const SEEN = 'vyhen.vprohlizeci';
/** How to put the game on the home screen. `asked`: opened by the player, not by itself. */
export function homeGuide(asked, close) {
    if (!homeOnly || (!asked && store.get(SEEN)))
        return null;
    const li = (ic, a, b) => h('li', '', h('span', 'hg-i', icon(ic)), h('span', '', h('b', '', a), h('span', '', b)));
    return overlay('b-home', 'Hraj na celou obrazovku', h('p', 'sub', 'Přidej si Výheň na plochu. Z ikony se otevře bez lišt.'), h('ol', 'hg', li('tecky', 'Klepni na tři tečky', 'Jsou dole v Safari vedle adresy. Když je nevidíš, přejdi na další krok.'), li('sdilet', 'Klepni na Sdílet', 'Čtverec se šipkou nahoru.'), li('plocha', 'Vyber Přidat na plochu', 'Potvrď Přidat a otevři Výheň z plochy.')), btn('link', () => { store.set(SEEN, '1'); close(); }, asked ? 'Zavřít' : 'Teď hrát v prohlížeči'));
}
/** A game opened from its icon while the phone lies sideways gets a shorter screen from iOS until it is turned once. */
export const cropped = () => APP && /iPhone/.test(nav.userAgent) && innerWidth > innerHeight && innerHeight < Math.min(screen.width, screen.height) - 30;
/* ───────────── Screen stays lit during a match ───────────── */
let lock = null;
export function awake(on) {
    if (!on) {
        void lock?.release().catch(() => { });
        lock = null;
        return;
    }
    if (lock || document.hidden)
        return;
    void nav.wakeLock?.request('screen').then(l => { lock = l; l.addEventListener?.('release', () => { if (lock === l)
        lock = null; }); }).catch(() => { });
}
/* ───────────── Updates ───────────── */
let ready = false, had = false, reg = null, asked = 0;
/** A new version waits: take it as soon as nothing is being played. */
export function renew(idle) { if (ready && idle) {
    ready = false;
    location.reload();
} }
export function serve(idle) {
    if (!WEB || !('serviceWorker' in nav) || (location.hostname === 'localhost' && !/[?&]sw/.test(location.search)))
        return;
    had = !!nav.serviceWorker.controller;
    nav.serviceWorker.addEventListener('controllerchange', () => { if (had) {
        ready = true;
        renew(idle());
    } had = true; });
    void nav.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { reg = r; asked = Date.now(); }).catch(() => { });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && reg && Date.now() - asked > 60000) {
        asked = Date.now();
        void reg.update().catch(() => { });
    } });
}
