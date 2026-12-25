// All menu screens on all devices.
export default async ({ open, snap }) => {
  for (const d of (process.env.DEV ?? 'mac,land,port').split(',')) {
    const p = await open(d);
    for (const n of (process.env.ONLY ?? 'bitva,preziti,arzenal,nastaveni,napoveda').split(',')) { await p.evaluate(n => { vyhen.screens.open(n); step(30); }, n); await p.waitForTimeout(500); await snap(p, 's-' + d + '-' + n); }
    await p.close();
  }
};
