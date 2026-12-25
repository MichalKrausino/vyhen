import fs from 'node:fs';
export default async ({ open }) => { const p = await open('mac'); const d = await p.evaluate(async () => (await import('./js/ui/appicon.js')).drawAppIcon()); fs.writeFileSync('shots/ikona.png', Buffer.from(d.split(',')[1], 'base64')); console.log(d.length); };
