export default async ({ open, snap }) => {
  for (const d of ['mac', 'land', 'port']) { const p = await open(d); await p.evaluate(() => step(60)); await snap(p, 'm-' + d); await p.close(); }
};
