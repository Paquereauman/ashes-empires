import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fake } from './fake-github.mjs';
import { relay, server, limiter, check } from './server.mjs';
const { lire } = createRequire(import.meta.url)('../.github/scripts/votes.js');
const I = 'me/inbox', P = 'me/game', g = fake(), api = await g.listen();
g.seed(I, { 'README.md': 'x' });
g.seed(P, { 'units/03-animals.js': 'old', 'build.mjs': 'b', '.github/workflows/x.yml': 'w', 'ui/README.md': '1', 'maps/README.md': '2', 'order.json': '[]', 'relay/server.mjs': 's' });
const box = relay({ inbox: I, pub: P, admins: ['Boss'], token: 'secret', api }), s = server(box, { allow: limiter({ each: 6 }) });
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
s.close(); g.s.close(); s.closeAllConnections(); g.s.closeAllConnections(); console.log('relay: all tests passed');
