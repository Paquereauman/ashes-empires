// Accounts, topics (discussion subjects) and voice packs with votes. No dependencies.
// JSON files are replaced through a .new file, like ballot(); audio files live in <base>.voices/<pack>.
import fs from 'node:fs';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

export class Refused extends Error { constructor(m, status = 400) { super(m); this.status = status; } }

const CATS = new Set(['bugs', 'gameplay', 'units', 'controls', 'movement', 'ai', 'maps', 'graphics', 'animations', 'sounds', 'ui', 'multiplayer', 'translations']);
const MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LINE = /^[a-z][a-z_]{1,30}$/;
const ID = /^[0-9a-f]{12}$/;
const FACE = /^[0-9a-f]{24}$/;
const B64 = /^[A-Za-z0-9+/]*={0,2}$/;
const DAY = 864e5, SESSION = 90 * DAY, RESET = DAY;
const CTRL = /[\u0000-\u0008\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g;

export function community(base, { now = Date.now, maxDisk = 400e6, cost = 16384, limiter = null } = {}) {
  const files = { accounts: base + '.accounts', topics: base + '.topics', voices: base + '.voices.json' }, dir = base + '.voices';
  const load = (file, d) => { try { return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : d; } catch (e) { if (!(e instanceof SyntaxError)) throw e; fs.copyFileSync(file, `${file}.broken-${now()}`); console.error('damaged file kept aside: ' + file.split('/').pop()); return d; } };
  let accounts = load(files.accounts, []), topics = load(files.topics, []), packs = load(files.voices, []);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const save = (file, value) => { fs.writeFileSync(file + '.new', JSON.stringify(value), { mode: 0o600 }); fs.renameSync(file + '.new', file); };
  const scrub = v => typeof v === 'string' ? v.replace(/\r/g, '').replace(CTRL, '') : '';
  const faceOf = v => typeof v === 'string' && FACE.test(v) ? v : '';
  const sha = v => createHash('sha256').update(String(v)).digest('hex');
  const same = (a, b) => a.length === b.length && timingSafeEqual(a, b);
  const derive = (pass, salt) => new Promise((ok, ko) => scrypt(pass, salt, 64, { N: cost, r: 8, p: 1, maxmem: 128 * 1024 * 1024 }, (e, k) => e ? ko(e) : ok(k)));
  const make = each => typeof limiter === 'function' ? limiter({ each, all: Infinity, now }) : () => true;
  const signupLimit = make(5), topicLimit = make(6), replyLimit = make(40), voiceLimit = make(120);

  // wrong passwords are counted, and the door closes BEFORE the password is checked: a right guess made too late must fail too
  const fails = new Map();
  const recent = k => (fails.get(k) || []).filter(t => now() - t < 36e5);
  const gate = (ip, a) => { if (recent('ip ' + ip).length >= 10 || (a && recent('id ' + a.id).length >= 20)) throw new Refused('Too many tries: wait an hour.', 429); };
  const failed = (ip, a) => { if (fails.size > 5000) for (const k of fails.keys()) if (!recent(k).length) fails.delete(k); for (const k of ['ip ' + ip, ...(a ? ['id ' + a.id] : [])]) fails.set(k, [...recent(k), now()]); };

  // files written by an older version may lack newer fields
  let disk = 0;
  for (const a of accounts) { if (!Array.isArray(a.sessions)) a.sessions = []; }
  for (const t of topics) { if (!Array.isArray(t.replies)) t.replies = []; if (!t.v) t.v = {}; }
  for (const p of packs) {
    if (!Array.isArray(p.lines)) p.lines = []; if (!p.v) p.v = {};
    p.lines = p.lines.filter(l => typeof l === 'string' && LINE.test(l));
    if (!ID.test(p.id || '')) continue;
    for (const l of p.lines) try { disk += fs.statSync(`${dir}/${p.id}/${l}.wav`).size; } catch {}
  }

  let turn = Promise.resolve();
  const inTurn = f => { const p = turn.then(f); turn = p.catch(() => {}); return p; };
  const nickKey = n => String(n).normalize('NFKC').toLowerCase();
  const nickTaken = n => { const k = nickKey(n); return !!k && accounts.some(a => nickKey(a.nick) === k); };
  const mailOf = v => { const m = typeof v === 'string' ? v.trim().toLowerCase() : ''; return m.length <= 120 && MAIL.test(m) ? m : null; };
  const passOf = p => { if (typeof p !== 'string' || p.length < 10 || p.length > 200) throw new Refused('The password must have 10 to 200 characters.'); return p; };
  const newId = list => { let id; do id = randomBytes(6).toString('hex'); while (list.some(x => x.id === id)); return id; };
  const tally = v => { let up = 0, down = 0; for (const x of Object.values(v || {})) { if (x === 1) up++; else if (x === -1) down++; } return { up, down }; };
  const mine = (v, uid) => uid ? ((v || {})[uid] || 0) : 0;

  function newSession(a) {
    const token = randomBytes(32).toString('base64url'), t = now();
    a.sessions = (a.sessions || []).filter(s => t - s.t < SESSION);
    a.sessions.push({ h: sha(token), t });
    if (a.sessions.length > 10) a.sessions = a.sessions.slice(-10);
    return token;
  }
  const byToken = token => {
    if (typeof token !== 'string' || !token || token.length > 200) return null;
    const h = sha(token), t = now();
    for (const a of accounts) { const s = (a.sessions || []).find(x => x.h === h); if (s) return t - s.t < SESSION ? a : null; }
    return null;
  };
  const need = token => { const a = byToken(token); if (!a) throw new Refused('Sign in first.', 401); return a; };
  const repath = id => `${dir}/${id}`;

  function wav(d) {
    const bad = () => new Refused('The sound file is not a valid 0.2 to 4.5 second 24 kHz mono WAV.');
    if (d.length < 44 || d.toString('latin1', 0, 4) !== 'RIFF' || d.toString('latin1', 8, 12) !== 'WAVE' || d.toString('latin1', 12, 16) !== 'fmt ' || d.readUInt32LE(16) !== 16 || d.toString('latin1', 36, 40) !== 'data') throw bad();
    const size = d.length - 44;
    if (d.readUInt32LE(4) !== d.length - 8 || d.readUInt16LE(20) !== 1 || d.readUInt16LE(22) !== 1 || d.readUInt16LE(32) !== 2 || d.readUInt16LE(34) !== 16 || d.readUInt32LE(24) !== 24000 || d.readUInt32LE(28) !== 48000 || d.readUInt32LE(40) !== size || size % 2 || size < 9600 || size > 216000) throw bad();
  }
  const bytes = v => { if (typeof v !== 'string' || !B64.test(v) || v.length % 4) throw new Refused('The sound file is damaged.'); return Buffer.from(v, 'base64'); };

  const pubTopic = (t, uid, full = false) => { const c = tally(t.v); return { id: t.id, title: t.title, cat: t.cat || '', nick: t.nick, uid: t.uid, face: t.face || '', t: t.t, last: t.last, replies: (t.replies || []).length, up: c.up, down: c.down, mine: mine(t.v, uid), ...(full && { text: t.text }) }; };
  const pubPack = (p, uid) => { const c = tally(p.v); return { id: p.id, name: p.name, nick: p.nick, uid: p.uid, face: p.face || '', t: p.t, lines: [...(p.lines || [])], up: c.up, down: c.down, mine: mine(p.v, uid) }; };

  async function handle(d, ip, admin) {
    switch (d.do) {
      case 'signup': {
        if (d.ok !== true) throw new Refused('You must accept the rules to create an account.');
        const mail = mailOf(d.mail); if (!mail) throw new Refused('Invalid email address.');
        const nick = scrub(d.nick).replace(/\n/g, ' ').trim();
        if (nick.length < 2 || nick.length > 20) throw new Refused('The nickname must have 2 to 20 characters.');
        const pass = passOf(d.pass);
        if (accounts.length >= 20000) throw new Refused('Too many accounts.', 503);
        gate(ip);
        if (accounts.some(a => a.mail === mail)) { failed(ip); throw new Refused('This email already has an account.', 409); }
        if (nickTaken(nick)) throw new Refused('This nickname is already taken.', 409);
        if (!signupLimit(ip)) throw new Refused('Too many accounts: wait an hour.', 429);
        const salt = randomBytes(16), hash = await derive(pass, salt);
        const a = { id: newId(accounts), mail, nick, salt: salt.toString('hex'), hash: hash.toString('hex'), t: now(), blocked: false, sessions: [] };
        const token = newSession(a);
        accounts.push(a); save(files.accounts, accounts);
        return { token, nick: a.nick, id: a.id };
      }
      case 'login': {
        const mail = mailOf(d.mail), pass = typeof d.pass === 'string' ? d.pass.slice(0, 300) : '';
        const a = mail ? accounts.find(x => x.mail === mail) : null;
        const wrong = () => { failed(ip, a); throw new Refused('Wrong email or password.', 401); };
        gate(ip, a);
        if (!a) { await derive(pass, Buffer.alloc(16)); wrong(); }
        const key = await derive(pass, Buffer.from(a.salt, 'hex')), want = Buffer.from(a.hash, 'hex');
        if (!same(key, want)) wrong();
        if (a.blocked) throw new Refused('This account is blocked.', 403);
        const token = newSession(a); save(files.accounts, accounts);
        return { token, nick: a.nick, id: a.id };
      }
      case 'logout': {
        if (typeof d.token === 'string' && d.token) {
          const h = sha(d.token); let touched = false;
          for (const a of accounts) { const n = (a.sessions || []).length; a.sessions = (a.sessions || []).filter(s => s.h !== h); if (a.sessions.length !== n) touched = true; }
          if (touched) save(files.accounts, accounts);
        }
        return { ok: true };
      }
      case 'me': { const a = need(d.token); return { nick: a.nick, id: a.id, mail: a.mail }; }
      case 'passwd': {
        const a = need(d.token), old = typeof d.old === 'string' ? d.old.slice(0, 300) : ''; gate(ip, a);
        if (!same(await derive(old, Buffer.from(a.salt, 'hex')), Buffer.from(a.hash, 'hex'))) { failed(ip, a); throw new Refused('Wrong password.', 403); }
        const pass = passOf(d.pass), salt = randomBytes(16), hash = await derive(pass, salt);
        a.salt = salt.toString('hex'); a.hash = hash.toString('hex');
        const h = sha(d.token); a.sessions = (a.sessions || []).filter(s => s.h === h);
        save(files.accounts, accounts); return { ok: true };
      }
      case 'leave': {
        const a = need(d.token), pass = typeof d.pass === 'string' ? d.pass.slice(0, 300) : ''; gate(ip, a);
        if (!same(await derive(pass, Buffer.from(a.salt, 'hex')), Buffer.from(a.hash, 'hex'))) { failed(ip, a); throw new Refused('Wrong password.', 403); }
        const uid = a.id, gone = packs.filter(p => p.uid === uid);
        accounts = accounts.filter(x => x.id !== uid);
        for (const t of topics) { if (t.v) delete t.v[uid]; if (t.uid === uid) { t.nick = 'former player'; t.face = ''; } for (const r of t.replies || []) if (r.uid === uid) { r.nick = 'former player'; r.face = ''; } }
        for (const p of packs) if (p.v) delete p.v[uid];
        packs = packs.filter(p => p.uid !== uid);
        for (const p of gone) if (ID.test(p.id || '')) { try { fs.rmSync(repath(p.id), { recursive: true, force: true }); } catch {} }
        disk = 0;
        for (const p of packs) if (ID.test(p.id || '')) for (const l of p.lines || []) if (LINE.test(l)) try { disk += fs.statSync(`${repath(p.id)}/${l}.wav`).size; } catch {}
        save(files.accounts, accounts); save(files.topics, topics); save(files.voices, packs);
        return { ok: true };
      }
      case 'topic': {
        const a = need(d.token);
        const title = scrub(d.title).replace(/\n/g, ' ').trim();
        if (title.length < 4 || title.length > 100) throw new Refused('The title must have 4 to 100 characters.');
        const body = scrub(d.text).trim();
        if (body.length < 1 || body.length > 4000) throw new Refused('Write a message first.');
        const cat = d.cat === undefined || d.cat === null ? '' : d.cat;
        if (typeof cat !== 'string' || (cat !== '' && !CATS.has(cat))) throw new Refused('Choose a part of the game.');
        if (topics.length >= 2000) throw new Refused('The forum is full.', 503);
        if (!topicLimit(a.id)) throw new Refused('Too many topics: wait a little.', 429);
        const t = now(), o = { id: newId(topics), title, text: body, cat, uid: a.id, nick: a.nick, face: faceOf(d.face), t, last: t, v: {}, replies: [] };
        topics.push(o); save(files.topics, topics);
        return pubTopic(o, a.id, true);
      }
      case 'reply': {
        const a = need(d.token), t = topics.find(x => x.id === d.on);
        if (!t) throw new Refused('This topic does not exist.', 404);
        const body = scrub(d.text).trim();
        if (body.length < 1 || body.length > 2000) throw new Refused('Write a message first.');
        if (t.replies.length >= 1000) throw new Refused('This topic is full.', 409);
        if (!replyLimit(a.id)) throw new Refused('Too many replies: wait a little.', 429);
        const r = { id: newId(t.replies), nick: a.nick, uid: a.id, face: faceOf(d.face), text: body, t: now() };
        t.replies.push(r); t.last = r.t; save(files.topics, topics);
        return r;
      }
      case 'untopic': {
        const a = byToken(d.token), t = topics.find(x => x.id === d.id);
        if (!t) throw new Refused('This topic does not exist.', 404);
        if (!admin && !a) throw new Refused('Sign in first.', 401);
        if (!admin && t.uid !== a.id) throw new Refused('Not your topic.', 403);
        topics = topics.filter(x => x.id !== d.id); save(files.topics, topics);
        return { ok: true };
      }
      case 'unreply': {
        const a = byToken(d.token), t = topics.find(x => x.id === d.on);
        if (!t) throw new Refused('This topic does not exist.', 404);
        const i = (t.replies || []).findIndex(r => r.id === d.id);
        if (i < 0) throw new Refused('Unknown reply.', 404);
        if (!admin && !a) throw new Refused('Sign in first.', 401);
        if (!admin && t.replies[i].uid !== a.id) throw new Refused('Not your reply.', 403);
        t.replies.splice(i, 1); t.last = t.replies.reduce((m, r) => Math.max(m, r.t), t.t);
        save(files.topics, topics); return { ok: true };
      }
      case 'pack': {
        const a = need(d.token);
        if (d.ok !== true) throw new Refused('You must confirm that this is your own voice, published under CC BY-SA 3.0.');
        const name = scrub(d.name).replace(/\n/g, ' ').trim();
        if (name.length < 2 || name.length > 40) throw new Refused('The pack name must have 2 to 40 characters.');
        if (packs.filter(p => p.uid === a.id).length >= 3) throw new Refused('You already have three voice packs.', 409);
        const p = { id: newId(packs), name, uid: a.id, nick: a.nick, face: faceOf(d.face), t: now(), v: {}, lines: [] };
        fs.mkdirSync(repath(p.id), { recursive: true, mode: 0o700 });
        packs.push(p); save(files.voices, packs);
        return { id: p.id };
      }
      case 'packline': {
        const a = need(d.token);
        if (typeof d.id !== 'string' || !ID.test(d.id)) throw new Refused('Unknown voice pack.', 404);
        const p = packs.find(x => x.id === d.id);
        if (!p) throw new Refused('Unknown voice pack.', 404);
        if (p.uid !== a.id) throw new Refused('Not your voice pack.', 403);
        if (typeof d.line !== 'string' || !LINE.test(d.line)) throw new Refused('Unknown line name.');
        const has = p.lines.includes(d.line);
        if (!has && p.lines.length >= 90) throw new Refused('This pack already has 90 lines.', 409);
        if (!voiceLimit(a.id)) throw new Refused('Too many voice lines: wait a little.', 429);
        const data = bytes(d.data); wav(data);
        const path = `${repath(p.id)}/${d.line}.wav`;
        let old = 0; try { old = fs.statSync(path).size; } catch {}
        if (disk - old + data.length > maxDisk) throw new Refused('The voice storage is full.', 507);
        try { fs.writeFileSync(path, data, { mode: 0o600 }); } catch { throw new Refused('The voice line could not be stored.', 503); }
        disk += data.length - old;
        if (!has) p.lines.push(d.line);
        save(files.voices, packs); return { ok: true };
      }
      case 'unline': {
        const a = need(d.token);
        if (typeof d.id !== 'string' || !ID.test(d.id)) throw new Refused('Unknown voice pack.', 404);
        const p = packs.find(x => x.id === d.id);
        if (!p) throw new Refused('Unknown voice pack.', 404);
        if (p.uid !== a.id) throw new Refused('Not your voice pack.', 403);
        if (typeof d.line !== 'string' || !LINE.test(d.line)) throw new Refused('Unknown line name.');
        if (!p.lines.includes(d.line)) throw new Refused('Unknown voice line.', 404);
        const path = `${repath(p.id)}/${d.line}.wav`;
        try { disk -= fs.statSync(path).size; } catch {}
        try { fs.unlinkSync(path); } catch {}
        if (disk < 0) disk = 0;
        p.lines = p.lines.filter(l => l !== d.line); save(files.voices, packs);
        return { ok: true };
      }
      case 'unpack': {
        if (typeof d.id !== 'string' || !ID.test(d.id)) throw new Refused('Unknown voice pack.', 404);
        const p = packs.find(x => x.id === d.id);
        if (!p) throw new Refused('Unknown voice pack.', 404);
        if (!admin) {
          const a = byToken(d.token); if (!a) throw new Refused('Sign in first.', 401);
          if (p.uid !== a.id) throw new Refused('Not your voice pack.', 403);
        }
        for (const l of p.lines || []) if (LINE.test(l)) try { disk -= fs.statSync(`${repath(p.id)}/${l}.wav`).size; } catch {}
        try { fs.rmSync(repath(p.id), { recursive: true, force: true }); } catch {}
        if (disk < 0) disk = 0;
        packs = packs.filter(x => x.id !== p.id); save(files.voices, packs);
        return { ok: true };
      }
      case 'renpack': {
        const a = need(d.token);
        if (typeof d.id !== 'string' || !ID.test(d.id)) throw new Refused('Unknown voice pack.', 404);
        const p = packs.find(x => x.id === d.id);
        if (!p) throw new Refused('Unknown voice pack.', 404);
        if (p.uid !== a.id) throw new Refused('Not your voice pack.', 403);
        const name = scrub(d.name).replace(/\n/g, ' ').trim();
        if (name.length < 2 || name.length > 40) throw new Refused('The pack name must have 2 to 40 characters.');
        p.name = name; save(files.voices, packs); return { ok: true };
      }
      case 'like': {
        const a = need(d.token), kind = d.kind, v = d.v;
        if (!['pack', 'topic'].includes(kind) || ![1, -1, 0].includes(v) || typeof d.id !== 'string') throw new Refused('Unknown vote.');
        const target = kind === 'pack' ? packs.find(p => p.id === d.id) : topics.find(t => t.id === d.id);
        if (!target) throw new Refused(kind === 'pack' ? 'Unknown voice pack.' : 'This topic does not exist.', 404);
        if (kind === 'pack' && target.uid === a.id) throw new Refused('You cannot vote for your own pack.', 403);
        target.v = target.v || {};
        if (v) target.v[a.id] = v; else delete target.v[a.id];
        save(kind === 'pack' ? files.voices : files.topics, kind === 'pack' ? packs : topics);
        return { ...tally(target.v), mine: v || 0 };
      }
      case 'accounts': {
        if (!admin) throw new Refused('Admins only.', 403);
        return { accounts: accounts.map(a => ({ id: a.id, mail: a.mail, nick: a.nick, t: a.t, blocked: !!a.blocked })) };
      }
      case 'block': {
        if (!admin) throw new Refused('Admins only.', 403);
        const a = accounts.find(x => x.id === d.id); if (!a) throw new Refused('Unknown account.', 404);
        if (typeof d.on !== 'boolean') throw new Refused('Unknown order.');
        a.blocked = d.on; if (d.on) a.sessions = [];
        save(files.accounts, accounts); return { ok: true };
      }
      case 'resetpass': {
        if (!admin) throw new Refused('Admins only.', 403);
        const a = accounts.find(x => x.id === d.id); if (!a) throw new Refused('Unknown account.', 404);
        const code = randomBytes(16).toString('hex'); a.reset = { h: sha(code), t: now() };
        save(files.accounts, accounts); return { code };
      }
      case 'newpass': {
        const mail = mailOf(d.mail), a = mail ? accounts.find(x => x.mail === mail) : null;
        const bad = () => {
          failed(ip, a);
          throw new Refused('Wrong email or reset code.', 401);
        };
        gate(ip, a);
        if (!a || !a.reset || now() - a.reset.t >= RESET) bad();
        const got = createHash('sha256').update(typeof d.code === 'string' ? d.code : '').digest(), want = Buffer.from(a.reset.h, 'hex');
        if (!same(got, want)) bad();
        const pass = passOf(d.pass), salt = randomBytes(16), hash = await derive(pass, salt);
        a.salt = salt.toString('hex'); a.hash = hash.toString('hex'); delete a.reset; a.sessions = [];
        save(files.accounts, accounts); return { ok: true };
      }
      default: throw new Refused('Unknown order.');
    }
  }
  let waiting = 0; // passwords are slow to check on purpose: a crowd must not fill the memory
  const post = async (d, ip, admin = false) => { if (waiting >= 60) throw new Refused('The server is busy: try again in a moment.', 503); waiting++; try { return await inTurn(() => handle(d, ip, admin)); } finally { waiting--; } };

  return {
    post, session: token => { const a = byToken(token); return a ? { id: a.id, nick: a.nick } : null; }, nickTaken,
    topics(token) { const a = byToken(token), uid = a ? a.id : null; return { topics: topics.slice().sort((x, y) => y.last - x.last || y.t - x.t).slice(0, 300).map(t => pubTopic(t, uid)) }; },
    topic(id, token) {
      const a = byToken(token), uid = a ? a.id : null, t = typeof id === 'string' ? topics.find(x => x.id === id) : null;
      if (!t) throw new Refused('This topic does not exist.', 404);
      return { topic: pubTopic(t, uid, true), replies: (t.replies || []).map(r => ({ id: r.id, nick: r.nick, uid: r.uid, face: r.face || '', text: r.text, t: r.t })) };
    },
    packs(token) {
      const a = byToken(token), uid = a ? a.id : null;
      const list = packs.filter(p => (p.lines || []).length || (uid && p.uid === uid)).slice().sort((x, y) => { const cx = tally(x.v), cy = tally(y.v); return (cy.up - cy.down) - (cx.up - cx.down) || y.t - x.t; });
      return { packs: list.map(p => pubPack(p, uid)) };
    },
    // id and line are checked before any path is built
    voice(id, line) {
      if (typeof id !== 'string' || !ID.test(id) || typeof line !== 'string' || !LINE.test(line)) return null;
      if (!packs.some(p => p.id === id && (p.lines || []).includes(line))) return null;
      try { const b = fs.readFileSync(`${dir}/${id}/${line}.wav`); return b.length ? b : null; } catch { return null; }
    },
  };
}
