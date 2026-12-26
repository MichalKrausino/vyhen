// Strategic icons, drawn once into an 8x8 atlas. Red channel = fill, alpha = shape with outline.
import { Def, Nav } from '../sim/defs.js';

type G = CanvasRenderingContext2D;
const poly = (g: G, p: number[]): void => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); };
const circ = (g: G, x: number, y: number, r: number): void => { g.beginPath(); g.arc(x, y, r, 0, 7); g.closePath(); };
const rect = (g: G, x: number, y: number, w: number, h: number): void => { g.beginPath(); g.rect(x, y, w, h); };

/** Outer shape and an optional inner mark (drawn dark). Coordinates in a 64 box. */
const SH: [(g: G) => void, ((g: G) => void)?][] = [
  /* 0 tank        */ [g => poly(g, [32, 12, 52, 32, 32, 52, 12, 32]), g => rect(g, 29, 24, 6, 16)],
  /* 1 heavy tank  */ [g => poly(g, [32, 6, 58, 32, 32, 58, 6, 32]), g => { g.beginPath(); g.rect(23, 22, 6, 20); g.rect(35, 22, 6, 20); }],
  /* 2 scout       */ [g => poly(g, [32, 14, 50, 46, 32, 37, 14, 46])],
  /* 3 anti-air    */ [g => poly(g, [32, 10, 54, 50, 10, 50]), g => poly(g, [32, 24, 41, 40, 23, 40])],
  /* 4 artillery   */ [g => circ(g, 32, 32, 21), g => { g.beginPath(); g.arc(32, 32, 7, 0, 7); }],
  /* 5 builder     */ [g => poly(g, [20, 12, 44, 12, 54, 32, 44, 52, 20, 52, 10, 32]), g => { g.beginPath(); g.rect(28, 20, 8, 24); g.rect(20, 20, 24, 8); }],
  /* 6 support     */ [g => { g.beginPath(); g.moveTo(24, 10); for (const [x, y] of [[40, 10], [40, 24], [54, 24], [54, 40], [40, 40], [40, 54], [24, 54], [24, 40], [10, 40], [10, 24], [24, 24]]) g.lineTo(x, y); g.closePath(); }],
  /* 7 flame       */ [g => poly(g, [32, 8, 46, 28, 50, 42, 40, 54, 24, 54, 14, 42, 22, 26, 28, 30]), g => circ(g, 32, 43, 6)],
  /* 8 hover       */ [g => { g.beginPath(); g.ellipse(32, 32, 24, 15, 0, 0, 7); g.closePath(); }, g => rect(g, 22, 29, 20, 6)],
  /* 9 mech        */ [g => poly(g, [32, 8, 56, 26, 47, 54, 17, 54, 8, 26]), g => { g.beginPath(); g.rect(22, 26, 7, 16); g.rect(35, 26, 7, 16); }],
  /* 10 copter     */ [g => poly(g, [14, 8, 32, 24, 50, 8, 56, 14, 40, 32, 56, 50, 50, 56, 32, 40, 14, 56, 8, 50, 24, 32, 8, 14])],
  /* 11 fighter    */ [g => poly(g, [32, 6, 38, 26, 58, 42, 58, 48, 38, 42, 36, 52, 44, 58, 20, 58, 28, 52, 26, 42, 6, 48, 6, 42, 26, 26])],
  /* 12 bomber     */ [g => poly(g, [32, 8, 40, 24, 60, 38, 60, 48, 40, 44, 36, 56, 28, 56, 24, 44, 4, 48, 4, 38, 24, 24]), g => circ(g, 32, 36, 6)],
  /* 13 boat       */ [g => poly(g, [32, 8, 44, 26, 44, 54, 20, 54, 20, 26])],
  /* 14 warship    */ [g => poly(g, [32, 4, 48, 24, 48, 60, 16, 60, 16, 24]), g => { g.beginPath(); g.arc(32, 28, 6, 0, 7); g.arc(32, 46, 6, 0, 7); }],
  /* 15 giant      */ [g => poly(g, [32, 2, 58, 17, 58, 47, 32, 62, 6, 47, 6, 17]), g => poly(g, [32, 14, 37, 27, 50, 28, 40, 37, 43, 50, 32, 43, 21, 50, 24, 37, 14, 28, 27, 27])],
  /* 16 HQ         */ [g => rect(g, 8, 8, 48, 48), g => poly(g, [20, 16, 26, 16, 26, 19, 46, 26, 26, 34, 26, 48, 20, 48])],
  /* 17 mine       */ [g => rect(g, 12, 12, 40, 40), g => poly(g, [32, 20, 44, 32, 32, 44, 20, 32])],
  /* 18 power      */ [g => rect(g, 12, 12, 40, 40), g => poly(g, [36, 16, 22, 34, 31, 34, 28, 48, 42, 29, 33, 29])],
  /* 19 factory    */ [g => rect(g, 8, 8, 48, 48), g => poly(g, [16, 46, 16, 26, 27, 32, 27, 26, 38, 32, 38, 18, 48, 18, 48, 46])],
  /* 20 airfield   */ [g => rect(g, 8, 8, 48, 48), g => poly(g, [32, 14, 36, 28, 50, 38, 50, 42, 36, 38, 34, 48, 30, 48, 28, 38, 14, 42, 14, 38, 28, 28])],
  /* 21 dock       */ [g => rect(g, 8, 8, 48, 48), g => poly(g, [14, 36, 50, 36, 44, 48, 20, 48, 14, 36, 30, 36, 30, 16, 42, 30, 30, 30])],
  /* 22 lab        */ [g => rect(g, 10, 10, 44, 44), g => poly(g, [27, 16, 37, 16, 37, 28, 46, 46, 18, 46, 27, 28])],
  /* 23 light gun  */ [g => circ(g, 32, 32, 14), g => circ(g, 32, 32, 5)],
  /* 24 cannon     */ [g => { circ(g, 32, 36, 18); g.rect(27, 6, 10, 22); }, g => circ(g, 32, 36, 7)],
  /* 25 flak       */ [g => { circ(g, 32, 36, 18); g.moveTo(16, 8); g.lineTo(24, 6); g.lineTo(32, 26); g.lineTo(40, 6); g.lineTo(48, 8); g.lineTo(38, 32); g.lineTo(26, 32); g.closePath(); }, g => circ(g, 32, 38, 6)],
  /* 26 shield     */ [g => poly(g, [32, 6, 54, 14, 52, 36, 32, 58, 12, 36, 10, 14]), g => poly(g, [32, 18, 43, 22, 41, 34, 32, 44, 23, 34, 21, 22])],
  /* 27 repair     */ [g => rect(g, 12, 12, 40, 40), g => { g.beginPath(); g.rect(28, 19, 8, 26); g.rect(19, 28, 26, 8); }],
  /* 28 radar      */ [g => circ(g, 32, 32, 20), g => { g.beginPath(); g.moveTo(32, 32); g.arc(32, 32, 14, -1.9, -0.3); g.closePath(); }],
  /* 29 wall       */ [g => rect(g, 20, 20, 24, 24)],
  /* 30 super      */ [g => rect(g, 6, 6, 52, 52), g => { g.beginPath(); for (const a of [-0.5, 1.6, 3.7]) { g.moveTo(32, 32); g.arc(32, 32, 19, a, a + 1.05); } g.closePath(); }],
  /* 31 giant hall */ [g => rect(g, 6, 6, 52, 52), g => poly(g, [32, 12, 49, 22, 49, 42, 32, 52, 15, 42, 15, 22])],
  /* 32 tesla      */ [g => circ(g, 32, 32, 20), g => poly(g, [36, 16, 22, 34, 31, 34, 28, 48, 42, 29, 33, 29])],
  /* 33 battery    */ [g => circ(g, 32, 32, 24), g => { g.beginPath(); g.arc(32, 32, 13, 0, 7); g.arc(32, 32, 6, 0, 7, true); }],
  /* 34 missile    */ [g => poly(g, [32, 4, 40, 18, 40, 44, 50, 58, 14, 58, 24, 44, 24, 18])],
  /* 35 rank 1     */ [g => poly(g, [32, 22, 52, 36, 52, 44, 32, 31, 12, 44, 12, 36])],
  /* 36 rank 2     */ [g => { poly(g, [32, 12, 52, 26, 52, 34, 32, 21, 12, 34, 12, 26]); g.moveTo(32, 30); for (const [x, y] of [[52, 44], [52, 52], [32, 39], [12, 52], [12, 44]]) g.lineTo(x, y); g.closePath(); }],
  /* 37 rank 3     */ [g => poly(g, [32, 4, 40, 23, 60, 24, 44, 37, 50, 57, 32, 45, 14, 57, 20, 37, 4, 24, 24, 23])],
  /* 38 vent       */ [g => { g.beginPath(); for (const x of [14, 28, 42]) { g.rect(x, 14, 8, 36); } }],
  /* 39 node       */ [g => poly(g, [32, 10, 51, 21, 51, 43, 32, 54, 13, 43, 13, 21]), g => circ(g, 32, 32, 7)],
  /* 40 commander  */ [g => poly(g, [4, 16, 19, 30, 32, 6, 45, 30, 60, 16, 54, 54, 10, 54]), g => rect(g, 17, 41, 30, 5)],
];

export function drawIcons(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.lineJoin = 'round';
  SH.forEach(([a, b], i) => {
    g.save();
    g.translate((i % 8) * 64, Math.floor(i / 8) * 64);
    g.beginPath();
    g.rect(0, 0, 64, 64);
    g.clip();
    g.translate(6, 6);
    g.scale(52 / 64, 52 / 64);
    g.lineWidth = 11;
    g.strokeStyle = '#000';
    g.fillStyle = '#000';
    a(g);
    g.stroke();
    g.fillStyle = '#fff';
    a(g);
    g.fill();
    if (b) { g.fillStyle = '#000'; b(g); g.fill(); }
    g.restore();
  });
  return c;
}

const KEYI: Record<string, number> = {
  hutmistr: 40, mravkolev: 40, svetlonos: 40, prevoznik: 40, odraz: 9,
  mravenec: 5, bagr: 5, svarec: 6, stitonos: 26, cvrcek: 2, kladivo: 0, dikobraz: 3, hmozdir: 4, rejnok: 8, kovadlina: 1, salamandr: 7, perlik: 4, prubojnik: 1,
  blecha: 2, petarda: 34, rosomak: 0, kobra: 1, namraza: 7, jezek: 6, kudlanka: 9, ul: 4, buldok: 1, lisaj: 12, cmelak: 10, uhor: 14, mina: 34, moucha: 11,
  ostnac: 3, golem: 9, pavouk: 9, hrom: 4, vazka: 10, sokol: 11, krkavec: 12, srsen: 10, sup: 12, stika: 13, jeseter: 14, sumec: 14,
  velitelstvi: 16, dul: 17, dul2: 17, dul3: 17, parni: 18, geo: 18, fuze: 18, tavirna: 17, dilna: 19, strojirna: 19, zbrojovka: 19, letiste: 20, letecka: 20,
  lodenice: 21, pristav: 21, kancelar: 22, kolosarna: 31, kulomet: 23, rotak: 23, plamen: 23, delo: 24, dvojdelo: 24, prurazna: 24, flak: 25, raketova: 25,
  delnice: 5, saranc: 2, skvor: 0, knezice: 3, larva: 2, rohac: 1, vosa: 10, komar: 11, prskavec: 4, krtonozka: 9, stir: 1, klistek: 34, stonozka: 0, sklipkan: 9, hrobarik: 6, svetluska: 10, ovad: 11,
  nosorozik: 1, skarab: 4, mura: 12, trubec: 12, muska: 11, hnizdo: 16, sosak: 17, sosak2: 17, sosak3: 17, voskovka: 39, lihen: 19, lihen2: 19, lihen3: 19, kridelna: 20, kridelna2: 20, komnata: 22, kolebka: 31,
  zihadlo: 23, zihadlo2: 23, plivnik: 24, plivnik2: 24, bodlak: 25, bodlak2: 25, trni: 29, sirna: 33, pavucinec: 32, rojnice: 30,
  jiskra: 2, ametyst: 0, beryl: 3, topaz: 1, druza: 1, stripek: 2, opal: 9, kometa: 11, granat: 4, onyx: 9, malachit: 6, safir: 7, rubin: 1, aurora: 10, bolid: 12, diamant: 1, obsidian: 4, souhvezdi: 12, hvezdicka: 11, kvazar: 12,
  zridlo: 16, geoda: 17, obelisk: 39, krystalizator: 19, krystalizator2: 19, zenit: 20, zenit2: 20, rezonator: 22, kruh: 31, strep: 23, strep2: 23, hranol: 24, hranol2: 24, zablesk: 25, zablesk2: 25, cedic: 29, achat: 26, cocka: 33, zatmeni: 30,
  hyena: 5, krysa: 2, plechac: 0, hrebik: 3, pohrebak: 6, tahac: 5, srot: 39, kostlivec: 9, rezavec: 7, retezak: 2, bludicka: 10, slatanina: 1, harpuna: 34, dymak: 4, strasak: 6, pila: 1, lucerna: 10, dusicka: 11, vrakoplan: 12, umiracek: 6, drtikol: 1, mrakota: 12, vlecnak: 1,
  vrakoviste: 16, drtic: 17, drtic2: 17, garaz: 19, garaz2: 19, krypta: 20, krypta2: 20, pitevna: 22, kostnice: 31, hrebikomet: 23, hrebikomet2: 23, hlaven: 24, hlaven2: 24, strepomet: 25, strepomet2: 25, barikada: 29, zaplatovna: 27, zvonice: 32, katapult: 33, soudnyden: 30,
  zed: 29, ocelzed: 29, brana: 29, opravna: 27, radar: 28, bleskojem: 32, balvan: 33, kopule: 26, destnik: 30, morana: 30, slunovrat: 30, krtek: 30,
};
export const iconOf = (d: Def): number => (d.giant ? 15 : KEYI[d.key] ?? (d.nav === Nav.Air ? 10 : 0));
