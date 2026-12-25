export default async ({ open, snap }) => { const p = await open('mac'); await p.evaluate(() => step(70)); await snap(p, 'm-mac'); };
