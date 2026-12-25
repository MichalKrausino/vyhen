// The built page in WebKit, the engine of Safari and of every browser on iPhone. Usage: node test/wk.mjs [width height]
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import { serve, root } from './shot.mjs';
const W = +(process.argv[2] ?? 1100), H = +(process.argv[3] ?? 640), wait = ms => new Promise(r => setTimeout(r, ms));
const env = { ...process.env, DISPLAY: ':77', LIBGL_ALWAYS_SOFTWARE: '1', GALLIUM_DRIVER: 'llvmpipe', WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1', NO_AT_BRIDGE: '1', no_proxy: '*', NO_PROXY: '*', http_proxy: '', https_proxy: '', HTTP_PROXY: '', HTTPS_PROXY: '' };
const X = spawn('Xvfb', [':77', '-screen', '0', `${W}x${H + 90}x24`, '+extension', 'GLX'], { stdio: 'ignore' }); await wait(1200);
const D = spawn('WebKitWebDriver', ['--port=4477'], { env, stdio: ['ignore', 'pipe', 'pipe'] }); D.stderr.on('data', d => { const s = String(d); if (!/dbus|Gtk|GLib|accessib/i.test(s)) process.stderr.write('[wk] ' + s.slice(0, 300)); }); await wait(800);
const port = 9950, sv = await serve(port), U = 'http://127.0.0.1:4477';
const call = async (m, p, b) => { const r = await fetch(U + p, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }), j = await r.json(); if (j.value?.error) throw new Error(j.value.error + ': ' + j.value.message?.slice(0, 500)); return j.value; };
try {
  const s = await call('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'MiniBrowser', 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation', `--geometry=${W}x${H}`] } } } }), id = s.sessionId, S = '/session/' + id;
  await call('POST', S + '/timeouts', { script: 280000, pageLoad: 120000 });
  const js = (f, ...a) => call('POST', S + '/execute/async', { script: `const d=arguments[arguments.length-1];(${f})(...arguments).then(v=>d(JSON.stringify(v??null)),e=>d(JSON.stringify({chyba:String(e),kde:e.stack})));`, args: a }).then(v => JSON.parse(v));
  const shot = async n => { fs.writeFileSync(`${root}/shots/${n}.png`, Buffer.from(await call('GET', S + '/screenshot'), 'base64')); };
  await call('POST', S + '/url', { url: `http://localhost:${port}/dist/index.html` });
  for (let i = 0; i < 80; i++) { const v = await js(async () => [!!window.vyhen, document.getElementById('boot')?.textContent ?? '']); if (v[0] || (v[1] && !/Roztápím/.test(v[1]))) { console.log('start:', v, i / 2 + ' s'); break; } await wait(500); }
  await (await import(process.env.STEPS ?? './wk_steps.mjs')).default({ js, shot, wait, call, S });
} catch (e) { console.log('CHYBA', e.message); } finally { D.kill(); X.kill(); sv.close(); setTimeout(() => process.exit(0), 300); }
