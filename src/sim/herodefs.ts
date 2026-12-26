// Commanders as machines: one for every race. What they can do besides fighting is in heroes.ts.
import type { Def, WeaponDef } from './defs.js';
import { Arm, Dmg, Nav, Proj, Tgt } from './defs.js';

type Add = (key: string, name: string, role: string, desc: string, o: Partial<Def>) => void;
type Arms = (o: Partial<WeaponDef> & Pick<WeaponDef, 'proj' | 'dmg' | 'type' | 'range' | 'reload'>) => WeaponDef;

export function herodefs(unit: Add, W: Arms): void {
  const h: Add = (k, n, r, d, o) => unit(k, n, r, d, { tier: 2, cost: 700, time: 30, pop: 0, vision: 11, sniff: 5, hero: true, hidden: true, ...o });

  h('hutmistr', 'Hutmistr', 'Velitel Huti', 'Chodí v pancíři vysokém jako dům, v břiše má pec a v rukou buchar. Kde stojí, tam se fronta nehne.', {
    race: 0, hp: 2350, arm: Arm.Heavy, speed: 2.35, turn: 3.2, r: 0.95, nav: Nav.Legs, tall: 2.6,
    weapons: [
      W({ proj: Proj.Bullet, dmg: 118, type: Dmg.Shell, range: 1.7, reload: 1.25, splash: 1.7, turn: 4, arc: 1.1, m: [0.5, 1.1, 0], len: 0.7, skin: 'buchar' }),
      W({ proj: Proj.Shell, dmg: 34, type: Dmg.HE, range: 7.4, reload: 0.9, speed: 17, splash: 1.0, tgt: Tgt.Both, turn: 0, arc: 1.2, m: [0.55, 1.35, 0], len: 0.2, skin: 'koule' }),
    ],
  });
  h('mravkolev', 'Mravkolev', 'Velitel Roje', 'Lovec s hřívou z trnů a kusadly dlouhými jako kosy. Mravence má nejradši. Přeleze útes a skáče přes celou bitvu.', {
    race: 1, hp: 2050, arm: Arm.Heavy, speed: 3.5, turn: 4.6, r: 0.9, nav: Nav.Legs, tall: 1.5, maw: 40,
    weapons: [
      W({ proj: Proj.Bullet, dmg: 72, type: Dmg.Bite, range: 1.3, reload: 0.62, splash: 1.1, turn: 7, arc: 1.3, m: [0.75, 0.6, 0], len: 0.4, skin: 'kus' }),
      W({ proj: Proj.Flak, dmg: 26, type: Dmg.HE, range: 8, reload: 0.6, splash: 1.2, tgt: Tgt.Air, turn: 6, m: [-0.2, 1.1, 0], len: 0.3, sep: 0.2, skin: 'bodec' }),
    ],
  });
  h('svetlonos', 'Světlonoš', 'Velitel Krystalů', 'Nejstarší ze všech krystalů. Nedotýká se země, svítí i přes štít a v boji je pokaždé jinde, než ho čekáš.', {
    race: 2, hp: 1000, shell: 1000, speed: 2.9, turn: 5, r: 0.8, nav: Nav.Hover, tall: 2.2,
    weapons: [W({ proj: Proj.Beam, dmg: 5.4, type: Dmg.Laser, range: 7.8, reload: 0.1, ramp: 1.1, tgt: Tgt.Both, turn: 6, m: [0.1, 1.35, 0], len: 0.5, skin: 'zar' })],
  });
  h('odraz', 'Odraz', 'Obraz Světlonoše', 'Jen světlo, ale pálí.', {
    race: 2, cost: 60, hero: false, sniff: 0, vision: 8, hp: 260, shell: 160, speed: 2.9, turn: 5, r: 0.7, nav: Nav.Hover, tall: 2.0,
    weapons: [W({ proj: Proj.Beam, dmg: 2.6, type: Dmg.Laser, range: 7.4, reload: 0.1, ramp: 0.8, tgt: Tgt.Both, turn: 6, m: [0.1, 1.35, 0], len: 0.5, skin: 'zar' })],
  });
  h('prevoznik', 'Převozník', 'Velitel Rzi', 'Převáží padlé z jednoho břehu na druhý, obvykle zpátky. Pluje přes vodu i strusku a za převoz si nechá zaplatit.', {
    race: 3, hp: 1900, arm: Arm.Heavy, speed: 2.6, turn: 3.6, r: 0.9, nav: Nav.Hover, tall: 2.4,
    weapons: [
      W({ proj: Proj.Missile, dmg: 62, type: Dmg.Missile, range: 7.2, reload: 1.05, speed: 11, splash: 0.9, tgt: Tgt.Both, turn: 5, m: [0.4, 1.5, 0], len: 0.3, rust: 2, skin: 'lebka' }),
      W({ proj: Proj.Bullet, dmg: 84, type: Dmg.Bite, range: 1.5, reload: 1.2, splash: 1.2, turn: 6, arc: 1.4, m: [0.4, 0.9, 0], len: 0.5, rust: 3, skin: 'srp' }),
    ],
  });
}
