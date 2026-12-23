// The game sorted by part, as .zip files anyone can give to their AI: node parts.mjs [folder]
// parts.json says which files belong to which part; the first sub-part that matches wins.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
const out = process.argv[2] || 'dist/parts', parts = JSON.parse(fs.readFileSync('parts.json', 'utf8'));
const all = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' }).split('\n').filter(f => f && fs.existsSync(f) && fs.lstatSync(f).isFile());
const about = f => /(^|\/)(README|AGENTS)\.md$/.test(f), common = ['AGENTS.md', 'parts.json'];

// smallest zip that every system opens
function zip(files) {
  const body = [], index = []; let at = 0;
  for (const [name, data] of files) {
    const n = Buffer.from(name), z = zlib.deflateRawSync(data), h = Buffer.alloc(30), c = Buffer.alloc(46), crc = zlib.crc32(data);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6); h.writeUInt16LE(8, 8); h.writeUInt16LE(0x21, 12); h.writeUInt32LE(crc, 14); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); h.copy(c, 6, 4, 30); c.writeUInt32LE(at, 42);
    body.push(h, n, z); index.push(c, n); at += 30 + n.length + z.length;
  }
  const i = Buffer.concat(index), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(i.length, 12); e.writeUInt32LE(at, 16);
  return Buffer.concat([...body, i, e]);
}
const save = (name, start, files) => {
  const l = [...new Set([...common, ...files])].filter(f => all.includes(f)).map(f => [f, fs.readFileSync(f)]);
  const b = zip([['START-HERE.md', Buffer.from(start)], ...l]); fs.writeFileSync(path.join(out, name + '.zip'), b); return b.length;
};
const back = `## Send your work back

In the game: **Contribute**, choose the part, **Send a release**, and drop the changed files with the **same names**. They go back to the right place by themselves. No account needed. 10 files and 5 MB at most: one small idea per release is accepted faster.
`;
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const used = new Set(), sizes = {};
for (const [k, { sub }] of Object.entries(parts)) {
  const seen = new Set(), list = sub.map(([id, name, pre]) => { const l = all.filter(f => !about(f) && !seen.has(f) && pre.some(p => f.startsWith(p))); if (!l.length) throw new Error(`parts.json: nothing in ${k}/${id}`); l.forEach(f => { seen.add(f); used.add(f); }); return [id, name, l]; });
  const guide = all.filter(f => f === `${k}/README.md`), what = l => l.map(([, n, f]) => `- **${n}**: ${f.length > 6 ? `${f.length} files in \`${path.posix.dirname(f[0])}/\`` : f.map(x => `\`${x}\``).join(', ')}`).join('\n');
  const text = l => `# Ashes Empires: ${k}\n\nGive this whole folder to your AI and say what you want to improve. It must read \`AGENTS.md\` first.\n\n${what(l)}\n\nTo try your change you need the whole game: \`whole-game.zip\`, or the repository named in \`AGENTS.md\`.\n\n${back}`;
  sizes[k] = save(k, text(list), [...guide, ...list.flatMap(l => l[2])]);
  for (const l of list) sizes[`${k}-${l[0]}`] = save(`${k}-${l[0]}`, text([l]), [...guide, ...l[2]]);
}
const game = f => Object.keys(parts).includes(f.split('/')[0]) || f.startsWith('engine/'), lost = all.filter(f => game(f) && !about(f) && !used.has(f));
if (lost.length) throw new Error(`parts.json forgets: ${lost.join(', ')}`);
sizes['whole-game'] = save('whole-game', `# Ashes Empires, the whole game\n\n${Object.keys(parts).map(k => `- \`${k}/\``).join('\n')}\n\nEach part has its own folder and a README. Your AI must read \`AGENTS.md\` first.\n\n${back}`, all);
fs.writeFileSync(path.join(out, 'sizes.json'), JSON.stringify(sizes));
console.log(`${Object.keys(sizes).length} archives in ${out}, whole game ${(sizes['whole-game'] / 1048576).toFixed(1)} MB`);
