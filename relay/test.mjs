import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fake } from './fake-github.mjs';
import fs from 'node:fs';
import os from 'node:os';
import { relay, server, limiter, check, chat, ballot } from './server.mjs';
const { lire } = createRequire(import.meta.url)('../.github/scripts/votes.js');
const I = 'me/inbox', P = 'me/game', g = fake(), api = await g.listen();
g.seed(I, { 'README.md': 'x' });
g.seed(P, { 'units/03-animals.js': 'old', 'build.mjs': 'b', '.github/workflows/x.yml': 'w', 'ui/README.md': '1', 'maps/README.md': '2', 'order.json': '[]', 'relay/server.mjs': 's' });
const box = relay({ inbox: I, pub: P, admins: ['Boss'], token: 'secret', api }), file = `${fs.mkdtempSync(`${os.tmpdir()}/ashes-`)}/chat.jsonl`, KEY = 'k'.repeat(20), room = chat(file), votes = ballot(file + '.votes'), s = server(box, { allow: limiter({ each: 6 }), room, votes, key: () => KEY });
await new Promise(ok => s.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${s.address().port}/`, b64 = t => Buffer.from(t).toString('base64'), jpg = Buffer.from([0xff, 0xd8, 1, 2, 3]).toString('base64');
const send = async (d, raw) => { const r = await fetch(url, { method: 'POST', body: raw ?? JSON.stringify(d) }); return [r.status, await r.json()]; };
const ok = { cat: 'bugs', what: 'My ram goes through @wall <img src=x> closes #3\n## Description', nick: 'Zoé', version: 'v16', log: 'LOGTEXT', shot: jpg };
const f = (name, t = 'new') => ({ ...ok, source: 'me, MIT', files: [{ name, data: b64(t) }] });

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
// general discussion: kept after a restart, only an admin hides a message
const seen = async (x = '') => (await (await fetch(`${url}?chat=1${x}`)).json());
assert.equal((await send({ do: 'say', nick: '', text: 'hi' }))[0], 400); for (const t of ['one', 'two', 'three']) assert.equal((await send({ do: 'say', nick: 'Zoé', text: t }))[0], 200);
assert.equal((await send({ do: 'hide', id: 2 }))[0], 403); assert.equal((await send({ do: 'hide', id: 2, key }))[0], 200); assert.deepEqual((await seen()).messages.map(m => m.text), ['one', 'three']); assert.equal((await seen('&before=3')).messages.length, 1);
fs.appendFileSync(file, '\n{"id":9,"te'); const again = chat(file); assert.equal(again.read().messages.length, 2); assert.equal(again.say('four', 'Max').id, 4); assert.equal(chat(file).read().messages.length, 3);
for (let i = 0; i < 12; i++) await send({ do: 'list', key: 'bad' + i }); assert.equal((await send({ do: 'list', key }))[0], 429);
fs.rmSync(file); fs.rmSync(file + '.votes'); s.close(); g.s.close(); s.closeAllConnections(); g.s.closeAllConnections(); console.log('relay: all tests passed');
