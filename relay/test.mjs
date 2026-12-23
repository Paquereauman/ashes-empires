import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { fake } from './fake-github.mjs';
import fs from 'node:fs';
import os from 'node:os';
import { relay, server, limiter, check, chat, ballot, faces, Refused } from './server.mjs';
import { community, Refused as CommunityRefused } from './community.mjs';
const { lire } = createRequire(import.meta.url)('../.github/scripts/votes.js');
const I = 'me/inbox', P = 'me/game', g = fake(), api = await g.listen();
g.seed(I, { 'README.md': 'x' });
g.seed(P, { 'units/03-animals.js': 'old', 'build.mjs': 'b', '.github/workflows/x.yml': 'w', 'ui/README.md': '1', 'maps/README.md': '2', 'order.json': '[]', 'relay/server.mjs': 's' });
const box = relay({ inbox: I, pub: P, admins: ['Boss'], token: 'secret', api }), file = `${fs.mkdtempSync(`${os.tmpdir()}/ashes-`)}/chat.jsonl`, KEY = 'k'.repeat(20), room = chat(file), notes = chat(file + '.notes'), avatars = faces(file + '.faces'), votes = ballot(file + '.votes'), cbase = file + '.com', com = community(cbase, { limiter, cost: 1024 }), s = server(box, { allow: limiter({ each: 6 }), takes: limiter({ each: 10 }), room, notes, avatars, votes, key: () => KEY, com, knock: limiter({ each: 1000, all: Infinity }) });
await new Promise(ok => s.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${s.address().port}/`, b64 = t => Buffer.from(t).toString('base64'), jpg = Buffer.from([0xff, 0xd8, 1, 2, 3]).toString('base64');
const send = async (d, raw, from) => { const r = await fetch(url, { method: 'POST', ...(from && { headers: { 'x-real-ip': from } }), body: raw ?? JSON.stringify(d) }); return [r.status, await r.json()]; };
const ok = { cat: 'bugs', what: 'My ram goes through @wall <img src=x> closes #3\n## Description', nick: 'Zoé', version: 'v16', log: 'LOGTEXT', shot: jpg };
const f = (name, t = 'new') => ({ ...ok, source: 'me, MIT', files: [{ name, data: b64(t) }] });
const jph = t => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('JFIF' + t), Buffer.from([0xff, 0xd9])]);
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const exifPic = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe1]), Buffer.from('Exif'), Buffer.from([0xff, 0xd9])]);
const bigPic = Buffer.alloc(20001, 1); bigPic[0] = 0xff; bigPic[1] = 0xd8; bigPic[2] = 0xff; bigPic[19999] = 0xff; bigPic[20000] = 0xd9;

// refused
for (const d of [{ ...ok, cat: 'zz' }, { ...ok, cat: 'constructor' }, { ...ok, what: 'x' }, { ...ok, what: 5 }, null, [], { ...ok, shot: b64('nojpg') }, f('../a.js'), f('a.exe'), f('.github'), f('a/b.js'), { ...f('a.js'), source: '' }, { ...f('a.js'), files: [{ name: 'a.js', data: '%%%' }] }, { ...f('a.js'), files: [null] }, f('a.js', 'x'.repeat(5000001))]) assert.equal((await send(d))[0], 400);
assert.equal((await send(0, '{bad'))[0], 400);
assert.equal((await send(0, 'x'.repeat(12000001)).catch(() => [413]))[0], 413);
assert.deepEqual(await send({ ...ok, site: 'spam' }), [200, { id: 'ok' }]);
assert.equal(g.issues[I].length, 0);

// simple report: private first
assert.equal((await send(ok))[0], 200);
let i = g.issues[I][0]; assert.ok(i.labels.includes('cat:bugs')); assert.ok(!/@wall|<img|#3/.test(i.body)); assert.equal(g.issues[P].length, 0);
await box.sweep(); assert.equal(g.issues[P].length, 0);
g.label(I, 1, 'approve', 'someone'); await box.sweep(); assert.equal(g.issues[P].length, 0); assert.ok(!i.labels.includes('approve'));
g.label(I, 1, 'approve', 'boss'); await box.sweep(); assert.equal(g.issues[P].length, 1); assert.equal(i.state, 'closed');
assert.ok(!g.issues[P][0].body.includes('LOGTEXT')); assert.equal(Object.keys(g.files(P, 'report-pictures')).length, 1);

// with files: suggestion the vote robot can read
const d = f('03-Animals.js'); d.cat = 'units'; for (const n of ['build.mjs', 'server.mjs']) assert.equal((await send(f(n)))[0], 400);
d.files.push({ name: 'order.json', data: b64('[1]') }, { name: 'README.md', data: b64('r') }, { name: 'bear.png', data: b64('p') });
assert.equal((await send(d))[0], 200); g.label(I, 2, 'approve', 'Boss'); await box.sweep();
const pr = g.issues[P][1], t = g.files(P, pr.head); assert.ok(pr.pr); assert.deepEqual(lire(pr.body), { cat: 'units', manque: [] });
assert.equal(g.show(P, pr.head, 'units/03-animals.js') + '', 'new'); for (const p of ['order.json', 'build.mjs', 'ui/README.md', '.github/workflows/x.yml']) assert.equal(t[p], g.files(P, 'main')[p]);
assert.equal(Object.keys(t).filter(p => p.startsWith('suggestions/')).length, 3); assert.equal(g.show(P, 'main', 'units/03-animals.js') + '', 'old');
// approved again after an interruption: no duplicate
g.issues[I][1].state = 'open'; g.label(I, 2, 'approve', 'Boss'); await box.sweep(); assert.equal(g.issues[P].length, 2);
// GitHub fails once: the report is not lost
g.s.breakNext = 1; await box.receive(check(ok)); assert.equal(g.issues[I].length, 3); g.issues[I].pop();
// at the same time, then too many
assert.deepEqual((await Promise.all([1, 2, 3, 4].map(() => send(ok)))).map(r => r[0]), [200, 200, 200, 200]); assert.equal(g.issues[I].length, 6);
assert.equal((await send(ok))[0], 429);
assert.ok(!JSON.stringify([g.issues, g.comments]).includes('secret'));

// put in the game by an admin: waits for the check, merges, leaves the rest alone
const last = r => g.issues[r].at(-1), key = KEY;
await box.receive(check({ ...f('03-animals.js', 'direct'), cat: 'units', clip: Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 1]).toString('base64') }));
let q = last(I); assert.ok(/Video/.test(q.body)); assert.equal((await send({ do: 'mark', n: q.number, as: 'merge' }))[0], 403); assert.equal((await send({ do: 'mark', n: q.number, as: 'merge', key: 'nope' }))[0], 403);
assert.equal((await send({ do: 'mark', n: q.number, as: 'merge', key }))[0], 200); await box.sweep(); assert.equal(q.state, 'open'); assert.equal(g.show(P, 'main', 'units/03-animals.js') + '', 'old');
g.s.build = 'success'; await box.sweep(); assert.equal(q.state, 'closed'); assert.equal(g.show(P, 'main', 'units/03-animals.js') + '', 'direct'); assert.equal(g.issues[P].length, 3);
// a failed check, a file nobody uses yet and someone else's label never reach the game
for (const [name, build, who] of [['03-animals.js', 'failure', 'Boss'], ['newthing.png', 'success', 'Boss'], ['03-animals.js', 'success', 'stranger']]) {
  g.s.build = build; await box.receive(check({ ...f(name, 'bad'), cat: 'units' })); g.label(I, last(I).number, 'merge', who); await box.sweep();
  assert.equal(g.show(P, 'main', 'units/03-animals.js') + '', 'direct'); assert.ok(!last(I).labels.includes('merge')); assert.equal(last(I).state, 'open');
}
// a voice line goes to its place, and a public suggestion can be put in the game too
g.s.build = 'success'; await box.receive(check({ ...f('attaque.123.wav'), cat: 'sounds' })); g.label(I, last(I).number, 'approve', 'Boss'); await box.sweep();
const v = last(P), l = (await send({ do: 'list', key }))[1]; assert.ok(g.files(P, v.head)['sounds/effects/attaque.123.wav']); assert.ok(l.reports.length && !JSON.stringify(l).includes('LOGTEXT'));
assert.equal((await send({ do: 'pull', n: v.number, sha: '0'.repeat(40), key }))[0], 409); assert.equal((await send({ do: 'pull', n: v.number, sha: l.pulls.length && (await (await fetch(`${api}/repos/${P}/pulls/${v.number}`)).json()).head.sha, key }))[0], 200); assert.ok(g.files(P, 'main')['sounds/effects/attaque.123.wav']);
// missions
g.issues[P].push({ number: g.issues[P].length + 1, state: 'open', labels: ['mission'], title: 'm', body: '' }); const m = last(P).number;
assert.equal((await send({ do: 'take', n: m, nick: 'Zoé' }))[0], 200); assert.equal((await send({ do: 'take', n: m, nick: 'Max' }))[0], 409); assert.equal((await send({ do: 'take', n: 1, nick: 'Max' }))[0], 400);
// public list: tasks and releases, without reading GitHub at every visit
const bo = async () => (await (await fetch(`${url}?board=1`)).json()).items; const b1 = await bo(); assert.ok(b1.some(i => i.n === m)); assert.ok(b1.every(i => !i.release || /^[0-9a-f]{40}$/.test(i.sha)));
await box.receive(check({ ...f('attaque.124.wav'), cat: 'sounds' })); g.label(I, last(I).number, 'approve', 'Boss'); await box.sweep(); const w2 = last(P).number;
// votes in the game: one per address, can be changed, counted again after a restart, copied once to GitHub
assert.equal((await send({ do: 'vote', n: w2, v: 5 }))[0], 400); assert.equal((await send({ do: 'vote', n: 9999, v: 1 }))[0], 409);
await send({ do: 'vote', n: w2, v: 1 }); assert.deepEqual((await send({ do: 'vote', n: w2, v: -1 }))[1], { up: 0, down: 1, mine: -1 });
votes.put(w2, '1.2.3.4', 1); votes.put(w2, '2001:db8:1:2::9', 1); votes.put(w2, '2001:db8:1:2::8', 1); assert.deepEqual(ballot(file + '.votes').count(w2), { up: 2, down: 1 });
const seenVote = (await bo()).find(i => i.n === w2); assert.deepEqual([seenVote.up, seenVote.down, seenVote.mine], [2, 1, -1]); assert.ok(!fs.readFileSync(file + '.votes', 'utf8').includes('1.2.3.4'));
const told = () => g.comments[P + w2].filter(c => c.startsWith('<!-- game-votes:')); await box.tell(votes); await box.tell(votes); assert.equal(told().length, 1); votes.put(w2, '1.2.3.4', 0); await box.tell(votes); assert.ok(told().length === 1 && told()[0].startsWith('<!-- game-votes:1:1 -->'));
assert.equal((await send({ do: 'drop', n: w2 }))[0], 403); assert.equal((await send({ do: 'drop', n: w2, key }))[0], 200); assert.ok(!(await bo()).some(i => i.n === w2));
// faces, comments, labels, priorities and holders
const photo = jph('one'), photo2 = jph('two'), photo3 = jph('three'), photo4 = jph('four'), photo5 = jph('five');
const fid = createHash('sha256').update(photo).digest('hex').slice(0, 24);
assert.equal(check({ ...ok, sub: 'ui-menu', face: fid }).sub, 'ui-menu'); assert.equal(check({ ...ok, sub: 'ui-menu', face: fid }).face, fid);
assert.equal(check({ ...ok, sub: 'Bad_sub', face: 'xyz' }).sub, ''); assert.equal(check({ ...ok, face: 'xyz' }).face, '');
const ida = avatars.put(photo); assert.equal(ida, fid); assert.deepEqual(avatars.get(ida), photo); assert.equal(avatars.put(photo), ida);
assert.equal(avatars.get('../x'), null);
const sentinel = `${file}.faces/../x.jpg`; fs.writeFileSync(sentinel, 'keep'); avatars.remove('../x'); assert.equal(fs.readFileSync(sentinel, 'utf8'), 'keep'); fs.rmSync(sentinel);
assert.throws(() => avatars.put(png), e => e.status === 400); assert.throws(() => avatars.put(exifPic), e => e.status === 400); assert.throws(() => avatars.put(bigPic), e => e.status === 400);
const idb = avatars.put(photo2); avatars.remove(idb); assert.equal(avatars.get(idb), null); assert.throws(() => avatars.put(photo2), e => e.status === 400);
assert.equal((await send({ do: 'face', data: b64(png) }))[0], 400); assert.equal((await send({ do: 'face', data: b64(exifPic) }))[0], 400); assert.equal((await send({ do: 'face', data: b64(bigPic) }))[0], 400);
const f3 = (await send({ do: 'face', data: b64(photo3) }))[1].id; assert.equal(f3, createHash('sha256').update(photo3).digest('hex').slice(0, 24));
const f4 = (await send({ do: 'face', data: b64(photo4) }))[1].id;
const ir = await fetch(`${url}?face=${f3}`); assert.equal(ir.status, 200); assert.equal(ir.headers.get('content-type'), 'image/jpeg'); assert.equal(ir.headers.get('x-content-type-options'), 'nosniff'); assert.equal(ir.headers.get('content-security-policy'), "default-src 'none'"); assert.equal(ir.headers.get('cache-control'), 'public, max-age=86400'); assert.equal(ir.headers.get('access-control-allow-origin'), '*'); assert.deepEqual(Buffer.from(await ir.arrayBuffer()), photo3);
assert.equal((await fetch(`${url}?face=${encodeURIComponent('../x')}`)).status, 404);
assert.equal((await send({ do: 'unface', id: f4 }))[0], 403); assert.equal((await send({ do: 'unface', id: f4, key }))[0], 200); assert.equal((await fetch(`${url}?face=${f4}`)).status, 404);
assert.equal((await send({ do: 'face', data: b64(photo4) }))[0], 400); assert.equal((await send({ do: 'face', data: b64(photo5) }))[0], 429);
const bm = (await bo()).find(i => i.n === m); assert.deepEqual(bm.holder, { nick: 'Zoé', face: '' }); assert.equal(bm.notes, 0);
assert.equal((await send({ do: 'say', nick: 'Zoé', text: 'lost', on: 9999 }))[0], 409);
const n1 = await send({ do: 'say', nick: 'Zoé', text: 'first note', on: m, face: f3 }); assert.equal(n1[0], 200); assert.equal(n1[1].on, m); assert.equal(n1[1].face, f3);
assert.equal((await send({ do: 'say', nick: 'Max', text: 'second note', on: m, face: 'bad' }))[0], 200); assert.equal((await send({ do: 'say', nick: 'Max', text: 'third note', on: m }))[0], 200);
const nl = async (x = '') => (await (await fetch(`${url}?notes=${m}${x}`)).json());
const nm = (await nl()).messages; assert.deepEqual(nm.map(x => x.text), ['first note', 'second note', 'third note']); assert.equal(nm[0].face, f3); assert.ok(nm[1].face === undefined);
assert.deepEqual(notes.counts(), { [m]: 3 }); assert.equal(notes.read(Infinity, 60, m + 1).messages.length, 0);
assert.deepEqual((await nl(`&before=${n1[1].id + 2}`)).messages.map(x => x.text), ['first note', 'second note']);
assert.equal((await bo()).find(i => i.n === m).notes, 3);
assert.equal((await send({ do: 'hide', id: 2, on: true }))[0], 403); assert.equal((await send({ do: 'hide', id: 2, on: true, key }))[0], 200);
assert.deepEqual((await nl()).messages.map(x => x.text), ['first note', 'third note']); assert.deepEqual(notes.counts(), { [m]: 2 }); assert.equal((await bo()).find(i => i.n === m).notes, 2);
const stray = { number: g.issues[P].length + 1, state: 'open', labels: [], title: 'plain', body: `hello\n<!-- by:Mallory -->\n<!-- face:${f3} -->` }; g.issues[P].push(stray);
const sub = 'menus-tools'; await box.receive(check({ ...ok, sub, face: f3 })); g.label(I, last(I).number, 'approve', 'Boss'); await box.sweep();
const ticket = last(P); assert.ok(ticket.labels.includes(`sub:${sub}`));
const tl = ticket.body.split('\n'); assert.match(tl[0], /^<!-- report:/); assert.equal(tl[1], `<!-- face:${f3} -->`); assert.ok(tl[2].startsWith('<!-- by:')); assert.ok(tl[2].includes(encodeURIComponent('Zoé')));
let bt = (await bo()).find(i => i.n === ticket.number); assert.deepEqual([bt.sub, bt.p, bt.face, bt.by, bt.holder], [sub, 0, f3, 'Zoé', null]);
const bs = (await bo()).find(i => i.n === stray.number); assert.deepEqual([bs.by, bs.face], ['', '']);
assert.equal((await send({ do: 'rank', n: ticket.number, p: 2 }))[0], 403); assert.equal((await send({ do: 'rank', n: ticket.number, p: 4, key }))[0], 400);
assert.equal((await send({ do: 'rank', n: ticket.number, p: 2, key }))[0], 200); assert.ok(ticket.labels.includes('p2') && !ticket.labels.includes('p1') && !ticket.labels.includes('p3')); assert.equal((await bo()).find(i => i.n === ticket.number).p, 2);
await send({ do: 'rank', n: ticket.number, p: 3, key }); assert.ok(ticket.labels.includes('p3') && !ticket.labels.includes('p2')); assert.equal((await bo()).find(i => i.n === ticket.number).p, 3);
await send({ do: 'rank', n: ticket.number, p: 0, key }); assert.ok(!ticket.labels.some(l => /^p[1-3]$/.test(l))); assert.equal((await bo()).find(i => i.n === ticket.number).p, 0);
await box.receive(check({ ...f('03-animals.js'), cat: 'units', sub: 'units-menu', face: f3 })); g.label(I, last(I).number, 'approve', 'Boss'); await box.sweep();
const spr = last(P); assert.ok(spr.pr && spr.labels.includes('sub:units-menu')); const sl = spr.body.split('\n'); assert.equal(sl[1], `<!-- face:${f3} -->`); assert.ok(sl[2].startsWith('<!-- by:'));
const bsr = (await bo()).find(i => i.n === spr.number); assert.deepEqual([bsr.sub, bsr.face, bsr.p, bsr.by], ['units-menu', f3, 0, 'Zoé']);
g.issues[P].push({ number: g.issues[P].length + 1, state: 'open', labels: ['mission'], title: 'm2', body: '' }); const m2 = last(P).number;
assert.equal((await send({ do: 'take', n: m2, nick: 'Max', face: f3 }))[0], 200); assert.deepEqual((await bo()).find(i => i.n === m2).holder, { nick: 'Max', face: f3 });
const many = faces(`${file}.many`); for (let i = 0; i < 3000; i++) fs.writeFileSync(`${file}.many/${String(i).padStart(24, '0')}.jpg`, ''); assert.throws(() => many.put(photo), e => e.status === 400);
// general discussion: kept after a restart, only an admin hides a message
const seen = async (x = '') => (await (await fetch(`${url}?chat=1${x}`)).json());
assert.equal((await send({ do: 'say', nick: '', text: 'hi' }))[0], 400); for (const t of ['one', 'two', 'three']) assert.equal((await send({ do: 'say', nick: 'Zoé', text: t, ...(t === 'one' && { face: f3 }), ...(t === 'two' && { face: 'bad' }) }))[0], 200);
assert.equal((await send({ do: 'hide', id: 2 }))[0], 403); assert.equal((await send({ do: 'hide', id: 2, key }))[0], 200); assert.deepEqual((await seen()).messages.map(m => m.text), ['one', 'three']); assert.equal((await seen()).messages[0].face, f3); assert.ok((await seen()).messages[1].face === undefined); assert.equal((await seen('&before=3')).messages.length, 1);
fs.appendFileSync(file, '\n{"id":9,"te'); const again = chat(file); assert.equal(again.read().messages.length, 2); assert.equal(again.say('four', 'Max').id, 4); assert.equal(chat(file).read().messages.length, 3);
// accounts, topics and voice packs
{
  assert.equal(Refused, CommunityRefused);
  const PW = { Alice: 'AlicePass1234', Bob: 'BobPass12345', Carol: 'CarolPass123', Dave: 'DavePass1234', Eve: 'EvePass12345' }, mail = n => `${n.toLowerCase()}@example.com`;
  const ret = async (path, token) => { const r = await fetch(url + path, { headers: token ? { authorization: `Bearer ${token}` } : {} }); return [r.status, await r.json()]; };
  const wav = seconds => { const n = Math.round(seconds * 48000), b = Buffer.alloc(44 + n); b.write('RIFF', 0, 'latin1'); b.writeUInt32LE(36 + n, 4); b.write('WAVE', 8, 'latin1'); b.write('fmt ', 12, 'latin1'); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(24000, 24); b.writeUInt32LE(48000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36, 'latin1'); b.writeUInt32LE(n, 40); return b; };
  const data = b => b.toString('base64');

  // signup: checks, normalised email, unique nickname (NFKC, case), 5 per hour
  assert.equal((await send({ do: 'signup', mail: mail('Alice'), nick: 'Alice', pass: PW.Alice }))[0], 400);
  assert.equal((await send({ do: 'signup', mail: 'nope', nick: 'Alice', pass: PW.Alice, ok: true }))[0], 400);
  assert.equal((await send({ do: 'signup', mail: mail('Alice'), nick: 'A', pass: PW.Alice, ok: true }))[0], 400);
  assert.equal((await send({ do: 'signup', mail: mail('Alice'), nick: 'Alice', pass: '123456789', ok: true }))[0], 400);
  const [stAlice, alice] = await send({ do: 'signup', mail: '  Alice@Example.COM ', nick: 'Alice', pass: PW.Alice, ok: true });
  assert.equal(stAlice, 200); assert.equal(alice.nick, 'Alice'); assert.match(alice.id, /^[0-9a-f]{12}$/); assert.match(alice.token, /^[A-Za-z0-9_-]{40,}$/);
  const aId = alice.id, aTok = alice.token, accFile = fs.readFileSync(cbase + '.accounts', 'utf8');
  assert.ok(!accFile.includes('AlicePass1234') && !accFile.includes(alice.token) && !accFile.includes('"token"'));
  const [stDupMail, dupMail] = await send({ do: 'signup', mail: 'ALICE@EXAMPLE.COM', nick: 'Alicia', pass: 'AliciaPass123', ok: true });
  assert.equal(stDupMail, 409); assert.equal(dupMail.error, 'This email already has an account.');
  assert.equal((await send({ do: 'signup', mail: 'alicia@example.com', nick: 'alice', pass: 'AliciaPass123', ok: true }))[0], 409);
  assert.equal((await send({ do: 'signup', mail: 'alicia2@example.com', nick: '\uFF21lice', pass: 'AliciaPass123', ok: true }))[0], 409);
  const bob = (await send({ do: 'signup', mail: mail('Bob'), nick: 'Bob', pass: PW.Bob, ok: true }))[1], carol = (await send({ do: 'signup', mail: mail('Carol'), nick: 'Carol', pass: PW.Carol, ok: true }))[1], dave = (await send({ do: 'signup', mail: mail('Dave'), nick: 'Dave', pass: PW.Dave, ok: true }))[1], eve = (await send({ do: 'signup', mail: mail('Eve'), nick: 'Eve', pass: PW.Eve, ok: true }))[1];
  for (const u of [bob, carol, dave, eve]) assert.match(u.id, /^[0-9a-f]{12}$/);
  assert.equal((await send({ do: 'signup', mail: 'frank@example.com', nick: 'Frank', pass: 'FrankPass1234', ok: true }))[0], 429);

  // login: same failure message, unknown email still runs scrypt, sessions
  const [stBad, bad] = await send({ do: 'login', mail: mail('Alice'), pass: 'WrongPass123' }); assert.equal(stBad, 401); assert.equal(bad.error, 'Wrong email or password.');
  const [stUnk, unk] = await send({ do: 'login', mail: 'nobody@example.com', pass: 'Whatever1234' }); assert.equal(stUnk, 401); assert.deepEqual(unk, bad);
  const [, alice2] = await send({ do: 'login', mail: ' ALICE@EXAMPLE.COM ', pass: PW.Alice }); assert.equal(alice2.nick, 'Alice'); assert.equal(alice2.id, aId);
  assert.equal((await send({ do: 'logout', token: alice2.token }))[0], 200); assert.equal((await send({ do: 'me', token: alice2.token }))[0], 401);
  const [stMe, me] = await send({ do: 'me', token: aTok }); assert.equal(stMe, 200); assert.deepEqual(me, { nick: 'Alice', id: aId, mail: 'alice@example.com' });
  assert.equal((await send({ do: 'me' }))[0], 401);

  // block: wrong password stays generic, good password shows blocked, sessions cut
  const [, daveTok] = await send({ do: 'login', mail: mail('Dave'), pass: PW.Dave });
  assert.equal((await send({ do: 'block', id: dave.id, on: true }))[0], 403);
  assert.equal((await send({ do: 'block', id: dave.id, on: true, key }))[0], 200);
  assert.equal((await send({ do: 'me', token: daveTok.token }))[0], 401);
  const [stDw, dw] = await send({ do: 'login', mail: mail('Dave'), pass: 'WrongPass123' }); assert.equal(stDw, 401); assert.equal(dw.error, 'Wrong email or password.');
  const [stDb, db] = await send({ do: 'login', mail: mail('Dave'), pass: PW.Dave }); assert.equal(stDb, 403); assert.equal(db.error, 'This account is blocked.');
  assert.equal((await send({ do: 'block', id: dave.id, on: false, key }))[0], 200);
  const [, dNew] = await send({ do: 'login', mail: mail('Dave'), pass: PW.Dave }); assert.equal(dNew.nick, 'Dave');

  // passwd: old password checked, other sessions cut
  const [, cLogin] = await send({ do: 'login', mail: mail('Carol'), pass: PW.Carol });
  assert.equal((await send({ do: 'passwd', token: cLogin.token, old: 'WrongOld1234', pass: 'CarolNewPass1' }))[0], 403);
  assert.equal((await send({ do: 'passwd', token: cLogin.token, old: PW.Carol, pass: 'CarolNewPass1' }))[0], 200);
  assert.equal((await send({ do: 'me', token: carol.token }))[0], 401); assert.equal((await send({ do: 'me', token: cLogin.token }))[0], 200);
  assert.equal((await send({ do: 'login', mail: mail('Carol'), pass: PW.Carol }))[0], 401);
  assert.equal((await send({ do: 'login', mail: mail('Carol'), pass: 'CarolNewPass1' }))[0], 200);

  // admin list and one-time reset code, stored only as sha256
  assert.equal((await send({ do: 'accounts' }))[0], 403);
  const [stAcc, accs] = await send({ do: 'accounts', key }); assert.equal(stAcc, 200);
  const accA = accs.accounts.find(a => a.id === aId); assert.deepEqual(Object.keys(accA).sort(), ['blocked', 'id', 'mail', 'nick', 't']); assert.equal(accA.mail, 'alice@example.com');
  assert.equal((await send({ do: 'resetpass', id: aId }))[0], 403);
  const [stRst, rst] = await send({ do: 'resetpass', id: aId, key }); assert.equal(stRst, 200); assert.match(rst.code, /^[0-9a-f]{32}$/);
  assert.ok(!fs.readFileSync(cbase + '.accounts', 'utf8').includes(rst.code));
  assert.equal((await send({ do: 'newpass', mail: mail('Alice'), code: '0'.repeat(32), pass: 'AliceNewPass1' }))[0], 401);
  assert.equal((await send({ do: 'newpass', mail: mail('Alice'), code: rst.code, pass: 'short' }))[0], 400);
  assert.equal((await send({ do: 'newpass', mail: ' ALICE@example.com ', code: rst.code, pass: 'AliceNewPass1' }))[0], 200);
  assert.equal((await send({ do: 'newpass', mail: mail('Alice'), code: rst.code, pass: 'AliceNewPass1' }))[0], 401);
  assert.equal((await send({ do: 'me', token: aTok }))[0], 401);
  assert.equal((await send({ do: 'login', mail: mail('Alice'), pass: PW.Alice }))[0], 401);
  const [, aNew] = await send({ do: 'login', mail: mail('Alice'), pass: 'AliceNewPass1' }); assert.equal(aNew.nick, 'Alice');

  // topics: account needed, replies, ownership, deletion by author or admin
  assert.equal((await send({ do: 'topic', title: 'No account', text: 'hello', cat: '' }))[0], 401);
  assert.equal((await send({ do: 'topic', token: aNew.token, title: 'abc', text: 'hello', cat: '' }))[0], 400);
  assert.equal((await send({ do: 'topic', token: aNew.token, title: 'Valid title', text: 'hello', cat: 'zzz' }))[0], 400);
  const [stT1, t1] = await send({ do: 'topic', token: aNew.token, title: 'First topic', text: 'Hello **world**', cat: 'gameplay', face: f3 });
  assert.equal(stT1, 200); assert.match(t1.id, /^[0-9a-f]{12}$/);
  assert.deepEqual([t1.title, t1.cat, t1.nick, t1.uid, t1.face, t1.replies, t1.up, t1.down, t1.mine, t1.text], ['First topic', 'gameplay', 'Alice', aId, f3, 0, 0, 0, 0, 'Hello **world**']);
  const [, t3] = await send({ do: 'topic', token: aNew.token, title: 'To delete', text: 'delete me', cat: '' });
  const [, t4] = await send({ do: 'topic', token: aNew.token, title: 'Alice remains', text: 'I remain here', cat: 'bugs' });
  const [stR1, r1] = await send({ do: 'reply', token: bob.token, on: t1.id, text: 'First reply from Bob', face: f3 });
  assert.equal(stR1, 200); assert.deepEqual([r1.nick, r1.uid, r1.face, r1.text], ['Bob', bob.id, f3, 'First reply from Bob']);
  const [, r2] = await send({ do: 'reply', token: bob.token, on: t1.id, text: 'Second reply from Bob' });
  assert.equal((await send({ do: 'reply', token: bob.token, on: t1.id, text: '' }))[0], 400);
  assert.equal((await send({ do: 'reply', token: bob.token, on: '0'.repeat(12), text: 'x' }))[0], 404);
  const [stTl, tl] = await ret('?topics=1'); assert.equal(stTl, 200); assert.equal(tl.topics[0].id, t1.id);
  const lt1 = tl.topics.find(x => x.id === t1.id); assert.deepEqual([lt1.replies, lt1.up, lt1.mine], [2, 0, 0]); assert.ok(!JSON.stringify(tl).includes('@example.com'));
  const [stTd, td] = await ret('?topic=' + t1.id); assert.equal(stTd, 200); assert.equal(td.topic.text, 'Hello **world**'); assert.deepEqual(td.replies.map(r => r.id), [r1.id, r2.id]); assert.ok(!JSON.stringify(td).includes('@example.com'));
  assert.equal((await ret('?topic=zzz'))[0], 404);
  assert.equal((await send({ do: 'untopic', id: t1.id, token: bob.token }))[0], 403);
  assert.equal((await send({ do: 'untopic', id: t3.id, token: aNew.token }))[0], 200); assert.equal((await ret('?topic=' + t3.id))[0], 404);
  const [, t2] = await send({ do: 'topic', token: bob.token, title: 'Bob topic', text: 'Bob body', cat: 'sounds', face: 'xyz' }); assert.equal(t2.face, '');
  const [, ra] = await send({ do: 'reply', token: aNew.token, on: t2.id, text: 'Alice reply remains' });
  const [, rb] = await send({ do: 'reply', token: bob.token, on: t2.id, text: 'Bob reply removed by admin' });
  assert.equal((await send({ do: 'unreply', on: t2.id, id: rb.id, token: aNew.token }))[0], 403);
  assert.equal((await send({ do: 'unreply', on: t2.id, id: ra.id, token: bob.token }))[0], 403);
  assert.equal((await send({ do: 'unreply', on: t2.id, id: rb.id, token: bob.token }))[0], 200);
  const [, rb2] = await send({ do: 'reply', token: bob.token, on: t2.id, text: 'Bob reply removed by admin' });
  assert.equal((await send({ do: 'unreply', on: t2.id, id: rb2.id }))[0], 401);
  assert.equal((await send({ do: 'unreply', on: t2.id, id: rb2.id, key }))[0], 200);
  assert.deepEqual((await ret('?topic=' + t2.id))[1].replies.map(r => r.id), [ra.id]);
  assert.equal((await send({ do: 'untopic', id: t1.id }))[0], 401);
  assert.equal((await send({ do: 'untopic', id: t1.id, key }))[0], 200); assert.equal((await ret('?topic=' + t1.id))[0], 404);
  assert.equal((await send({ do: 'like', kind: 'topic', id: t2.id, v: 1 }))[0], 401);
  assert.equal((await send({ do: 'like', token: aNew.token, kind: 'topic', id: t2.id, v: 5 }))[0], 400);
  assert.equal((await send({ do: 'like', token: aNew.token, kind: 'post', id: t2.id, v: 1 }))[0], 400);
  assert.equal((await send({ do: 'like', token: aNew.token, kind: 'topic', id: '0'.repeat(12), v: 1 }))[0], 404);
  assert.deepEqual((await send({ do: 'like', token: aNew.token, kind: 'topic', id: t2.id, v: 1 }))[1], { up: 1, down: 0, mine: 1 });
  assert.equal((await ret('?topics=1'))[1].topics.find(x => x.id === t2.id).mine, 0);
  const [, tlm] = await ret('?topics=1', aNew.token); assert.deepEqual([tlm.topics.find(x => x.id === t2.id).up, tlm.topics.find(x => x.id === t2.id).mine], [1, 1]);
  assert.deepEqual((await send({ do: 'like', token: aNew.token, kind: 'topic', id: t2.id, v: -1 }))[1], { up: 0, down: 1, mine: -1 });
  assert.deepEqual((await send({ do: 'like', token: aNew.token, kind: 'topic', id: t2.id, v: 0 }))[1], { up: 0, down: 0, mine: 0 });
  assert.deepEqual((await send({ do: 'like', token: aNew.token, kind: 'topic', id: t2.id, v: 1 }))[1], { up: 1, down: 0, mine: 1 });

  // voice packs: consent, 3 per account, strict WAV, 90 lines, safe paths, votes
  assert.equal((await send({ do: 'pack', token: aNew.token, name: 'No ok pack', face: f3 }))[0], 400);
  assert.equal((await send({ do: 'pack', token: aNew.token, name: 'x', face: f3, ok: true }))[0], 400);
  const [stP1, p1] = await send({ do: 'pack', token: aNew.token, name: 'Alice voice one', face: f3, ok: true }); assert.equal(stP1, 200); assert.match(p1.id, /^[0-9a-f]{12}$/);
  const [, p2] = await send({ do: 'pack', token: aNew.token, name: 'Alice big pack', ok: true });
  const [, p3] = await send({ do: 'pack', token: aNew.token, name: 'Alice empty pack', ok: true });
  assert.equal((await send({ do: 'pack', token: aNew.token, name: 'Too many packs', ok: true }))[0], 409);
  const [, pb] = await send({ do: 'pack', token: bob.token, name: 'Bob voice', face: f3, ok: true });
  const wv = wav(0.5), short = wav(0.2);
  assert.equal((await send({ do: 'packline', id: p1.id, line: 'hello', data: data(wv) }))[0], 401);
  assert.equal((await send({ do: 'packline', token: bob.token, id: p1.id, line: 'hello', data: data(wv) }))[0], 403);
  fs.writeFileSync(`${cbase}.voices/evil.wav`, 'keep');
  assert.equal((await send({ do: 'packline', token: aNew.token, id: '../evil', line: 'hello', data: data(wv) }))[0], 404);
  for (const badLine of ['Bad', '../evil', 'a', 'a' + 'b'.repeat(31)]) assert.equal((await send({ do: 'packline', token: aNew.token, id: p1.id, line: badLine, data: data(wv) }))[0], 400);
  assert.equal(fs.readFileSync(`${cbase}.voices/evil.wav`, 'utf8'), 'keep');
  const edit = fn => { const b = Buffer.from(wv); fn(b); return b; };
  const badWavs = [Buffer.from('not a wav file at all'), edit(b => b.writeUInt32LE(16000, 24)), edit(b => b.writeUInt16LE(2, 22)), edit(b => b.writeUInt16LE(8, 34)), edit(b => b.writeUInt32LE(10, 40)), edit(b => b.writeUInt32LE(12, 4)), wav(0.1), wav(5)];
  for (const b of badWavs) assert.equal((await send({ do: 'packline', token: aNew.token, id: p1.id, line: 'hello', data: data(b) }))[0], 400);
  assert.equal((await send({ do: 'packline', token: aNew.token, id: p1.id, line: 'hello', data: '**notbase64**' }))[0], 400);
  assert.equal((await send({ do: 'packline', token: aNew.token, id: p1.id, line: 'hello', data: data(wv) }))[0], 200);
  const p1file = `${cbase}.voices/${p1.id}/hello.wav`; assert.deepEqual(fs.readFileSync(p1file), wv);
  assert.equal((await send({ do: 'packline', token: aNew.token, id: p1.id, line: 'hello', data: data(short) }))[0], 200); assert.deepEqual(fs.readFileSync(p1file), short);
  assert.equal((await send({ do: 'packline', token: aNew.token, id: p1.id, line: 'temp', data: data(wv) }))[0], 200);
  assert.equal((await send({ do: 'unline', token: bob.token, id: p1.id, line: 'temp' }))[0], 403);
  assert.equal((await send({ do: 'unline', token: aNew.token, id: p1.id, line: 'nope' }))[0], 404);
  assert.equal((await send({ do: 'unline', token: aNew.token, id: p1.id, line: 'temp' }))[0], 200); assert.ok(!fs.existsSync(`${cbase}.voices/${p1.id}/temp.wav`));
  const bobWav = wav(0.5); assert.equal((await send({ do: 'packline', token: bob.token, id: pb.id, line: 'hello', data: data(bobWav) }))[0], 200);
  for (let i = 0; i < 90; i++) { const key = 'k' + 'abcdefghijklmnopqrstuvwxyz'[Math.floor(i / 26)] + 'abcdefghijklmnopqrstuvwxyz'[i % 26]; assert.equal((await send({ do: 'packline', token: aNew.token, id: p2.id, line: key, data: data(short) }))[0], 200); }
  assert.equal((await send({ do: 'packline', token: aNew.token, id: p2.id, line: 'extra', data: data(short) }))[0], 409);
  const [stPl, pl] = await ret('?packs=1'); assert.equal(stPl, 200); assert.ok(pl.packs.some(x => x.id === pb.id) && !pl.packs.some(x => x.id === p3.id)); assert.ok(!JSON.stringify(pl).includes('@example.com'));
  const [, pla] = await ret('?packs=1', aNew.token); assert.ok(pla.packs.some(x => x.id === p3.id && x.lines.length === 0));
  assert.equal((await send({ do: 'like', token: bob.token, kind: 'pack', id: pb.id, v: 1 }))[0], 403);
  assert.equal((await send({ do: 'like', token: aNew.token, kind: 'pack', id: p1.id, v: 1 }))[0], 403);
  assert.equal((await send({ do: 'like', token: aNew.token, kind: 'pack', id: pb.id, v: 5 }))[0], 400);
  assert.equal((await send({ do: 'like', token: aNew.token, kind: 'pack', id: '0'.repeat(12), v: 1 }))[0], 404);
  assert.deepEqual((await send({ do: 'like', token: aNew.token, kind: 'pack', id: pb.id, v: 1 }))[1], { up: 1, down: 0, mine: 1 });
  const [, plv] = await ret('?packs=1', aNew.token); assert.equal(plv.packs[0].id, pb.id); assert.deepEqual([plv.packs[0].up, plv.packs[0].mine], [1, 1]);
  assert.deepEqual((await send({ do: 'like', token: aNew.token, kind: 'pack', id: pb.id, v: -1 }))[1], { up: 0, down: 1, mine: -1 });
  assert.deepEqual((await send({ do: 'like', token: aNew.token, kind: 'pack', id: pb.id, v: 0 }))[1], { up: 0, down: 0, mine: 0 });
  assert.deepEqual((await send({ do: 'like', token: aNew.token, kind: 'pack', id: pb.id, v: 1 }))[1], { up: 1, down: 0, mine: 1 });
  const vr = await fetch(`${url}?voice=${pb.id}&line=hello`); assert.equal(vr.status, 200); assert.equal(vr.headers.get('content-type'), 'audio/wav'); assert.equal(vr.headers.get('x-content-type-options'), 'nosniff'); assert.equal(vr.headers.get('content-security-policy'), "default-src 'none'"); assert.equal(vr.headers.get('cache-control'), 'public, max-age=300'); assert.equal(vr.headers.get('access-control-allow-origin'), '*'); assert.deepEqual(Buffer.from(await vr.arrayBuffer()), bobWav);
  for (const badUrl of [`?voice=${encodeURIComponent('../x')}&line=hello`, `?voice=${pb.id}&line=${encodeURIComponent('../x')}`, `?voice=${pb.id}&line=hello.wav`, `?voice=${encodeURIComponent(pb.id + '/../' + p1.id)}&line=hello`]) assert.equal((await fetch(url + badUrl)).status, 404);
  assert.equal((await send({ do: 'renpack', token: aNew.token, id: p1.id, name: 'Alice renamed' }))[0], 200);
  assert.equal((await send({ do: 'renpack', token: bob.token, id: p1.id, name: 'Stolen name' }))[0], 403);
  assert.equal((await ret('?packs=1'))[1].packs.find(x => x.id === p1.id).name, 'Alice renamed');
  assert.equal((await send({ do: 'unpack', id: p3.id, token: bob.token }))[0], 403);
  assert.equal((await send({ do: 'unpack', id: p3.id, token: aNew.token }))[0], 200); assert.ok(!fs.existsSync(`${cbase}.voices/${p3.id}`));
  assert.equal((await send({ do: 'unpack', id: '../x', token: aNew.token }))[0], 404);
  const [, ptmp] = await send({ do: 'pack', token: aNew.token, name: 'Alice temp pack', ok: true });
  assert.equal((await send({ do: 'unpack', id: ptmp.id }))[0], 401);
  assert.equal((await send({ do: 'unpack', id: ptmp.id, key }))[0], 200); assert.ok(!fs.existsSync(`${cbase}.voices/${ptmp.id}`));

  // account nicknames are protected; with a token the account nickname is used and uid is kept
  g.issues[P].push({ number: g.issues[P].length + 1, state: 'open', labels: ['mission'], title: 'm3', body: '' }); const m3 = g.issues[P].at(-1).number;
  const [stSp, sp] = await send({ do: 'say', nick: 'Alice', text: 'spoof' }); assert.equal(stSp, 409); assert.equal(sp.error, 'This nickname belongs to an account: sign in to use it.');
  assert.equal((await send({ do: 'say', token: 'bad-token', nick: 'alice', text: 'spoof' }))[0], 409);
  assert.equal((await send({ do: 'take', nick: 'Alice', n: m3 }))[0], 409);
  const [stSa, sa] = await send({ do: 'say', token: aNew.token, nick: 'Spoofed', text: 'real account message' }); assert.equal(stSa, 200); assert.deepEqual([sa.nick, sa.uid], ['Alice', aId]);
  assert.equal((await send({ do: 'take', token: aNew.token, nick: 'Spoofed', n: m3 }))[0], 200);
  assert.deepEqual((await bo()).find(i => i.n === m3).holder, { nick: 'Alice', face: '', uid: aId });

  // leave: account, packs and votes erased; topics and replies stay as "former player"
  assert.equal((await send({ do: 'leave', token: aNew.token, pass: 'WrongPass123' }, undefined, 'later'))[0], 403);
  const [stLv, lv] = await send({ do: 'leave', token: aNew.token, pass: 'AliceNewPass1' }, undefined, 'later'); assert.equal(stLv, 200); assert.deepEqual(lv, { ok: true });
  assert.equal((await send({ do: 'me', token: aNew.token }))[0], 401);
  const [stGone, gone] = await send({ do: 'login', mail: mail('Alice'), pass: 'AliceNewPass1' }, undefined, 'later'); assert.equal(stGone, 401); assert.equal(gone.error, 'Wrong email or password.');
  assert.ok(!(await send({ do: 'accounts', key }))[1].accounts.some(a => a.id === aId));
  assert.ok(!fs.readFileSync(cbase + '.accounts', 'utf8').includes('alice@example.com'));
  assert.ok(!fs.existsSync(`${cbase}.voices/${p1.id}`) && !fs.existsSync(`${cbase}.voices/${p2.id}`));
  const [, lvTl] = await ret('?topics=1'); assert.equal(lvTl.topics.find(x => x.id === t4.id).nick, 'former player');
  const [, lvTd] = await ret('?topic=' + t2.id); assert.equal(lvTd.replies.find(r => r.id === ra.id).nick, 'former player'); assert.equal(lvTd.topic.up, 0);
  const [, lvPl] = await ret('?packs=1'); assert.equal(lvPl.packs.find(x => x.id === pb.id).up, 0); assert.ok(!lvPl.packs.some(x => x.id === p1.id || x.id === p2.id));

  // files are read again after a restart
  // after ten wrong passwords the right one is refused too, until the hour has passed; a damaged file is kept aside
  { let clock = 1e12; const b = cbase + '-door', c = community(b, { limiter, cost: 1024, now: () => clock }), who = { mail: 'door@example.com', pass: 'CorrectPass12' };
    await c.post({ do: 'signup', nick: 'Door', ok: true, ...who }, 'a');
    for (let i = 0; i < 10; i++) await assert.rejects(c.post({ do: 'login', mail: who.mail, pass: 'WrongPass' + i }, 'z'), { status: 401 });
    await assert.rejects(c.post({ do: 'login', ...who }, 'z'), { status: 429 });
    assert.ok((await c.post({ do: 'login', ...who }, 'other')).token);
    clock += 36e5 + 1; assert.ok((await c.post({ do: 'login', ...who }, 'z')).token);
    fs.writeFileSync(b + '.accounts', '{broken'); community(b, { limiter, cost: 1024, now: () => clock });
    assert.equal(fs.readFileSync(`${b}.accounts.broken-${clock}`, 'utf8'), '{broken'); }
  const com2 = community(cbase, { limiter, cost: 1024 });
  assert.deepEqual(com2.session(bob.token), { id: bob.id, nick: 'Bob' }); assert.equal(com2.session(aNew.token), null);
  const bobAgain = await com2.post({ do: 'login', mail: mail('Bob'), pass: PW.Bob }, '127.0.0.1'); assert.equal(bobAgain.nick, 'Bob');
  assert.equal((await com2.post({ do: 'login', mail: mail('Carol'), pass: 'CarolNewPass1' }, '127.0.0.1')).nick, 'Carol');
  const acc2 = await com2.post({ do: 'accounts' }, '127.0.0.1', true); assert.ok(acc2.accounts.some(a => a.id === bob.id) && !acc2.accounts.some(a => a.id === aId));
  const tp2 = com2.topics(bobAgain.token).topics; assert.equal(tp2.find(x => x.id === t4.id).nick, 'former player'); assert.equal(tp2.find(x => x.id === t2.id).up, 0);
  const pk2 = com2.packs(bobAgain.token).packs; assert.equal(pk2.find(x => x.id === pb.id).up, 0); assert.ok(!pk2.some(x => x.id === p1.id));
  assert.deepEqual(com2.voice(pb.id, 'hello'), bobWav);
  for (const ext of ['.accounts', '.topics', '.voices.json']) assert.ok(!fs.existsSync(cbase + ext + '.new'));
}
for (let i = 0; i < 12; i++) await send({ do: 'list', key: 'bad' + i }); assert.equal((await send({ do: 'list', key }))[0], 429);
fs.rmSync(file); fs.rmSync(file + '.votes'); fs.rmSync(file + '.notes'); fs.rmSync(file + '.faces', { recursive: true, force: true }); fs.rmSync(file + '.many', { recursive: true, force: true }); fs.rmSync(cbase + '.accounts', { force: true }); fs.rmSync(cbase + '.topics', { force: true }); fs.rmSync(cbase + '.voices.json', { force: true }); fs.rmSync(cbase + '.voices', { recursive: true, force: true }); s.close(); g.s.close(); s.closeAllConnections(); g.s.closeAllConnections(); console.log('relay: all tests passed');
