// Assembles the whole repository into a single playable file: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
const ici = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const p = (...a) => path.join(decodeURIComponent(ici), ...a), lire = f => fs.readFileSync(p(f), 'utf8').replace(/\r\n/g, '\n');
const b64 = f => fs.readFileSync(f).toString('base64');
const liste = d => fs.readdirSync(d, { withFileTypes: true }).filter(e => !e.name.startsWith('.') && !e.name.endsWith('.md'));

// images and models: one file per field, the rest in <name>.json
function modeles(dossier) {
  const o = {};
  for (const e of liste(p(dossier))) {
    if (!e.name.endsWith('.json')) continue;
    const nom = e.name.slice(0, -5), m = JSON.parse(fs.readFileSync(p(dossier, e.name), 'utf8'));
    for (const [champ, suf] of [['im', '.webp'], ['om', '.shadow.webp'], ['bin', '.bin']]) {
      const f = p(dossier, nom + suf);
      if (champ in m) m[champ] = m[champ] + b64(f);
    }
    o[nom] = m;
  }
  return o;
}
const simples = (dossier, pre = '') => Object.fromEntries(liste(p(dossier)).map(e => [e.name.replace(/\.[^.]+$/, ''), pre + b64(p(dossier, e.name))]));
// sounds: "epee.1.ogg, epee.2.ogg" are variants picked at random
function sons(dossier) {
  const o = {};
  const l = liste(p(dossier)).map(e => /^(.+)\.(\d+)\.[^.]+$/.exec(e.name)).filter(Boolean).sort((a, b) => a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : a[2] - b[2]);
  for (const m of l) (o[m[1]] ??= []).push(b64(p(dossier, m[0])));
  return o;
}
const assets = {
  son: sons('sounds/effects'), mus: sons('sounds/music'), ico: simples('graphics/icons'),
  spr: modeles('graphics/buildings-and-props'), uni: modeles('animations/units'), ter: simples('graphics/terrain'),
  acc: simples('graphics/home'),
  wasm: b64(p('engine/engine.wasm')),
};
let js = JSON.parse(lire('order.json')).map(lire).join('');
if (process.env.GITHUB_REPOSITORY) js = js.replace("const DEPOT='';", `const DEPOT=${JSON.stringify(process.env.GAME_REPO || process.env.GITHUB_REPOSITORY)};`);
// address of the relay that receives the reports sent from the game
const relais = process.env.GAME_RELAY ?? JSON.parse(lire('relay.json')).url;
js = js.replace("const COMMIT='';", `const COMMIT=${JSON.stringify(/^[0-9a-f]{40}$/.test(process.env.GITHUB_SHA || '') ? process.env.GITHUB_SHA : '')};`);
if (relais) js = js.replace("const RELAIS='';", () => `const RELAIS=${JSON.stringify(relais)};`);
js = js.replace(/"file:([\w\/.-]+)\.png"/g, (_, f) => JSON.stringify('data:image/png;base64,' + b64(p(f + '.png'))));
js = js.replace('const PARTS={};', () => `const PARTS=${JSON.stringify(JSON.parse(lire('parts.json')))};`);
new Function(js); // stops here if the code cannot be parsed
const page = lire('ui/page.html').replace('%%STYLE%%', () => lire('ui/style.css')).replace('%%ASSETS%%', () => JSON.stringify(assets)).replace('%%GAME%%', () => js);
fs.mkdirSync(p('dist'), { recursive: true });
fs.writeFileSync(p('dist/index.html'), page);
console.log(`dist/index.html: ${(page.length / 1048576).toFixed(1)} MB`);
