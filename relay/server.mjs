// Receives reports from the game, stores them in a PRIVATE inbox repository, and publishes
// the ones an admin has labelled "approve". No dependencies. The token stays on the server.
// Also keeps the general discussion, and lets an admin put a suggestion in the game.
// Settings (environment): INBOX, PUBLIC (owner/name), ADMINS (GitHub names, comma separated), TOKEN_FILE, PORT, GITHUB_API,
// CHAT_FILE (the discussion, one message per line), KEY_FILE (the admin key; no file: the admin page of the game stays closed)
import http from 'node:http';
import fs from 'node:fs';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { community, Refused } from './community.mjs';

export { Refused };
export const CATS = { bugs: 'Bug fixes', gameplay: 'Gameplay and balance', units: 'Units and buildings', controls: 'Controls and orders', movement: 'Movement (pathing)', ai: 'Opponent (AI)', maps: 'Maps', graphics: 'Graphics (assets)', animations: 'Animations and effects', sounds: 'Music and sound design', ui: 'Interface (UI)', multiplayer: 'Multiplayer', translations: 'Translations' };
const EXT = /^[\w][\w .()-]{0,78}\.(js|css|json|webp|png|jpe?g|ogg|mp3|wav|bin|txt|md)$/i;
// the only places a suggestion may touch: never the build, the automations or the relay
const DIRS = ['ai', 'animations', 'controls', 'engine', 'gameplay', 'graphics', 'maps', 'movement', 'multiplayer', 'sounds', 'translations', 'ui', 'units'];
const MAX_FILES = 8, MAX_BYTES = 5e6, MAX_SHOT = 3e6, MAX_CLIP = 3e6, MAX_BODY = 12e6;
// spoken lines players may record: <line>.<number>.wav goes straight to sounds/effects
const VOICE = /^(attaque|epee|lance|arc|cheval|marteau|bois|pierre|champ|mort|mouton|cor|v[a-z]{2,8}(_[a-z]{3})?)\.[1-9]\d{2}\.wav$/;
const AUTHOR = { name: 'Ashes Empires player', email: 'noreply@ashes-empires.invalid' };

// player text shown on GitHub: no HTML, no pings, no links to other issues, no hidden markers
export const safe = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/([@#])/g, '$1\u200b').replace(/([\\`*_[\]!|~])/g, '\\$1').replace(/:\/\//g, ':\u200b//').replace(/\bwww\./gi, 'www\u200b.');
const quote = t => safe(t).split('\n').map(l => '> ' + l).join('\n');
const text = (v, max) => { if (v === undefined || v === null) return ''; if (typeof v !== 'string') throw new Refused('Invalid report.'); return v.replace(/\r/g, '').replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, max); };
function bytes(v) { if (typeof v !== 'string' || !/^[A-Za-z0-9+/]*={0,2}$/.test(v) || v.length % 4) throw new Refused('A file is damaged.'); return Buffer.from(v, 'base64'); }

export function check(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Refused('Invalid report.');
  if (!Object.hasOwn(CATS, d.cat)) throw new Refused('Choose a part of the game.');
  const r = { cat: d.cat, what: text(d.what, 3000), fix: text(d.fix, 3000), how: text(d.how, 2000), nick: text(d.nick, 20).replace(/\n/g, ' '), source: text(d.source, 300).replace(/\n/g, ' '), version: text(d.version, 80).replace(/\n/g, ' '), sub: typeof d.sub === 'string' && /^[a-z0-9-]{1,20}$/.test(d.sub) ? d.sub : '', face: typeof d.face === 'string' && /^[0-9a-f]{24}$/.test(d.face) ? d.face : '', log: text(d.log, 60000), files: [], shot: null, clip: null };
  if (r.what.length < 10) throw new Refused('Describe the problem in a few words first.');
  if (d.shot) { r.shot = bytes(d.shot); if (r.shot.length > MAX_SHOT || r.shot[0] !== 0xff || r.shot[1] !== 0xd8) throw new Refused('The picture is not valid.'); }
  if (d.clip) { r.clip = bytes(d.clip); if (r.clip.length > MAX_CLIP || !(r.clip.readUInt32BE(0) === 0x1a45dfa3 || r.clip.toString('latin1', 4, 8) === 'ftyp')) throw new Refused('The video is not valid.'); }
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
    const { files, shot, clip, ...info } = r, film = clip && (clip[0] === 0x1a ? 'clip.webm' : 'clip.mp4'), put = files.map(f => ({ path: `${dir}/files/${f.name}`, data: f.data }));
    put.push({ path: `${dir}/report.json`, data: Buffer.from(JSON.stringify({ ...info, id, shot: !!shot, clip: film, files: files.map(f => f.name) }, null, 1)) });
    if (shot) put.push({ path: `${dir}/screenshot.jpg`, data: shot });
    if (clip) put.push({ path: `${dir}/${film}`, data: clip });
    await push(inbox, 'main', put, `Report ${id}`);
    const url = `https://github.com/${inbox}/blob/main/${dir}`;
    const body = [`<!-- report:${id} -->`, `**${CATS[r.cat]}** · by ${safe(r.nick) || 'a player'} · ${safe(r.version)}`, shot && `![Screenshot](${url}/screenshot.jpg?raw=true)`, film && `[Video, 5 seconds](${url}/${film}?raw=true)`, `### What is wrong\n${quote(r.what)}`, r.fix && `### How to fix it\n${quote(r.fix)}`, r.how && `### How to see it\n${quote(r.how)}`,
      files.length && `### Files\n${files.map(f => `- [${safe(f.name)}](${url}/files/${encodeURIComponent(f.name)})`).join('\n')}\n\nAuthor and licence: ${safe(r.source)}`, r.log && `[Game log and full report](${url}/report.json)`, `---\nAdd the label **approve** to make it public (${files.length ? 'a suggestion with a trial link and a vote' : 'a bug report'})${files.length ? ', or **merge** to put it in the game as soon as the automatic check has passed' : ''}. To refuse it, close this issue.`].filter(Boolean).join('\n\n');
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
  async function approved(n, name) {
    const ev = []; for (let p = 1; p < 11; p++) { const l = await gh('GET', `/repos/${inbox}/issues/${n}/events?per_page=100&page=${p}`); ev.push(...l); if (l.length < 100) break; }
    const last = ev.filter(e => e.event === 'labeled' && e.label.name === name).pop();
    return !!last && !!last.actor && adm.has(last.actor.login.toLowerCase());
  }
  // the folder listing gives the number of each file, whatever its size
  async function read(path) {
    const i = path.lastIndexOf('/'), f = (await gh('GET', `/repos/${inbox}/contents/${path.slice(0, i)}`)).find(f => f.name === path.slice(i + 1));
    if (!f) throw new Error(`missing file ${path}`);
    return Buffer.from((await gh('GET', `/repos/${inbox}/git/blobs/${f.sha}`)).content, 'base64');
  }

  async function publish(issue, want = 'approve') {
    const n = issue.number, say = body => gh('POST', `/repos/${inbox}/issues/${n}/comments`, { body });
    if (!await approved(n, want)) { await gh('DELETE', `/repos/${inbox}/issues/${n}/labels/${want}`); return say('Only an admin of the game can approve a report.'); }
    const id = (/^<!-- report:(\d{4}-\d\d-\d\d-[0-9a-f]{8}) -->/.exec(issue.body || '') || [])[1];
    if (!id) throw new Error('no report number in the issue');
    const dir = `reports/${id}`, r = JSON.parse(await read(`${dir}/report.json`)), by = safe(r.nick) || 'a player', mark = `<!-- report:${id} -->`, fm = r.face ? `<!-- face:${r.face} -->\n` : '', bm = `<!-- by:${encodeURIComponent(r.nick || 'a player')} -->\n`;
    let shot = '';
    if (r.shot) { await push(pub, 'report-pictures', [{ path: `${id}.jpg`, data: await read(`${dir}/screenshot.jpg`) }], `Picture ${id}`); shot = `\n\n![Screenshot](https://raw.githubusercontent.com/${pub}/report-pictures/${id}.jpg)`; }
    if (r.clip) { const c = `${id}.${r.clip.split('.').pop()}`; if (!await already('all', mark, !!r.files.length)) await push(pub, 'report-pictures', [{ path: c, data: await read(`${dir}/${r.clip}`) }], `Video ${id}`); shot += `\n\n[Video, 5 seconds](https://github.com/${pub}/raw/report-pictures/${c})`; }
    let made;
    if (!r.files.length) {
      made = await already('all', mark, false) || await gh('POST', `/repos/${pub}/issues`, { title: `${r.cat === 'bugs' ? 'Bug' : 'Report'}: ${title(r.what)}`, labels: [...(r.cat === 'bugs' ? ['bug'] : []), `cat:${r.cat}`, ...(r.sub ? [`sub:${r.sub}`] : [])], body: `${mark}\n${fm}${bm}Sent from the game by **${by}** · ${safe(r.version)}${shot}\n\n### What happens\n${quote(r.what)}${r.fix ? `\n\n### How to fix it\n${quote(r.fix)}` : ''}${r.how ? `\n\n### How to see it\n${quote(r.how)}` : ''}` });
    } else {
      const branch = `player/${id}`, base = await started(r.version) || await head(pub, 'main');
      made = await already('all', mark, true);
      if (!made) {
        const all = (await gh('GET', `/repos/${pub}/git/trees/${base}?recursive=1`)).tree.filter(t => t.type === 'blob' && DIRS.includes(t.path.split('/')[0]) && t.path.includes('/'));
        const put = [], repl = [], add = [], said = [];
        for (const name of r.files) {
          const same = all.filter(t => t.path.split('/').pop().toLowerCase() === name.toLowerCase()), voice = !same.length && r.cat === 'sounds' && VOICE.test(name), path = same.length === 1 ? same[0].path : voice ? `sounds/effects/${name}` : `suggestions/${id}/${name}`;
          (same.length === 1 ? repl : voice ? said : add).push(path); put.push({ path, data: await read(`${dir}/files/${name}`) });
        }
        const sha = await commit(pub, base, put, `Suggestion ${id}`);
        if (await head(pub, branch)) await gh('PATCH', `/repos/${pub}/git/refs/heads/${branch}`, { sha, force: true }); else await gh('POST', `/repos/${pub}/git/refs`, { ref: `refs/heads/${branch}`, sha });
        const files = [repl.length && `Replaces: ${repl.map(p => `\`${p}\``).join(', ')}`, said.length && `New voice lines, played at random with the others: ${said.map(p => `\`${p}\``).join(', ')}`, add.length && `New, not used by the game yet (an admin has to connect them): ${add.map(p => `\`${p}\``).join(', ')}`].filter(Boolean).join('\n\n');
        made = await gh('POST', `/repos/${pub}/pulls`, { title: title(r.what), head: branch, base: 'main', body: `${mark}\n${fm}${bm}Sent from the game by **${by}** · ${safe(r.version)}${shot}\n\n## Category\n- [x] ${CATS[r.cat]} <!-- cat:${r.cat} -->\n\n## Description\n${quote(r.what)}\n\n${files}\n\n## Why it helps\n${r.fix ? quote(r.fix) : 'It fixes the problem described above.'}\n\n## How to test\n${r.how ? quote(r.how) : 'Open the trial link and look at the point described above.'}\n\n## Source of images and sounds\n${safe(r.source)}\n` });
      }
    }
    if (r.sub && !(made.labels || []).some(l => (l.name || l) === `sub:${r.sub}`)) await gh('POST', `/repos/${pub}/issues/${made.number}/labels`, { labels: [`sub:${r.sub}`] });
    if (want === 'merge' && r.files.length) {
      const stop = async why => { await say(`Not put in the game: ${why}\n\n${made.html_url}`); await gh('DELETE', `/repos/${inbox}/issues/${n}/labels/merge`); };
      // only this relay writes on player/... branches: what the admin accepted is what is merged
      const at = await gh('GET', `/repos/${pub}/pulls/${made.number}`);
      if (!at.merged) {
        if (at.state !== 'open') return stop('the suggestion was closed.');
        const f = await touched(at); if (f) return stop(f);
        const c = await built(at.head.sha); if (c === 'wait') return 'wait';
        if (c !== 'success') return stop('the automatic check failed.');
        try { await merge(at); } catch (e) { if (![405, 409].includes(e.status)) throw e; return stop('the game has changed at the same place since. The files have to be updated.'); }
      }
      await say('In the game: the new version is online in a few minutes.');
    }
    seenAt = 0; // the list of the Contribute page shows it at once
    await say(`Published: ${made.html_url}`);
    await gh('DELETE', `/repos/${inbox}/issues/${n}/labels/${want}`);
    await gh('PATCH', `/repos/${inbox}/issues/${n}`, { state: 'closed' });
  }
  // the commit the player's game was built from, so that newer changes of other people are kept
  async function started(version) {
    const c = (/ · ([0-9a-f]{40}) · /.exec(version || '') || [])[1]; if (!c) return null;
    try { return (await gh('GET', `/repos/${pub}/compare/${c}...main?per_page=1`)).behind_by === 0 ? c : null; } catch (e) { if (e.status === 404) return null; throw e; }
  }
  // result of the automatic check (workflow Build) for one commit
  async function built(sha) { const w = (await gh('GET', `/repos/${pub}/actions/runs?head_sha=${sha}&event=pull_request&per_page=50`)).workflow_runs.filter(w => w.name === 'Build')[0]; return !w || w.status !== 'completed' ? 'wait' : w.conclusion; }
  // reason not to merge, or null: only the folders of the game, and nothing left unconnected
  async function touched(at) {
    if (at.changed_files > 100) return 'too many files: review it on GitHub.';
    for (const f of await gh('GET', `/repos/${pub}/pulls/${at.number}/files?per_page=100`)) {
      if (f.filename.startsWith('suggestions/')) return 'it adds files the game does not use yet. Someone has to connect them first.';
      for (const p of [f.filename, f.previous_filename]) if (p && !(DIRS.includes(p.split('/')[0]) && p.includes('/'))) return `it touches \`${p}\`: review it on GitHub.`;
    }
    return null;
  }
  const merge = at => gh('PUT', `/repos/${pub}/pulls/${at.number}/merge`, { sha: at.head.sha, merge_method: 'squash' });

  // ---- missions: "I'll take it" without a GitHub account
  const holders = new Map();
  const take = (n, nick, face = '', uid = '') => inTurn(async () => {
    let i; try { i = await gh('GET', `/repos/${pub}/issues/${n}`); } catch (e) { if (e.status === 404) throw new Refused('This mission does not exist.'); throw e; }
    const l = i.labels.map(l => l.name || l);
    if (i.state !== 'open' || !l.includes('mission')) throw new Refused('This mission is over.');
    if (l.includes('taken')) throw new Refused('Someone has just taken this mission.', 409);
    await gh('POST', `/repos/${pub}/issues/${n}/labels`, { labels: ['taken'] });
    await gh('POST', `/repos/${pub}/issues/${n}/comments`, { body: `<!-- taken:${new Date(now()).toISOString()} -->\nTaken by **${safe(nick)}** from the game, for 3 days.` });
    holders.set(n, { nick, face: face || '', ...(uid && { uid }) });
    return changed({ ok: true });
  });

  // ---- public list for the Contribute page: read here once a minute for everyone, GitHub refuses many anonymous visits
  let seen = null, seenAt = 0, seeing = null;
  function board() {
    if (seen && now() - seenAt < 60000) return seen;
    return seeing ||= (async () => {
      const [all, pulls, runs] = await Promise.all([gh('GET', `/repos/${pub}/issues?state=open&per_page=100`), gh('GET', `/repos/${pub}/pulls?state=open&per_page=100`), gh('GET', `/repos/${pub}/actions/runs?event=pull_request&per_page=100`)]);
      const info = i => { const b = i.body || '', ok = b.startsWith('<!-- report:'), m = ok && /<!-- by:([^ ]+) -->/.exec(b), f = ok && /<!-- face:([0-9a-f]{24}) -->/.exec(b); let who = ''; try { if (m) who = decodeURIComponent(m[1]).slice(0, 20); } catch {} return { who: who || (i.user && i.user.login) || '', face: f ? f[1] : '' }; };
      const items = all.map(i => {
        const l = i.labels.map(l => l.name || l), pu = pulls.find(p => p.number === i.number), f = info(i), o = { n: i.number, title: i.title, body: (i.body || '').slice(0, 6000), cat: (l.find(x => x.startsWith('cat:')) || '').slice(4) || /^- \[[xX]\].*<!-- cat:([a-z]+) -->/m.exec(i.body || '')?.[1] || '', sub: (l.find(x => x.startsWith('sub:')) || '').slice(4), p: l.reduce((a, x) => /^p[1-3]$/.test(x) ? +x.slice(1) : a, 0), face: f.face, by: f.who, t: i.created_at, task: l.includes('mission') && admins.some(a => a.toLowerCase() === String(i.user && i.user.login).toLowerCase()), taken: l.includes('taken'), holder: holders.get(i.number) || null };
        if (!i.pull_request && !pu) return o;
        if (!pu) return null;
        const w = runs.workflow_runs.find(w => w.name === 'Build' && w.head_sha === pu.head.sha), r = i.reactions || {};
        return { ...o, release: true, sha: pu.head.sha, vote: l.includes('vote'), up: r['+1'] || 0, down: r['-1'] || 0, check: !w || w.status !== 'completed' ? 'wait' : w.conclusion };
      }).filter(Boolean);
      seen = { items }; seenAt = now(); return seen;
    })().finally(() => { seeing = null; });
  }
  const changed = r => { seenAt = 0; return r; };

  // ---- admin page of the game
  const admin = {
    async list() {
      const mine = (await gh('GET', `/repos/${inbox}/issues?state=open&per_page=50`)).filter(i => !i.pull_request), reports = [];
      for (const i of mine) {
        const id = (/^<!-- report:(\d{4}-\d\d-\d\d-[0-9a-f]{8}) -->/.exec(i.body || '') || [])[1]; if (!id) continue;
        const { log, ...r } = JSON.parse(await read(`reports/${id}/report.json`)), l = i.labels.map(l => l.name || l);
        reports.push({ ...r, n: i.number, state: l.includes('merge') ? 'merge' : l.includes('approve') ? 'approve' : '' });
      }
      const open = await gh('GET', `/repos/${pub}/pulls?state=open&per_page=50`);
      return { reports, pulls: open.map(p => ({ n: p.number, title: p.title, sha: p.head.sha, by: p.user && p.user.login, labels: p.labels.map(l => l.name || l) })) };
    },
    async file({ id, name }) {
      if (!/^\d{4}-\d\d-\d\d-[0-9a-f]{8}$/.test(id) || typeof name !== 'string') throw new Refused('Unknown file.');
      const r = JSON.parse(await read(`reports/${id}/report.json`)), path = r.files.includes(name) ? `files/${name}` : name === 'screenshot.jpg' && r.shot || name === r.clip ? name : null;
      if (!path) throw new Refused('Unknown file.');
      return { data: (await read(`reports/${id}/${path}`)).toString('base64') };
    },
    async mark({ n, as }) {
      if (!Number.isSafeInteger(n) || !['approve', 'merge', 'refuse'].includes(as)) throw new Refused('Unknown order.');
      const i = await gh('GET', `/repos/${inbox}/issues/${n}`); if (!/^<!-- report:/.test(i.body || '')) throw new Refused('Unknown report.');
      if (as === 'refuse') await gh('PATCH', `/repos/${inbox}/issues/${n}`, { state: 'closed', state_reason: 'not_planned' });
      else await gh('POST', `/repos/${inbox}/issues/${n}/labels`, { labels: [as] });
      return { ok: true };
    },
    // a suggestion already public: merged at once, exactly as the admin saw it
    async pull({ n, sha }) {
      if (!Number.isSafeInteger(n) || !/^[0-9a-f]{40}$/.test(sha)) throw new Refused('Unknown suggestion.');
      const at = await gh('GET', `/repos/${pub}/pulls/${n}`);
      if (at.state !== 'open' || at.head.sha !== sha) throw new Refused('This suggestion has changed: open the list again.', 409);
      const f = await touched(at); if (f) throw new Refused(`Not put in the game: ${f}`, 409);
      const c = await built(sha); if (c !== 'success') throw new Refused(c === 'wait' ? 'The automatic check is still running: try again in a few minutes.' : 'The automatic check failed.', 409);
      try { await merge(at); } catch (e) { if ([405, 409].includes(e.status)) throw new Refused('The game has changed at the same place since. The files have to be updated.', 409); throw e; }
      return changed({ ok: true });
    },
    async drop({ n }) {
      if (!Number.isSafeInteger(n)) throw new Refused('Unknown suggestion.');
      await gh('PATCH', `/repos/${pub}/pulls/${n}`, { state: 'closed' }); return changed({ ok: true });
    },
    async rank({ n, p }) {
      if (!Number.isSafeInteger(n) || ![0, 1, 2, 3].includes(p)) throw new Refused('Unknown order.');
      let i; try { i = await gh('GET', `/repos/${pub}/issues/${n}`); } catch (e) { if (e.status === 404) throw new Refused('Unknown ticket.'); throw e; }
      for (const l of (i.labels || []).map(l => l.name || l).filter(l => /^p[1-3]$/.test(l))) await gh('DELETE', `/repos/${pub}/issues/${n}/labels/${l}`);
      if (p > 0) await gh('POST', `/repos/${pub}/issues/${n}/labels`, { labels: [`p${p}`] });
      return changed({ ok: true });
    },
  };
  // after an interruption, do not publish the same report twice
  async function already(state, mark, pr, repo = pub) { const l = await gh('GET', `/repos/${repo}/${pr ? 'pulls' : 'issues'}?state=${state}&per_page=100&sort=created&direction=desc`); return l.find(i => (i.body || '').startsWith(mark)); }

  const failed = new Map();
  const sweep = () => inTurn(async () => {
    for (const want of ['merge', 'approve']) for (const i of await gh('GET', `/repos/${inbox}/issues?state=open&labels=${want}&per_page=100`)) {
      if (want === 'approve' && i.labels.some(l => (l.name || l) === 'merge')) continue;
      const f = failed.get(i.number) || { n: 0, t: 0 }; if (now() < f.t) continue;
      try { await publish(i, want); failed.delete(i.number); }
      catch (e) { failed.set(i.number, { n: f.n + 1, t: now() + Math.min(36e5, 6e4 * 2 ** f.n) }); console.error(`report ${i.number}: ${e.message}`); }
    }
  });
  // the votes given in the game, copied to GitHub where the robot counts them
  const told = new Map();
  async function tell(votes) {
    for (const [n, { up, down }] of votes.totals()) {
      const t = `${up}:${down}`; if (told.get(n) === t) continue;
      const at = await gh('GET', `/repos/${pub}/pulls/${n}`);
      if (at.state !== 'open') { votes.forget(n); told.delete(n); continue; }
      const mark = '<!-- game-votes:', body = `${mark}${t} -->\nVotes given in the game: ${up} for, ${down} against.`;
      const old = (await gh('GET', `/repos/${pub}/issues/${n}/comments?per_page=100`)).find(c => (c.body || '').startsWith(mark) && c.author_association === 'OWNER');
      if (!old) await gh('POST', `/repos/${pub}/issues/${n}/comments`, { body }); else if (old.body !== body) await gh('PATCH', `/repos/${pub}/issues/comments/${old.id}`, { body });
      told.set(n, t);
    }
  }
  return { board, receive, sweep, take, admin, tell };
}

// Votes without an account: one per address and per release, which can be changed. Addresses are never written, only a salted code,
// and everything about a release is erased when it closes.
export function ballot(file) {
  let o = { salt: randomBytes(24).toString('hex'), n: {} }; if (fs.existsSync(file)) o = JSON.parse(fs.readFileSync(file, 'utf8'));
  const save = () => { fs.writeFileSync(file + '.new', JSON.stringify(o), { mode: 0o600 }); fs.renameSync(file + '.new', file); };
  // one home = one address in IPv4, the first half of the address in IPv6
  const who = ip => createHmac('sha256', o.salt).update(ip.includes(':') && !ip.includes('.') ? ip.split(':').slice(0, 4).join(':') : ip).digest('hex').slice(0, 24);
  const count = n => { const v = Object.values(o.n[n] || {}); return { up: v.filter(x => x > 0).length, down: v.filter(x => x < 0).length }; };
  return {
    count, mine: (n, ip) => (o.n[n] || {})[who(ip)] || 0, totals: () => Object.keys(o.n).map(n => [+n, count(n)]),
    put(n, ip, v) { const l = o.n[n] ??= {}; if (v) l[who(ip)] = v; else delete l[who(ip)]; save(); return count(n); },
    forget(n) { delete o.n[n]; save(); },
  };
}

// General discussion: one message per line in a file, so that it is still there after a restart
export function chat(file, { keep = 5000, now = Date.now } = {}) {
  let l = []; if (fs.existsSync(file)) for (const x of fs.readFileSync(file, 'utf8').split('\n')) if (x) try { const m = JSON.parse(x); if (m.del) l = l.filter(y => y.id !== m.del); else l.push(m); } catch { /* line cut by a power failure */ }
  let last = l.reduce((a, m) => Math.max(a, m.id), 0); l = l.slice(-keep);
  // starts on a new line, in case the last one was cut
  const add = o => fs.appendFileSync(file, '\n' + JSON.stringify(o));
  return {
    // the newest messages, or those before a given one
    read: (before = Infinity, n = 60, on) => { const p = l.filter(m => m.id < before && (on === undefined || m.on === on)); return { messages: p.slice(-n), more: p.length > n }; },
    say(t, nick, boss, { on, face, uid } = {}) { const m = { id: ++last, t: now(), nick, text: t, ...(boss && { admin: 1 }), ...(on !== undefined && { on }), ...(face && { face }), ...(uid && { uid }) }; add(m); l.push(m); if (l.length > keep) l.shift(); return m; },
    remove(id) { if (!l.some(m => m.id === id)) return; add({ del: id }); l = l.filter(m => m.id !== id); },
    counts() { const c = {}; for (const m of l) if (m.on !== undefined) c[m.on] = (c[m.on] || 0) + 1; return c; },
  };
}

// Pictures of the players: JPEG only, kept in a folder, an erased picture leaves an empty file that blocks it
export function faces(dir) {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const file = id => `${dir}/${id}.jpg`;
  return {
    put(data) {
      if (data.length > 20000 || data.length < 4 || data[0] !== 0xff || data[1] !== 0xd8 || data[2] !== 0xff || data[data.length - 2] !== 0xff || data[data.length - 1] !== 0xd9 || data.includes(Buffer.from('Exif'))) throw new Refused('The picture is not valid.');
      const id = createHash('sha256').update(data).digest('hex').slice(0, 24), p = file(id);
      if (fs.existsSync(p)) { if (fs.statSync(p).size === 0) throw new Refused('This picture was removed.'); return id; }
      if (fs.readdirSync(dir).length >= 3000) throw new Refused('Too many pictures.');
      fs.writeFileSync(p, data, { mode: 0o600 });
      return id;
    },
    get(id) {
      if (!/^[0-9a-f]{24}$/.test(id)) return null;
      try { const b = fs.readFileSync(file(id)); return b.length ? b : null; } catch { return null; }
    },
    remove(id) {
      if (!/^[0-9a-f]{24}$/.test(id)) return;
      try { fs.writeFileSync(file(id), ''); } catch {}
    },
  };
}

// 5 reports per hour and per address, 60 per hour in all; addresses are kept in memory only
export function limiter({ each = 5, all = 60, span = 36e5, now = Date.now } = {}) {
  const m = new Map(); let g = [];
  return ip => { const t = now(); g = g.filter(x => t - x < span); for (const [k, l] of m) { const r = l.filter(x => t - x < span); r.length ? m.set(k, r) : m.delete(k); } const l = m.get(ip) || []; if (l.length >= each || g.length >= all) return false; m.set(ip, [...l, t]); g.push(t); return true; };
}

export function server(box, { allow = limiter(), knock = limiter({ each: 200, all: Infinity }), look = limiter({ each: 1200, all: 60000 }), talk = limiter({ each: 40, all: 600 }), takes = limiter({ each: 3, all: 40 }), wrong = limiter({ each: 10, all: 200 }), poll = limiter({ each: 60, all: 3000 }), room = null, votes = null, notes = null, avatars = null, pics = limiter({ each: 6, all: 120 }), key = () => '', maxOpen = 8, com = null } = {}) {
  const hash = t => createHash('sha256').update(String(t)).digest();
  // accounts, topics and voice packs, kept by community.mjs
  const COM = new Set(['signup', 'login', 'logout', 'me', 'passwd', 'leave', 'topic', 'reply', 'untopic', 'unreply', 'pack', 'packline', 'unline', 'unpack', 'renpack', 'like', 'accounts', 'block', 'resetpass', 'newpass']);
  // wrong keys are counted; too many and even the right one is refused for an hour
  const locked = new Map();
  function boss(k, ip) {
    if (k === undefined) return false;
    const good = key(); if ((locked.get(ip) || 0) > Date.now()) throw new Refused('Too many wrong keys: wait an hour.', 429);
    if (good.length >= 16 && typeof k === 'string' && timingSafeEqual(hash(k), hash(good))) return true;
    if (!wrong(ip)) locked.set(ip, Date.now() + 36e5);
    throw new Refused(good ? 'Wrong admin key.' : 'The admin page is not open yet.', 403);
  }
  // everything but reports; undefined = it is a report
  async function other(d, ip) {
    const b = boss(d.key, ip), faceOf = v => typeof v === 'string' && /^[0-9a-f]{24}$/.test(v) ? v : '';
    const u = com ? com.session(d.token) : null;
    if (d.do === 'say') {
      const on = Number.isSafeInteger(d.on) && d.on >= 1 ? d.on : null, s = on ? notes : room;
      if (!s) throw new Refused('The discussion is closed.', 503);
      const t = text(d.text, 500), nick = u ? u.nick : text(d.nick, 20).replace(/\n/g, ' ');
      if (!t || !nick) throw new Refused('Write a message and a nickname.');
      if (!u && com && com.nickTaken(nick)) throw new Refused('This nickname belongs to an account: sign in to use it.', 409);
      if (!b && !talk(ip)) throw new Refused('Too many messages: wait a little.', 429);
      const face = faceOf(d.face), uid = u ? u.id : undefined;
      if (on && !(await box.board()).items.some(i => i.n === on)) throw new Refused('This page is closed.', 409);
      return s.say(t.replace(/\n{3,}/g, '\n\n'), nick, b, on ? { on, face, uid } : { face, uid });
    }
    if (d.do === 'take') {
      const nick = u ? u.nick : text(d.nick, 20).replace(/\n/g, ' '); if (!Number.isSafeInteger(d.n) || d.n < 1 || !nick) throw new Refused('Choose a nickname first.');
      if (!u && com && com.nickTaken(nick)) throw new Refused('This nickname belongs to an account: sign in to use it.', 409);
      if (!takes(ip)) throw new Refused('You have taken several missions: finish one first.', 429);
      return box.take(d.n, nick, faceOf(d.face), u ? u.id : '');
    }
    if (d.do === 'face') {
      if (!avatars) throw new Refused('Pictures are not open yet.', 503);
      if (!pics(ip)) throw new Refused('Too many pictures: wait a little.', 429);
      return { id: avatars.put(bytes(d.data)) };
    }
    if (d.do === 'vote') {
      if (!votes) throw new Refused('Votes in the game are not open yet.', 503);
      if (![1, -1, 0].includes(d.v) || !Number.isSafeInteger(d.n)) throw new Refused('Unknown vote.');
      if (!poll(ip)) throw new Refused('Too many votes: wait a little.', 429);
      if (!(await box.board()).items.some(i => i.release && i.n === d.n)) throw new Refused('This release is closed.', 409);
      return { ...votes.put(d.n, ip, d.v), mine: d.v };
    }
    if (COM.has(d.do)) {
      if (!com) throw new Refused('Accounts are not open yet.', 503);
      return com.post(d, ip, b);
    }
    if (!b) throw new Refused('Admins only.', 403);
    if (d.do === 'hide') { const s = d.on ? notes : room; if (!s) throw new Refused('The discussion is closed.', 503); s.remove(d.id); return { ok: true }; }
    if (d.do === 'unface') { if (!avatars) throw new Refused('Pictures are not open yet.', 503); avatars.remove(d.id); return { ok: true }; }
    if (!['list', 'file', 'mark', 'pull', 'drop', 'rank'].includes(d.do)) throw new Refused('Unknown order.');
    return box.admin[d.do](d);
  }
  let open = 0;
  const s = http.createServer(async (req, res) => {
    const end = (status, o) => { if (res.headersSent || res.destroyed) return; const b = o ? JSON.stringify(o) : ''; res.writeHead(status, { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type, authorization', 'access-control-max-age': '86400', 'content-type': 'application/json', 'cache-control': 'no-store', ...(status >= 400 && { connection: 'close' }) }); res.end(b); };
    if (req.method === 'OPTIONS') return end(204);
    if (req.method !== 'POST' && req.method !== 'GET') return end(405, { error: 'Use the button in the game.' });
    if (req.method === 'POST' && open >= maxOpen) return end(503, { error: 'Many reports at once: try again in a minute.' });
    const ip = req.headers['x-real-ip'] || req.socket.remoteAddress; // the proxy always sets X-Real-IP
    if (req.method === 'GET') {
      const q = new URL(req.url, 'http://x').searchParams;
      // the account token of a GET only travels in the Authorization header, never in the URL
      const bearer = () => { const m = /^Bearer\s+(\S+)$/i.exec(String(req.headers['authorization'] || '').trim()); return m ? m[1] : ''; };
      if (q.has('topics')) {
        if (!com) return end(503, { error: 'Accounts are not open yet.' });
        if (!look(ip)) return end(429, { error: 'Too many visits: wait a little.' });
        return end(200, com.topics(bearer()));
      }
      if (q.has('topic')) {
        if (!com) return end(503, { error: 'Accounts are not open yet.' });
        if (!look(ip)) return end(429, { error: 'Too many visits: wait a little.' });
        try { return end(200, com.topic(q.get('topic') || '', bearer())); }
        catch (e) { if (e instanceof Refused) return end(e.status, { error: e.message }); console.error(e.message); return end(502, { error: 'The list is not available. Try again later.' }); }
      }
      if (q.has('packs')) {
        if (!com) return end(503, { error: 'Accounts are not open yet.' });
        if (!look(ip)) return end(429, { error: 'Too many visits: wait a little.' });
        return end(200, com.packs(bearer()));
      }
      if (q.has('voice')) {
        if (!com) return end(404, { error: 'Unknown voice line.' });
        if (!look(ip)) return end(429, { error: 'Too many visits: wait a little.' });
        const b = com.voice(q.get('voice') || '', q.get('line') || ''); if (!b) return end(404, { error: 'Unknown voice line.' });
        if (res.headersSent || res.destroyed) return;
        res.writeHead(200, { 'access-control-allow-origin': '*', 'content-type': 'audio/wav', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'", 'cache-control': 'public, max-age=300' });
        return res.end(b);
      }
      if (q.has('board')) {
        if (!look(ip)) return end(429, { error: 'Too many visits: wait a little.' });
        try {
          const o = await box.board(), nc = notes ? notes.counts() : {};
          return end(200, { items: o.items.map(i => {
            const w = { ...i, notes: nc[i.n] || 0 };
            if (!votes || !w.release) return w;
            const c = votes.count(w.n);
            return { ...w, up: w.up + c.up, down: w.down + c.down, mine: votes.mine(w.n, ip) };
          }) });
        } catch (e) { console.error(e.message); return end(502, { error: 'The list is not available. Try again later.' }); }
      }
      if (q.has('face')) {
        if (!avatars) return end(404, { error: 'Unknown picture.' });
        if (!look(ip)) return end(429, { error: 'Too many visits: wait a little.' });
        const b = avatars.get(q.get('face') || ''); if (!b) return end(404, { error: 'Unknown picture.' });
        if (res.headersSent || res.destroyed) return;
        res.writeHead(200, { 'access-control-allow-origin': '*', 'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'", 'cache-control': 'public, max-age=86400' });
        return res.end(b);
      }
      if (q.has('notes')) {
        if (!notes) return end(503, { error: 'The discussion is closed.' });
        if (!look(ip)) return end(429, { error: 'Too many visits: wait a little.' });
        const n = +q.get('notes'); if (!Number.isSafeInteger(n) || n < 1) return end(400, { error: 'Unknown page.' });
        return end(200, notes.read(+q.get('before') || Infinity, 60, n));
      }
      if (!q.has('chat')) return end(405, { error: 'Use the button in the game.' });
      if (!room) return end(503, { error: 'The discussion is closed.' }); if (!look(ip)) return end(429, { error: 'Too many visits: wait a little.' });
      return end(200, room.read(+q.get('before') || Infinity));
    }
    if (!knock(ip)) return end(429, { error: 'Too many tries: wait an hour, or save the report as a file.' });
    open++;
    try {
      if (+req.headers['content-length'] > MAX_BODY) throw new Refused('The report is too large.', 413);
      const parts = []; let n = 0;
      for await (const c of req) { n += c.length; if (n > MAX_BODY) throw new Refused('The report is too large.', 413); parts.push(c); }
      let d; try { d = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { throw new Refused('Invalid report.'); }
      if (d && d.site) return end(200, { id: 'ok' }); // hidden field filled in: a robot
      if (d && typeof d === 'object' && Object.hasOwn(d, 'do')) return end(200, await other(d, ip));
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
  const key = () => { try { return fs.readFileSync(E.KEY_FILE, 'utf8').trim(); } catch { return ''; } };
  const votes = E.VOTES_FILE ? ballot(E.VOTES_FILE) : null;
  const room = E.CHAT_FILE ? chat(E.CHAT_FILE) : null, notes = E.CHAT_FILE ? chat(E.CHAT_FILE + '.notes') : null, avatars = E.CHAT_FILE ? faces(E.CHAT_FILE + '.faces') : null;
  const com = E.CHAT_FILE ? community(E.CHAT_FILE, { limiter }) : null;
  server(box, { room, notes, avatars, votes, key, com }).listen(+E.PORT || 8097, '127.0.0.1', () => console.log('relay ready'));
  const turn = () => box.sweep().then(() => votes && box.tell(votes)).catch(e => console.error(e.message)).finally(() => setTimeout(turn, 60000)); turn();
}
