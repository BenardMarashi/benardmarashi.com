// /portfolio/<id> -> public/work/<id>-960.webp and -1600.webp, the pictures on the portfolio page.
// Usage, with the dev server running: node scripts/capture-concepts.mjs [id ...]
// Taken in reduced-motion mode, so every design is photographed in its finished state.
import { spawn } from 'node:child_process';
import { mkdtempSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { site } from '../src/data/site.js';

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = process.env.BASE || 'http://localhost:4321';
const BAR = 44; // the "Concept design" bar above each page stays out of the picture
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const names = process.argv.length > 2 ? process.argv.slice(2)
  : site.portfolio.items.map((c) => c.id);

const dir = mkdtempSync(join(tmpdir(), 'concepts-'));
const chrome = spawn(CHROME, ['--headless=new', '--use-angle=d3d11', '--enable-gpu', '--hide-scrollbars', '--remote-debugging-port=0', `--user-data-dir=${dir}`, 'about:blank'], { stdio: 'ignore' });
try {
  const portFile = join(dir, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !existsSync(portFile); i++) await wait(100);
  await wait(200);
  const port = readFileSync(portFile, 'utf8').split('\n')[0];
  const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const open = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); const p = open.get(m.id); if (p) { open.delete(m.id); m.error ? p[1](new Error(m.error.message)) : p[0](m.result); } };
  const send = (method, params = {}) => new Promise((r, j) => { open.set(++id, [r, j]); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;

  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900 + BAR, deviceScaleFactor: 2, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  for (const name of names) {
    await send('Page.navigate', { url: `${BASE}/portfolio/${name}` });
    await wait(700);
    await evaluate("new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', () => r()))).then(() => document.fonts.ready).then(() => 1)");
    await wait(6000); // the 3D model arrives after the page
    await evaluate("document.querySelector('astro-dev-toolbar')?.remove()");
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    const png = Buffer.from(data, 'base64');
    const out = (suffix) => `public/work/${name}-${suffix}.webp`;
    const hero = () => sharp(png).extract({ left: 0, top: BAR * 2, width: 2880, height: 1800 });
    const [a, b] = await Promise.all([
      hero().resize(960).webp({ quality: 82 }).toFile(out(960)),
      hero().resize(1600).webp({ quality: 82 }).toFile(out(1600)),
    ]);
    console.log(`${name}: ${[a, b].map((f) => `${(f.size / 1024) | 0}KB`).join(' / ')}`);
  }
  await send('Browser.close').catch(() => {});
} finally {
  chrome.kill();
}
