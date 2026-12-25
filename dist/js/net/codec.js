/** How many leading numbers of each command are not unit ids. */
const HEAD = {
    [1 /* C.Move */]: 4, [2 /* C.AMove */]: 4, [3 /* C.Patrol */]: 4, [4 /* C.Attack */]: 3, [5 /* C.Stop */]: 1, [6 /* C.Hold */]: 1, [7 /* C.Build */]: 5, [8 /* C.Produce */]: 3, [9 /* C.Rally */]: 3, [10 /* C.Morph */]: 2,
    [11 /* C.Repair */]: 3, [12 /* C.Reclaim */]: 4, [13 /* C.Sell */]: 1, [18 /* C.Repeat */]: 2, [19 /* C.Guard */]: 3, [20 /* C.Wall */]: 7, [22 /* C.Cancel */]: 1,
};
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const INV = [];
for (let i = 0; i < 64; i++)
    INV[A.charCodeAt(i)] = i;
/** Six-bit characters, five bits of value and one "more follows". */
function put(v) {
    let s = '', u = v < 0 ? -v * 2 - 1 : v * 2;
    do {
        const d = u % 32;
        u = (u - d) / 32;
        s += A[u > 0 ? d + 32 : d];
    } while (u > 0);
    return s;
}
export function encode(c) {
    const n = HEAD[c[0]] ?? c.length, head = c.slice(0, n), ids = c.slice(n).sort((a, b) => a - b);
    let s = put(c.length) + head.map(v => put(Math.round(v))).join(''), p = 0;
    for (const i of ids) {
        s += put(i - p);
        p = i;
    }
    return s;
}
export function decode(s) {
    const out = [];
    let at = 0;
    const get = () => {
        let u = 0, k = 1;
        for (;;) {
            const d = INV[s.charCodeAt(at++)];
            if (d === undefined)
                throw new Error('bad message');
            u += (d & 31) * k;
            if (d < 32)
                break;
            k *= 32;
        }
        return u % 2 ? -(u + 1) / 2 : u / 2;
    };
    while (at < s.length) {
        const len = get();
        if (len < 1 || len > 1200)
            throw new Error('bad message');
        const c = [get()], n = HEAD[c[0]] ?? len;
        let p = 0;
        for (let i = 1; i < len; i++) {
            const v = get();
            if (i < n)
                c.push(v);
            else {
                p += v;
                c.push(p);
            }
        }
        out.push(c);
    }
    return out;
}
