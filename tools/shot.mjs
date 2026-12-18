// Headless Chrome via the DevTools protocol: load a page, report console errors, screenshot it.
// usage: node tools/shot.mjs <url> <out.png> [--w 1440] [--h 900] [--wait 800] [--eval "js"] [--full]
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const url = args[0], out = args[1];
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const W = +opt('w', 1440), Hh = +opt('h', 900), wait = +opt('wait', 800), evalJs = opt('eval', null), full = args.includes('--full');
const evalAfter = opt('after', null);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = 9300 + Math.floor(Math.random() * 600);
const profile = mkdtempSync(join(tmpdir(), 'baeum-chrome-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run',
  '--no-default-browser-check', '--hide-scrollbars', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
  '--autoplay-policy=no-user-gesture-required', `--window-size=${W},${Hh}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0; const pending = new Map(); const logs = [];
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
try {
  let target;
  for (let k = 0; k < 50; k++) { try { const r = await fetch(`http://127.0.0.1:${port}/json/list`); const l = await r.json(); target = l.find((t) => t.type === 'page'); if (target) break; } catch {} await sleep(150); }
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); return; }
    if (m.method === 'Runtime.consoleAPICalled') logs.push(`[console.${m.params.type}] ` + m.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
    if (m.method === 'Runtime.exceptionThrown') logs.push('[exception] ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') logs.push('[log.error] ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
  });
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: Hh, deviceScaleFactor: 1, mobile: W < 600 });
  if (evalJs) await send('Page.addScriptToEvaluateOnNewDocument', { source: evalJs });
  await send('Page.navigate', { url });
  await sleep(wait);
  if (evalAfter) { const r = await send('Runtime.evaluate', { expression: evalAfter, awaitPromise: true, returnByValue: true }); if (r.result?.value !== undefined) logs.push('[eval] ' + JSON.stringify(r.result.value)); if (r.exceptionDetails) logs.push('[eval-error] ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); await sleep(+opt('wait2', 400)); }
  let clip;
  if (full) { const m = await send('Page.getLayoutMetrics'); clip = { x: 0, y: 0, width: W, height: Math.min(8000, Math.ceil(m.cssContentSize.height)), scale: 1 }; }
  const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: full, ...(clip ? { clip } : {}) });
  writeFileSync(out, Buffer.from(shot.data, 'base64'));
  console.log(logs.length ? logs.join('\n') : '(no console output)');
} catch (e) { console.error('shot failed:', e.message); process.exitCode = 1; }
finally { try { ws?.close(); } catch {} chrome.kill(); await sleep(200); rmSync(profile, { recursive: true, force: true }); }
