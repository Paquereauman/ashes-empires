// Receives reports from the game, stores them in a PRIVATE inbox repository, and publishes
// the ones an admin has labelled "approve". No dependencies. The token stays on the server.
// Settings (environment): INBOX, PUBLIC (owner/name), ADMINS (GitHub names, comma separated), TOKEN_FILE, PORT, GITHUB_API
import http from 'node:http';
import fs from 'node:fs';
import { randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';

export const CATS = { bugs: 'Bug fixes', gameplay: 'Gameplay and balance', units: 'Units and buildings', controls: 'Controls and orders', movement: 'Movement (pathing)', ai: 'Opponent (AI)', maps: 'Maps', graphics: 'Graphics (assets)', animations: 'Animations and effects', sounds: 'Music and sound design', ui: 'Interface (UI)', multiplayer: 'Multiplayer', translations: 'Translations' };
const EXT = /^[\w][\w .()-]{0,78}\.(js|css|json|webp|png|jpe?g|ogg|mp3|wav|bin|txt|md)$/i;
// the only places a suggestion may touch: never the build, the automations or the relay
const DIRS = ['ai', 'animations', 'controls', 'engine', 'gameplay', 'graphics', 'maps', 'movement', 'multiplayer', 'sounds', 'translations', 'ui', 'units'];
const MAX_FILES = 8, MAX_BYTES = 5e6, MAX_SHOT = 3e6, MAX_BODY = 12e6;
const AUTHOR = { name: 'Ashes Empires player', email: 'noreply@ashes-empires.invalid' };

class Refused extends Error { constructor(m, status = 400) { super(m); this.status = status; } }
// player text shown on GitHub: no HTML, no pings, no links to other issues, no hidden markers
export const safe = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/([@#])/g, '$1\u200b').replace(/([\\`*_[\]!|~])/g, '\\$1').replace(/:\/\//g, ':\u200b//').replace(/\bwww\./gi, 'www\u200b.');
const quote = t => safe(t).split('\n').map(l => '> ' + l).join('\n');
const text = (v, max) => { if (v === undefined || v === null) return ''; if (typeof v !== 'string') throw new Refused('Invalid report.'); return v.replace(/\r/g, '').replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, max); };
function bytes(v) { if (typeof v !== 'string' || !/^[A-Za-z0-9+/]*={0,2}$/.test(v) || v.length % 4) throw new Refused('A file is damaged.'); return Buffer.from(v, 'base64'); }

export function check(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Refused('Invalid report.');
  if (!Object.hasOwn(CATS, d.cat)) throw new Refused('Choose a part of the game.');
  const r = { cat: d.cat, what: text(d.what, 3000), fix: text(d.fix, 3000), how: text(d.how, 2000), nick: text(d.nick, 20).replace(/\n/g, ' '), source: text(d.source, 300).replace(/\n/g, ' '), version: text(d.version, 80).replace(/\n/g, ' '), log: text(d.log, 60000), files: [], shot: null };
  if (r.what.length < 10) throw new Refused('Describe the problem in a few words first.');
  if (d.shot) { r.shot = bytes(d.shot); if (r.shot.length > MAX_SHOT || r.shot[0] !== 0xff || r.shot[1] !== 0xd8) throw new Refused('The picture is not valid.'); }
  if (d.files !== undefined && !Array.isArray(d.files)) throw new Refused('Invalid report.');
  if ((d.files || []).length > MAX_FILES) throw new Refused('Too many files.');
  let total = 0; const seen = new Set();
  for (const f of d.files || []) {
    const name = text(f && f.name, 90);
    if (!EXT.test(name) || name.includes('..') || seen.has(name.toLowerCase())) throw new Refused(`File not accepted: ${name}`);
    seen.add(name.toLowerCase()); const data = bytes(f.data); total += data.length;
    if (total > MAX_BYTES) throw new Refused('The files are too large (5 MB at most).');
    r.files.push({ name, data });
  }
  if (r.files.length && !r.source) throw new Refused('Give the author and licence of the files.');
  return r;
}

export function relay({ inbox, pub, admins, token, api = 'https://api.github.com', now = Date.now }) {
  const adm = new Set(admins.map(a => a.toLowerCase()));
  async function gh(method, path, body, tries = 2) {
    const r = await fetch(api + path, { method, headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'user-agent': 'ashes-empires-relay', 'x-github-api-version': '2022-11-28' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(40000) });
    if (r.status >= 500 && method === 'GET' && tries) return gh(method, path, body, tries - 1);
    if (!r.ok) { const e = new Error(`GitHub ${r.status} on ${method} ${path.split('?')[0]}`); e.status = r.status; throw e; }
    return r.status === 204 ? null : r.json();
  }
  // adds files to a branch in one commit; base null = first commit of a separate branch
  async function commit(repo, base, files, message) {
    const tree = [];
    for (const f of files) tree.push({ path: f.path, mode: '100644', type: 'blob', sha: (await gh('POST', `/repos/${repo}/git/blobs`, { content: f.data.toString('base64'), encoding: 'base64' })).sha });
    const parent = base && await gh('GET', `/repos/${repo}/git/commits/${base}`);
    const t = await gh('POST', `/repos/${repo}/git/trees`, { tree, ...(parent && { base_tree: parent.tree.sha }) });
    return (await gh('POST', `/repos/${repo}/git/commits`, { message, tree: t.sha, parents: base ? [base] : [], author: AUTHOR, committer: AUTHOR })).sha;
  }
  const head = async (repo, b) => { try { return (await gh('GET', `/repos/${repo}/git/ref/heads/${b}`)).object.sha; } catch (e) { if (e.status === 404) return null; throw e; } };
  async function push(repo, branch, files, message) {
    for (let i = 0; ; i++) {
      const h = await head(repo, branch), sha = await commit(repo, h, files, message);
      try { return h ? await gh('PATCH', `/repos/${repo}/git/refs/heads/${branch}`, { sha }) : await gh('POST', `/repos/${repo}/git/refs`, { ref: `refs/heads/${branch}`, sha }); }
      catch (e) { if (e.status !== 422 || i > 2) throw e; } // someone else wrote first
    }
  }
  // one write at a time
  let line = Promise.resolve();
  const inTurn = f => { const p = line.then(f); line = p.catch(() => {}); return p; };

  const receive = r => inTurn(async () => {
    const id = new Date(now()).toISOString().slice(0, 10) + '-' + randomBytes(4).toString('hex'), dir = `reports/${id}`;
    const { files, shot, ...info } = r, put = files.map(f => ({ path: `${dir}/files/${f.name}`, data: f.data }));
    put.push({ path: `${dir}/report.json`, data: Buffer.from(JSON.stringify({ ...info, id, shot: !!shot, files: files.map(f => f.name) }, null, 1)) });
    if (shot) put.push({ path: `${dir}/screenshot.jpg`, data: shot });
    await push(inbox, 'main', put, `Report ${id}`);
    const url = `https://github.com/${inbox}/blob/main/${dir}`;
    const body = [`<!-- report:${id} -->`, `**${CATS[r.cat]}** · by ${safe(r.nick) || 'a player'} · ${safe(r.version)}`, shot && `![Screenshot](${url}/screenshot.jpg?raw=true)`, `### What is wrong\n${quote(r.what)}`, r.fix && `### How to fix it\n${quote(r.fix)}`, r.how && `### How to see it\n${quote(r.how)}`,
      files.length && `### Files\n${files.map(f => `- [${safe(f.name)}](${url}/files/${encodeURIComponent(f.name)})`).join('\n')}\n\nAuthor and licence: ${safe(r.source)}`, r.log && `[Game log and full report](${url}/report.json)`, `---\nAdd the label **approve** to make it public (${files.length ? 'a suggestion with a trial link and a 5-day vote' : 'a bug report'}). To refuse it, close this issue.`].filter(Boolean).join('\n\n');
    const issue = { title: `${files.length ? 'Change' : 'Report'}: ${title(r.what)}`, body, labels: [`cat:${r.cat}`, files.length ? 'with-files' : 'report'] };
    // a failed answer does not mean a failed write: look before trying again
    for (let i = 0; ; i++) {
      try { if (!i || !await already('all', `<!-- report:${id} -->`, false, inbox)) await gh('POST', `/repos/${inbox}/issues`, issue); break; }
      catch (e) { if (i > 1) throw e; await new Promise(ok => setTimeout(ok, 1500)); }
    }
    return id;
  });
  // titles are plain text on GitHub: only pings and issue links have to be cut
  const title = t => t.split('\n')[0].replace(/([@#])/g, '$1\u200b').slice(0, 80);

  // the label must have been added by an admin
  async function approved(n) {
    const ev = []; for (let p = 1; p < 11; p++) { const l = await gh('GET', `/repos/${inbox}/issues/${n}/events?per_page=100&page=${p}`); ev.push(...l); if (l.length < 100) break; }
    const last = ev.filter(e => e.event === 'labeled' && e.label.name === 'approve').pop();
    return !!last && !!last.actor && adm.has(last.actor.login.toLowerCase());
  }
  // the folder listing gives the number of each file, whatever its size
  async function read(path) {
    const i = path.lastIndexOf('/'), f = (await gh('GET', `/repos/${inbox}/contents/${path.slice(0, i)}`)).find(f => f.name === path.slice(i + 1));
    if (!f) throw new Error(`missing file ${path}`);
    return Buffer.from((await gh('GET', `/repos/${inbox}/git/blobs/${f.sha}`)).content, 'base64');
  }

  async function publish(issue) {
    const n = issue.number, say = body => gh('POST', `/repos/${inbox}/issues/${n}/comments`, { body });
    if (!await approved(n)) { await gh('DELETE', `/repos/${inbox}/issues/${n}/labels/approve`); return say('Only an admin of the game can approve a report.'); }
    const id = (/^<!-- report:(\d{4}-\d\d-\d\d-[0-9a-f]{8}) -->/.exec(issue.body || '') || [])[1];
    if (!id) throw new Error('no report number in the issue');
    const dir = `reports/${id}`, r = JSON.parse(await read(`${dir}/report.json`)), by = safe(r.nick) || 'a player', mark = `<!-- report:${id} -->`;
    let shot = '';
    if (r.shot) { await push(pub, 'report-pictures', [{ path: `${id}.jpg`, data: await read(`${dir}/screenshot.jpg`) }], `Picture ${id}`); shot = `\n\n![Screenshot](https://raw.githubusercontent.com/${pub}/report-pictures/${id}.jpg)`; }
    let made;
    if (!r.files.length) {
      made = await already('all', mark, false) || await gh('POST', `/repos/${pub}/issues`, { title: `${r.cat === 'bugs' ? 'Bug' : 'Report'}: ${title(r.what)}`, labels: [...(r.cat === 'bugs' ? ['bug'] : []), `cat:${r.cat}`], body: `${mark}\nSent from the game by **${by}** · ${safe(r.version)}${shot}\n\n### What happens\n${quote(r.what)}${r.fix ? `\n\n### How to fix it\n${quote(r.fix)}` : ''}${r.how ? `\n\n### How to see it\n${quote(r.how)}` : ''}` });
    } else {
      const branch = `player/${id}`, base = await head(pub, 'main');
      made = await already('all', mark, true);
      if (!made) {
        const all = (await gh('GET', `/repos/${pub}/git/trees/${base}?recursive=1`)).tree.filter(t => t.type === 'blob' && DIRS.includes(t.path.split('/')[0]) && t.path.includes('/'));
        const put = [], repl = [], add = [];
        for (const name of r.files) {
          const same = all.filter(t => t.path.split('/').pop().toLowerCase() === name.toLowerCase()), path = same.length === 1 ? same[0].path : `suggestions/${id}/${name}`;
          (same.length === 1 ? repl : add).push(path); put.push({ path, data: await read(`${dir}/files/${name}`) });
        }
        const sha = await commit(pub, base, put, `Suggestion ${id}`);
        if (await head(pub, branch)) await gh('PATCH', `/repos/${pub}/git/refs/heads/${branch}`, { sha, force: true }); else await gh('POST', `/repos/${pub}/git/refs`, { ref: `refs/heads/${branch}`, sha });
        const files = [repl.length && `Replaces: ${repl.map(p => `\`${p}\``).join(', ')}`, add.length && `New, not used by the game yet (an admin has to connect them): ${add.map(p => `\`${p}\``).join(', ')}`].filter(Boolean).join('\n\n');
        made = await gh('POST', `/repos/${pub}/pulls`, { title: title(r.what), head: branch, base: 'main', body: `${mark}\n<!-- by:${encodeURIComponent(r.nick || 'a player')} -->\nSent from the game by **${by}** · ${safe(r.version)}${shot}\n\n## Category\n- [x] ${CATS[r.cat]} <!-- cat:${r.cat} -->\n\n## Description\n${quote(r.what)}\n\n${files}\n\n## Why it helps\n${r.fix ? quote(r.fix) : 'It fixes the problem described above.'}\n\n## How to test\n${r.how ? quote(r.how) : 'Open the trial link and look at the point described above.'}\n\n## Source of images and sounds\n${safe(r.source)}\n` });
      }
    }
    await say(`Published: ${made.html_url}`);
    await gh('DELETE', `/repos/${inbox}/issues/${n}/labels/approve`);
    await gh('PATCH', `/repos/${inbox}/issues/${n}`, { state: 'closed' });
  }
  // after an interruption, do not publish the same report twice
  async function already(state, mark, pr, repo = pub) { const l = await gh('GET', `/repos/${repo}/${pr ? 'pulls' : 'issues'}?state=${state}&per_page=100&sort=created&direction=desc`); return l.find(i => (i.body || '').startsWith(mark)); }

  const failed = new Map();
  const sweep = () => inTurn(async () => {
    for (const i of await gh('GET', `/repos/${inbox}/issues?state=open&labels=approve&per_page=100`)) {
      const f = failed.get(i.number) || { n: 0, t: 0 }; if (now() < f.t) continue;
      try { await publish(i); failed.delete(i.number); }
      catch (e) { failed.set(i.number, { n: f.n + 1, t: now() + Math.min(36e5, 6e4 * 2 ** f.n) }); console.error(`report ${i.number}: ${e.message}`); }
    }
  });
  return { receive, sweep };
}

// 5 reports per hour and per address, 60 per hour in all; addresses are kept in memory only
export function limiter({ each = 5, all = 60, span = 36e5, now = Date.now } = {}) {
  const m = new Map(); let g = [];
  return ip => { const t = now(); g = g.filter(x => t - x < span); for (const [k, l] of m) { const r = l.filter(x => t - x < span); r.length ? m.set(k, r) : m.delete(k); } const l = m.get(ip) || []; if (l.length >= each || g.length >= all) return false; m.set(ip, [...l, t]); g.push(t); return true; };
}

export function server(box, { allow = limiter(), knock = limiter({ each: 40, all: Infinity }), maxOpen = 8 } = {}) {
  let open = 0;
  const s = http.createServer(async (req, res) => {
    const end = (status, o) => { if (res.headersSent || res.destroyed) return; const b = o ? JSON.stringify(o) : ''; res.writeHead(status, { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', 'content-type': 'application/json', 'cache-control': 'no-store', ...(status >= 400 && { connection: 'close' }) }); res.end(b); };
    if (req.method === 'OPTIONS') return end(204);
    if (req.method !== 'POST') return end(405, { error: 'Use the button in the game.' });
    if (open >= maxOpen) return end(503, { error: 'Many reports at once: try again in a minute.' });
    const ip = req.headers['x-real-ip'] || req.socket.remoteAddress; // the proxy always sets X-Real-IP
    if (!knock(ip)) return end(429, { error: 'Too many tries: wait an hour, or save the report as a file.' });
    open++;
    try {
      if (+req.headers['content-length'] > MAX_BODY) throw new Refused('The report is too large.', 413);
      const parts = []; let n = 0;
      for await (const c of req) { n += c.length; if (n > MAX_BODY) throw new Refused('The report is too large.', 413); parts.push(c); }
      let d; try { d = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { throw new Refused('Invalid report.'); }
      if (d && d.site) return end(200, { id: 'ok' }); // hidden field filled in: a robot
      const r = check(d);
      if (!allow(ip)) throw new Refused('You have sent several reports: try again in an hour, or save this one as a file.', 429);
      end(200, { id: await box.receive(r) });
    } catch (e) {
      if (e instanceof Refused) end(e.status, { error: e.message });
      else { console.error(e.message); end(502, { error: 'The report could not be stored. Try again later, or save it as a file.' }); }
    } finally { open--; }
  });
  s.requestTimeout = 60000; s.headersTimeout = 15000; return s;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const E = process.env, repo = /^[\w.-]+\/[\w.-]+$/;
  if (!repo.test(E.INBOX || '') || !repo.test(E.PUBLIC || '') || !E.ADMINS || !E.TOKEN_FILE) { console.error('Set INBOX, PUBLIC, ADMINS and TOKEN_FILE.'); process.exit(1); }
  const box = relay({ inbox: E.INBOX, pub: E.PUBLIC, admins: E.ADMINS.split(',').map(a => a.trim()), token: fs.readFileSync(E.TOKEN_FILE, 'utf8').trim(), api: E.GITHUB_API });
  server(box).listen(+E.PORT || 8097, '127.0.0.1', () => console.log('relay ready'));
  const turn = () => box.sweep().catch(e => console.error(e.message)).finally(() => setTimeout(turn, 60000)); turn();
}
