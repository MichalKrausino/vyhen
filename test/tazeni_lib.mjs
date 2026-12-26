// A conquest carried on without fighting: results by a coin, choices by a taste. `lean`: the way he prefers, or -1 for whatever comes.
export const MAIN = [['kladivo', 'dikobraz', 'kovadlina', 'cvrcek'], ['skvor', 'knezice', 'rohac', 'saranc'], ['ametyst', 'beryl', 'topaz', 'jiskra'], ['plechac', 'hrebik', 'kostlivec', 'krysa']];
export function picks(c, T, W, R, lean = -1) {
  c.gain = null;
  for (let q; (q = T.waits(c));) T.choose(c, W.pair(q.way, q.step)[R() < .5 ? 0 : 1].id);
  while (c.offer) { const o = c.offer, l = o.find(i => W.BOON[i].way === lean); T.take(c, l ?? o[Math.floor(R() * o.length)]); for (let q; (q = T.waits(c));) T.choose(c, W.pair(q.way, q.step)[R() < .5 ? 0 : 1].id); }
}
/** What a usual battle of this length brings to the crews and to the commander. */
export function tale(c, win, R, sec = 600) { const m = MAIN[c.race], short = R() < .3, v = (short ? 5000 : 14000) + R() * 14000; return { win, sec, learned: (short ? 17000 : 60000) + R() * (short ? 25000 : 110000), deeds: { [m[0]]: Math.round(v * .5), [m[1]]: Math.round(v * .1), [m[2]]: Math.round(v * .3), [m[3]]: Math.round(v * .06) } }; }
export function fought(c, T, W, l, win, R, lean = -1) { c.fight = { land: l.id, kind: T.kindOf(c, l) }; c.news = T.settle(c, tale(c, win, R)); c.news = []; picks(c, T, W, R, lean); }
