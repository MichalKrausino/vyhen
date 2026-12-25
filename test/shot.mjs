// Usage: node test/shot.mjs script.mjs  — script exports default async (page, shot) => {}
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire('/opt/npm-tools/node_modules/');
const { chromium } = require('playwright');
export const root = path.resolve(import.meta.dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
export const serve = (port, dir = root) => new Promise(ok => { const s = http.createServer((q, a) => { const f = path.join(dir, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { if (e) { a.writeHead(404); a.end(); } else { a.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); a.end(d); } }); }).listen(port, () => ok(s)); });
export const launch = () => chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
if (process.argv[1].endsWith('shot.mjs') && process.argv[2]) {
  const port = 8100 + Math.floor(Math.random() * 800), s = await serve(port), b = await launch();
  const page = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[' + m.type() + ']', m.text().slice(0, 1500)); }); page.on('pageerror', e => console.log('[pageerror]', e.message.slice(0, 1500), e.stack?.split('\n').slice(1, 4).join(' | ')));
  await page.goto(`http://localhost:${port}/test/view.html`); await page.waitForFunction(() => window.ready, null, { timeout: 30000 }).catch(() => console.log('not ready'));
  fs.mkdirSync(path.join(root, 'shots'), { recursive: true });
  const shot = async n => { const d = await page.evaluate(() => { draw(0.016); return document.getElementById('c').toDataURL('image/jpeg', .9); }); fs.writeFileSync(path.join(root, 'shots', n + '.jpg'), Buffer.from(d.split(',')[1], 'base64')); };
  await (await import(path.resolve(process.argv[2]))).default(page, shot); await b.close(); s.close();
}
