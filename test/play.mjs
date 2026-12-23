// Plays the built game by itself, at high speed, in a hidden Chrome: node build.mjs && node test/play.mjs
// Both maps, random orders, save and load. Any error, or a game that stops moving, makes it fail.
// CHROME=/path/to/chrome if it is not found. SECONDS=600 for a longer game.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
const E = process.env, LONG = +E.SECONDS || 300, page = path.resolve(process.argv[2] || 'dist/index.html');
const chrome = [E.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(f => f && fs.existsSync(f));
if (!chrome) { console.error('Chrome not found: set CHROME.'); process.exit(1); }
const wait = ms => new Promise(ok => setTimeout(ok, ms));

// runs inside the page
async function play(map, long) {
  const errors = [], out = { map }, old = JOURNAL.erreur; JOURNAL.erreur = (e, w) => { errors.push(`${w}: ${e && e.stack || e}`); return old.call(JOURNAL, e, w); };
  let seed = 7 + map; const rnd = n => (seed = seed * 16807 % 2147483647) % n;
  JEU.carte(map); JEU.demarrer(1); pause = true; await new Promise(ok => setTimeout(ok, 300));
  const S0 = S, first = JEU.unites.length, start = JEU.unites.map(u => [u, u.x, u.y]); let left = 0, saved = false;
  const step = s => { try { JEU.pas(s); } catch (e) { errors.push('step: ' + (e.stack || e)); } };
  while (left < long && !errors.length && !S.fin) {
    try { fermeChoix(); } catch {}
    const mine = JEU.unites.filter(u => u.j === 0);
    for (let i = 0; i < 6 && mine.length; i++) { const u = mine[rnd(mine.length)]; try { JEU.lancer([u], 'aller', 4 + rnd(N - 8), 4 + rnd(N - 8), 'ligne', false); } catch (e) { errors.push('order: ' + (e.stack || e)); } }
    step(5); left += 5; await new Promise(ok => setTimeout(ok));
    if (!saved && left >= long / 2) { saved = true; const n = S.ents.length, r = JSON.stringify(S.r), g = PARTIE.etat(); step(5); PARTIE.remettre(g); pause = true; if (S.ents.length !== n || JSON.stringify(S.r) !== r) errors.push('save: the loaded game is different'); }
  }
  for (const e of S.ents) if (!Number.isFinite(e.x + e.y)) { errors.push(`position lost: ${e.type}`); break; }
  if (!start.some(([u, x, y]) => Math.hypot(u.x - x, u.y - y) > 1)) errors.push('no unit has moved');
  return { ...out, seconds: left, units: first + ' -> ' + JEU.unites.length, buildings: JEU.batiments.length, over: !!S.fin, errors: errors.slice(0, 5) };
}

const web = http.createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); q.url === '/' ? fs.createReadStream(page).pipe(r) : r.writeHead(404).end(); });
await new Promise(ok => web.listen(0, '127.0.0.1', ok));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ashes-play-'));
const c = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--enable-unsafe-swiftshader', '--window-size=1280,720', ...(process.platform === 'linux' ? ['--no-sandbox'] : []), 'about:blank'], { stdio: 'ignore' });
let bad = 1; const limit = setTimeout(() => { console.error('Too long: the game is stuck.'); end(); }, 8 * 60000);
function end() { clearTimeout(limit); c.once('exit', () => { try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch {} process.exit(bad); }); c.kill(); web.close(); setTimeout(() => process.exit(bad), 5000); }
async function open(port) {
  const t = await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(`http://127.0.0.1:${web.address().port}/`)}`, { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl), wants = new Map(), thrown = []; let id = 0; await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown') { const x = d.params.exceptionDetails; thrown.push(x.exception?.description || x.text); } if (wants.has(d.id)) { wants.get(d.id)(d); wants.delete(d.id); } };
  const send = (method, params = {}) => new Promise(ok => { wants.set(++id, ok); ws.send(JSON.stringify({ id, method, params })); });
  const run = async expression => { const d = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (d.error || d.result.exceptionDetails) throw new Error(d.error?.message || d.result.exceptionDetails.exception?.description || d.result.exceptionDetails.text); return d.result.result.value; };
  await send('Runtime.enable'); return { run, thrown };
}
async function game(port, map) {
  const { run, thrown } = await open(port); let i = 0;
  while (!await run(`document.body.innerText.includes('Four ages')`)) { if (++i > 180 || thrown.length) throw new Error('The home page does not open. ' + (thrown[0] || await run('document.body.innerText.slice(0,300)'))); await wait(500); }
  console.log(`map ${map}: home page open after ${Math.round(performance.now() / 1000)} s`);
  await wait(1500); const r = await run(`(${play})(${map},${LONG})`); r.errors.push(...thrown.slice(0, 5)); return r;
}
try {
  let port; for (let i = 0; i < 100 && !port; i++) { await wait(200); try { port = fs.readFileSync(path.join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {} }
  if (!port) throw new Error('Chrome does not start.');
  const all = await Promise.all([0, 1].map(m => game(port, m)));
  for (const r of all) { console.log(`map ${r.map}: ${r.seconds} s played in ${Math.round(performance.now() / 1000)} s, units ${r.units}, ${r.buildings} buildings${r.over ? ', game over' : ''}`); r.errors.forEach(e => console.error('  ERROR ' + e)); }
  bad = all.some(r => r.errors.length) ? 1 : 0; if (!bad) console.log('play: all good');
} catch (e) { console.error(e.message); }
end();
