const KEY = 'vyhen.nastaveni';
const DEF = {
    name: '', color: 0, quality: 0, sound: 0.8, music: 0.6, drag: 'mapa', tap: 'postup', right: 'presun', wheel: 'auto', bars: 1, shake: true, edge: false,
    autopause: true, guided: false, last: {}, best: {},
};
export const store = {
    get(k) { try {
        return localStorage.getItem(k);
    }
    catch {
        return null;
    } },
    set(k, v) { try {
        localStorage.setItem(k, v);
        return true;
    }
    catch {
        return false;
    } },
    del(k) { try {
        localStorage.removeItem(k);
    }
    catch { /* private mode */ } },
};
function load() {
    try {
        return { ...DEF, ...JSON.parse(store.get(KEY) ?? '{}') };
    }
    catch {
        return { ...DEF };
    }
}
export const S = load();
const subs = new Set();
export function save() {
    store.set(KEY, JSON.stringify(S));
    for (const f of subs)
        f();
}
export const onSettings = (f) => { subs.add(f); };
