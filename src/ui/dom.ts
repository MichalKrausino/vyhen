// Small helpers for building the interface: elements, icons, Czech typography.

export type Kid = Node | string | number | null | undefined | false;

/** Create an element. Class names may be empty; children are appended in order. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (tag === 'button') (e as HTMLButtonElement).type = 'button';
  add(e, ...kids);
  return e;
}
export function add(e: Element, ...kids: Kid[]): void {
  for (const k of kids) if (k !== null && k !== undefined && k !== false) e.append(typeof k === 'number' ? String(k) : typeof k === 'string' ? cz(k) : k);
}
/** Write text only when it changed: the interface refreshes many times a second. */
export function put(e: Node, t: string): void {
  if (e.textContent !== t) e.textContent = t;
}
export function flag(e: Element, cls: string, on: boolean): void {
  if (e.classList.contains(cls) !== on) e.classList.toggle(cls, on);
}
export function attr(e: Element, k: string, v: string | null): void {
  if (v === null) { if (e.hasAttribute(k)) e.removeAttribute(k); } else if (e.getAttribute(k) !== v) e.setAttribute(k, v);
}

const N = '\u00a0';
/** Non-breaking spaces for Czech text. Only for displayed copies. */
export function cz(t: string): string {
  return t
    .replace(/(?<=^|[\s(„‚])([ksvzouaiKSVZOUAI]) (?=\S)/gu, '$1' + N)
    .replace(/(\d) (?=\d{3}(?!\d))/g, '$1' + N)
    .replace(/(\d) (?=(?:%|°C|ks|s|min|kovu|MW|h|m)(?![\p{L}\d]))/gu, '$1' + N);
}
const NF = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 0 });
const NF1 = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1 });
export const num = (v: number): string => NF.format(Math.floor(v + 1e-6));
export const num1 = (v: number): string => NF1.format(v);
/** 754 s -> "12:34". */
export const clock = (s: number): string => { s = Math.max(0, Math.floor(s)); const m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0'); };
/** Czech plural: 1 stroj, 2 stroje, 5 strojů. */
export const plural = (n: number, one: string, few: string, many: string): string => num(n) + N + (n === 1 ? one : n >= 2 && n <= 4 ? few : many);

/* ───────────── Icons: one filled set on a 24 px grid ───────────── */

const I = {
  menu: 'M3 5h18v3H3zM3 10.5h18v3H3zM3 16h18v3H3z',
  kov: 'M6.5 8h11l4 10h-19zM9 5h6l1 2H8z',
  proud: 'M13.5 2 4.5 13.5H11L9.5 22l10-12.5H13z',
  armada: 'M2 14h20v3.2L19.5 20h-15L2 17.2zM6 9h8v4H6zM14 10h8v2h-8z',
  cas: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1.2 4.5v5l3.8 2.7-1.4 2-4.8-3.5V6.500z',
  hvezda: 'M12 1.8 15 9l7.600.500-5.800 5 1.800 7.500L12 18l-6.600 4 1.800-7.500-5.800-5L9 9z',
  postup: 'M12 2v4.200A6 6 0 0 1 17.800 12H22v0h-4.200A6 6 0 0 1 12 17.800V22M12 2',
  presun: 'M13 4l8 8-8 8v-5H3V9h10z',
  drzet: 'M12 2l8.500 3v6.500c0 5-3.500 8.700-8.500 10.500-5-1.800-8.500-5.500-8.500-10.500V5z',
  stop: 'M8 3h8l5 5v8l-5 5H8l-5-5V8z',
  hlidka: 'M7 3v4h7a4 4 0 0 1 4 4h3a7 7 0 0 0-7-7H7zM7 3 2.500 7 7 11zM17 21v-4h-7a4 4 0 0 1-4-4H3a7 7 0 0 0 7 7h7zM17 21l4.500-4L17 13z',
  doprovod: 'M4 3l8 5 8-5v4l-8 5-8-5zM4 11l8 5 8-5v4l-8 5-8-5z',
  oprava: 'M20.500 6.500a5.500 5.500 0 0 1-7.300 5.200L6 19a2.500 2.500 0 0 1-3.500-3.500l7.200-7.200A5.500 5.500 0 0 1 16.500 2.200L13.500 5.300l.500 4 4 .5 3-3z',
  rozebrat: 'M3 19h18v2.500H3zM5 17 8 8l4 3 2-7 5 13zM10.500 14.500 9 12.500l-1.200 3z',
  stavba: 'M3 8.500 9.500 2l7 4.500-2 2 6.500 9-3 3-9-6.500-2 2z',
  ramecek: 'M3 3h5v2.500H5.500V8H3zM16 3h5v5h-2.500V5.500H16zM3 16h2.500v2.500H8V21H3zM18.500 16H21v5h-5v-2.500h2.500zM10 3h4v2.500h-4zM10 18.500h4V21h-4zM3 10h2.500v4H3zM18.500 10H21v4h-2.500z',
  stavitel: 'M4 14a8 8 0 0 1 5-7.400V12h1.500V6h3v6H15V6.600a8 8 0 0 1 5 7.400zM2.500 15.500h19V19h-19z',
  opakovat: 'M17 2l5 4.500L17 11V8H7v4H4V5h13zM7 22l-5-4.500L7 13v3h10v-4h3v7H7z',
  vlajka: 'M5 2h2.500v20H5zM9 3h11l-3.500 4.500L20 12H9z',
  nahoru: 'M12 2l8 8h-5v3H9v-3H4zM9 15h6v2.500H9zM9 19.500h6V22H9z',
  prodat: 'M4 13h16v8H4zM10.700 2h2.600v5.500H17L12 12 7 7.500h3.700z',
  zavrit: 'M5.500 3 12 9.500 18.500 3 21 5.500 14.500 12 21 18.500 18.500 21 12 14.500 5.500 21 3 18.500 9.500 12 3 5.500z',
  ano: 'M9.500 19.500 2.500 12.500 5.300 9.700l4.200 4.200L18.700 4.700l2.800 2.800z',
  pauza: 'M5 3h5v18H5zM14 3h5v18h-5z',
  hrat: 'M5 2.500 21 12 5 21.500z',
  rychle: 'M2.500 4 12 12l-9.500 8zM12 4l9.500 8L12 20z',
  nastaveni: 'M10 2h4l.600 3 2 .900 2.600-1.700 2.800 2.800-1.700 2.600.900 2 3 .600v4l-3 .600-.900 2 1.700 2.600-2.800 2.800-2.600-1.700-2 .900-.600 3h-4l-.600-3-2-.900-2.600 1.700L2 19.400l1.700-2.600-.900-2-3-.600v-4l3-.600.900-2L2 5l2.800-2.800 2.600 1.700 2-.900zM12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z',
  zvuk: 'M2 8.500h5L13 3v18l-6-5.500H2zM15.500 7.500a6 6 0 0 1 0 9v-2.800a3.500 3.500 0 0 0 0-3.400zM15.500 3.500a10 10 0 0 1 0 17v-2.700a7.500 7.500 0 0 0 0-11.600z',
  ticho: 'M2 8.500h5L13 3v18l-6-5.500H2zM15 9.200 16.700 7.500l2.300 2.300 2.300-2.300L23 9.200 20.700 11.500 23 13.800l-1.700 1.700-2.300-2.300-2.300 2.300L15 13.800l2.300-2.300z',
  zamek: 'M6 10V7.500a6 6 0 0 1 12 0V10h2v12H4V10zm3 0h6V7.500a3 3 0 0 0-6 0zM10.700 14v4.500h2.600V14z',
  zpet: 'M11 4 3 12l8 8v-5h10V9H11z',
  dva: 'M8 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM1.500 20v-3.500C1.500 13.900 4 12.500 8 12.500s6.500 1.400 6.500 4V20zM16.500 5a3.200 3.200 0 1 1 0 6.400 3.200 3.200 0 0 1 0-6.400zM16.500 20v-3.500c0-1.500-.500-2.700-1.500-3.600 4.500-.4 7.500 1 7.500 3.600V20z',
  kostka: 'M3 3h18v18H3zM7 6a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zM17 15a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zM12 10.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3z',
  pozor: 'M12 2 23 21H1zM10.700 9v6h2.600V9zM10.700 16.500V19h2.600v-2.500z',
  letadlo: 'M12 1.500l2 6.500 8.500 6v2.500L14 14l-.700 5 2.700 2v1.500h-8V21l2.700-2L10 14l-8.500 2.500V14L10 8z',
  lod: 'M2 14h20l-3.500 7h-13zM6 8h5v5H6zM12.500 3h2.500v10h-2.500z',
  vez: 'M5 21v-3h14v3zM7 16l1-7h8l1 7zM9.500 7.500v-2H22V8h-6v0z',
  dilna: 'M2 21V9l6 4V9l6 4V3h7v18z',
  raketa: 'M12 1c3 2.500 4.500 6 4.500 9.500V15l3.500 4v3l-5-2h-6l-5 2v-3l3.500-4v-4.500C7.500 7 9 3.500 12 1zM12 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  tank: 'M2.500 14h19v3L19 20H5l-2.500-3zM6 8.500h8.500v4.500H6zM14.500 9.500H23v2h-8.500z',
  oko: 'M12 5c5 0 8.500 3.500 10.500 7-2 3.500-5.500 7-10.500 7S3.500 15.500 1.500 12C3.500 8.500 7 5 12 5zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  vlna: 'M2 6l5 6-5 6h4l5-6-5-6zM12 6l5 6-5 6h4l5-6-5-6z',
  info: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM10.700 6v2.600h2.600V6zM10.700 10.500V18h2.600v-7.500z',
  ulozit: 'M3 3h14l4 4v14H3zM7 3v6h9V3zM7 13v6h10v-6z',
  plus: 'M10.500 3h3v7.500H21v3h-7.500V21h-3v-7.500H3v-3h7.500z',
  minus: 'M3 10.500h18v3H3z',
  cil: 'M10.700 1h2.600v3.100a8 8 0 0 1 6.600 6.600H23v2.600h-3.100a8 8 0 0 1-6.600 6.600V23h-2.600v-3.100a8 8 0 0 1-6.600-6.600H1v-2.600h3.100a8 8 0 0 1 6.600-6.600zM12 6.700a5.300 5.300 0 1 0 0 10.600 5.300 5.300 0 0 0 0-10.600zM12 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
  celek: 'M3 3h7v3H6v4H3zM14 3h7v7h-3V6h-4zM3 14h3v4h4v3H3zM18 14h3v7h-7v-3h4z',
  mapa: 'M2 5l6-2.500 8 3 6-2.500V19l-6 2.500-8-3L2 21zM8.500 5v11l7 2.700v-11z',
  vyber: 'M4 3 4 17.500 8.200 13.800 10.900 20 13.600 18.800 10.900 12.700 16.500 12.500zM15 3h6v2.400h-3.600V9H15z',
  vratit: 'M9 3v4h5a6.500 6.500 0 0 1 0 13H6v-2.800h8a3.700 3.700 0 0 0 0-7.400H9v4L2.500 8.500z',
  pulka: 'M3 4h8v16H3zM13.500 4H21v2.500h-5V9h-2.500zM18.500 9H21v6h-2.500zM13.500 15H16v2.500h5V20h-7.500z',
  sdilet: 'M12 1.5 17.2 6.700l-1.900 1.900-2-2V15h-2.600V6.600l-2 2-1.900-1.900zM4 10h4v2.600H6.600V20h10.800v-7.400H16V10h4v12.600H4z',
  plocha: 'M3 3h18v18H3zM5.600 5.600v12.800h12.800V5.600zM10.700 8h2.600v2.700H16v2.600h-2.700V16h-2.600v-2.700H8v-2.600h2.700z',
  tecky: 'M3 10h4v4H3zM10 10h4v4h-4zM17 10h4v4h-4z',
  strom: 'M7.800 2.500a3 3 0 0 1 1.300 5.700v1.500L12 12.400l2.900-2.700V8.200a3 3 0 1 1 2.600 0v2.600l-4.200 3.900v2.600a2.800 2.800 0 1 1-2.600 0v-2.600L6.500 10.800V8.200a3 3 0 0 1 1.300-5.700z',
  zdivo: 'M2 4h9v4.500H2zM13 4h9v4.500h-9zM2 10h4.500v4.500H2zM8.500 10h7v4.500h-7zM17.500 10H22v4.500h-4.500zM2 16h9v4.500H2zM13 16h9v4.500h-9z',
  postupuj: 'M2 5h3.500l5 7-5 7H2l5-7zM9 5h3.500l5 7-5 7H9l5-7zM16 5h2.200l4.800 7-4.800 7H16l4.800-7z',
  zar: 'M12.500 1.500c.500 4 4.500 5.500 5.500 10.500.900 5.500-2 10-6.500 10S4.200 18 5.300 13c.500-2.500 2.200-3.500 2.700-6 1.500.900 2.100 2 2.300 3.500 1.500-2.500 2.700-5 2.200-9z',
  lab: 'M8.500 2h7v2.400h-1.200v4.800l5.900 9.800a2 2 0 0 1-1.700 3H5.500a2 2 0 0 1-1.700-3l5.900-9.800V4.400H8.500zM8.300 15.500h7.400l-2.400-4h-2.600z',
  zasilka: 'M12 2c5.500 0 9.500 3.500 9.500 8l-6.300 5.500h-1.400L12 10.500l-1.800 5H8.800L2.500 10C2.500 5.500 6.500 2 12 2zM8.500 16.500h7V22h-7z',
  boure: 'M7 4.300A5.600 5.600 0 0 1 17.600 6a4.500 4.500 0 0 1 .4 9h-2.700l1.500-3h-4.500l-2 3H6.500A5.400 5.400 0 0 1 7 4.300zM12.400 13h3.100l-1.900 3.500h2.700L10.500 23l1.600-4.600H9.700z',
  brouk: 'M9.700 2.300 11 5h2l1.300-2.700 1.700.700-1.300 3.300A4.500 4.500 0 0 1 16.400 9H12.800v12.900a7 7 0 0 0 5.900-5.400L22 18.500l.800-1.700-3.800-2.500v-1.800h4v-1.900h-4.300L22.500 6.800l-1.500-1.200-3.300 3.200A7 7 0 0 0 16.500 7zM7.600 9a4.500 4.500 0 0 1 1.700-2.700L8 3l1.700-.700zM11.200 21.900V9H7.300L3 5.600 1.500 6.800l3.800 3.800H1v1.900h4v1.800l-3.800 2.500.800 1.700 3.300-2a7 7 0 0 0 5.900 5.400z',
  hejno: 'M5 4.500a2.200 1.500 0 1 1 0 3 2.200 1.500 0 0 1 0-3zM13 2.500a2.200 1.500 0 1 1 0 3 2.200 1.500 0 0 1 0-3zM19 7a2.200 1.500 0 1 1 0 3 2.200 1.500 0 0 1 0-3zM11 9a3 2 0 1 1 0 4 3 2 0 0 1 0-4zM3.500 11.500a2.200 1.500 0 1 1 0 3 2.200 1.500 0 0 1 0-3zM18 13.500a2.600 1.800 0 1 1 0 3.600 2.600 1.800 0 0 1 0-3.600zM8 16.500a2.600 1.800 0 1 1 0 3.600 2.600 1.800 0 0 1 0-3.600zM14.500 19.500a2 1.300 0 1 1 0 2.600 2 1.300 0 0 1 0-2.600z',
  kridla: 'M11 8.500C9 4.500 5.500 2.800 1.500 3c.300 5 2.800 8.700 7 9.700C5 13.500 3.500 16 3.800 19.500c3.500.500 6-1.200 7.200-4.500zM13 8.500c2-4 5.500-5.700 9.500-5.500-.300 5-2.800 8.700-7 9.700 3.500.8 5 3.300 4.700 6.800-3.500.500-6-1.200-7.200-4.500zM11.200 5h1.600v16h-1.600z',
  kapka: 'M12 1.500c3.500 5 6.500 8.500 6.500 13a6.500 6.500 0 0 1-13 0c0-4.500 3-8 6.500-13zM8 14.500a4 4 0 0 0 4 4v-2a2 2 0 0 1-2-2z',
  nora: 'M1.500 20.500 5 12l2.500-4L12 5.500 16.500 8l2.500 4 3.500 8.500h-5.300c.500-5-1.500-8.500-5.200-8.500s-5.700 3.500-5.200 8.500zM9 20.500c-.300-3.700.900-6 3-6s3.300 2.300 3 6z',
  kusadla: 'M10.500 21C4.500 19 2 14.500 2.500 9 3 5.500 5 3 8.500 2c-1.500 3-1.700 5-1 7l3-1-1.700 3.500L12 12l-2.700 2.500c.700 1.500 1.200 3.500 1.200 6.500zM13.500 21c6-2 8.500-6.500 8-12-.500-3.500-2.500-6-6-7 1.500 3 1.700 5 1 7l-3-1 1.700 3.500L12 12l2.700 2.500c-.700 1.500-1.200 3.500-1.200 6.500z',
  srdce: 'M12 21.500C5 16 2 12.500 2 8.200A5.200 5.200 0 0 1 12 6a5.200 5.200 0 0 1 10 2.200c0 4.300-3 7.800-10 13.300zM10.800 8.500v2.300H8.500v2.400h2.300v2.300h2.400v-2.300h2.300v-2.400h-2.300V8.500z',
  plastev: 'M7.200 2h4l2 3.500-2 3.500h-4l-2-3.500zM13.700 5.700h4l2 3.500-2 3.500h-4l-2-3.500zM7.200 9.500h4l2 3.500-2 3.500h-4l-2-3.500zM13.700 13.200h4l2 3.500-2 3.500h-4l-2-3.500z',
  vejce: 'M12 1.500c4 0 7.500 6 7.500 11.500a7.500 7.500 0 0 1-15 0C4.500 7.500 8 1.500 12 1.500zM9 7.500c-1.200 1.500-2 3.800-2 5.500h2c0-1.500.700-3.300 1.600-4.500z',
  krystal: 'M12 1.500 19.500 8.500v7L12 22.500 4.500 15.500v-7zM12 5.200 7.200 9.700v4.600L12 18.800z',
  stepy: 'M12 1.500 15.500 8.500 12 14.500 8.500 8.500zM4 9.500l5 5-.700 7L2 16.500zM20 9.500l-5 5 .700 7 6.300-5z',
  skok: 'M2.500 21.500C2.500 12.500 7 6 14 5.300V1.500l7.500 6-7.500 6V9.300c-5 .6-8.200 5-8.200 12.200zM15.500 18.500h6v3h-6z',
  hvezdy: 'M10 4.500 12.400 11.600 19.500 14l-7.100 2.400L10 23.500l-2.400-7.100L.500 14l7.100-2.400zM19 1l1.200 3.300L23.500 5.500l-3.300 1.200L19 10l-1.200-3.300L14.500 5.500l3.300-1.200z',
  kameny: 'M1.500 10 4.700 8.100 8 10V21.500H1.500zM8.800 4.300 12 2.400l3.200 1.900V21.500H8.800zM16 8.400l3.300-1.900 3.200 1.900V21.500H16z',
  paprsek: 'M7.500 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16.500 10.500h7v3h-7zM14.700 6.200 20.500 2.800l1.500 2.600-5.800 3.400zM16.200 15.200 22 18.600l-1.500 2.600-5.800-3.400z',
  zatmeni: 'M12 1.500a10.500 10.500 0 1 0 0 21 10.500 10.500 0 0 0 0-21zM12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM12 6.200a5.800 5.800 0 1 0 0 11.600 5.800 5.800 0 0 0 0-11.600z',
  prst: 'M9 2.500a2 2 0 0 1 4 0V10l5.500 1.300c1.300.300 2 1.200 1.800 2.500l-1 5.200-2 3H9.500L4 15.500c-.800-1 .500-2.700 2-2l3 1.500z',
} as const;
export type IconName = keyof typeof I;
/** Attack-move: a sight with an arrow, clearer than crossed swords at 20 px. */
const SPECIAL: Partial<Record<IconName, string>> = { postup: I.cil };

export function icon(name: IconName, cls = ''): SVGSVGElement {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('class', 'ic' + (cls ? ' ' + cls : ''));
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', SPECIAL[name] ?? I[name]);
  p.setAttribute('fill-rule', 'evenodd');
  s.append(p);
  return s;
}

/** A button that reacts on release, never double-fires and works with keyboard too. */
export function btn(cls: string, f: (e: MouseEvent) => void, ...kids: Kid[]): HTMLButtonElement {
  const b = h('button', cls, ...kids);
  b.addEventListener('click', e => { if (b.getAttribute('aria-disabled') === 'true' && !b.dataset.why) return; f(e); });
  return b;
}
