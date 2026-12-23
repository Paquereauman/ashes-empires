// a vote lasts 3 days at most; it ends early, after 12 hours, once 5 people have voted and 3 in 4 agree
const JOURS = 3, TOT = 12 * 36e5, ASSEZ = 5, NET = .75, RESERVE = 3, CATS = ['bugs', 'gameplay', 'units', 'controls', 'movement', 'ai', 'maps', 'graphics', 'animations', 'sounds', 'ui', 'multiplayer', 'translations'];
const MARQUE = '<!-- ashes-robot:';

// one comment per topic, updated in place
async function dire(github, repo, numero, sujet, texte) {
  const tous = await github.paginate(github.rest.issues.listComments, { ...repo, issue_number: numero, per_page: 100 });
  const body = `${MARQUE}${sujet} -->\n${texte}`, deja = tous.find(c => c.user.type === 'Bot' && c.body.startsWith(`${MARQUE}${sujet} -->`));
  if (deja) { if (deja.body !== body) await github.rest.issues.updateComment({ ...repo, comment_id: deja.id, body }); }
  else await github.rest.issues.createComment({ ...repo, issue_number: numero, body });
}
const retirer = (github, repo, n, name) => github.rest.issues.removeLabel({ ...repo, issue_number: n, name }).catch(e => { if (e.status !== 404) throw e; });

function lire(corps) {
  corps = (corps || '').replace(/\r/g, '');
  const cats = [...corps.matchAll(/^- \[[xX]\].*<!-- cat:([a-z]+) -->/gm)].map(m => m[1]).filter(c => CATS.includes(c));
  const partie = t => { const m = new RegExp(`^## ${t}\\n([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`, 'm').exec(corps); return m ? m[1].replace(/<!--[\s\S]*?-->/g, '').trim() : ''; };
  const manque = [];
  if (cats.length !== 1) manque.push('exactly one category ticked');
  for (const t of ['Description', 'Why it helps', 'How to test']) if (partie(t).length < 10) manque.push(`"${t}"`);
  return { cat: cats[0], manque };
}

// Goes through every open suggestion: asks for what is missing, opens the vote, closes it.
// The state lives in the robot's own comment: <!-- end:date --> and <!-- sha:commit --> .
async function sweep({ github, context, now = Date.now() }) {
  const repo = context.repo;
  for (const pr of await github.paginate(github.rest.pulls.list, { ...repo, state: 'open', per_page: 100 }))
    await one(github, repo, pr, now).catch(e => { console.error(`#${pr.number}`, e); process.exitCode = 1; });
  await libere(github, repo, now).catch(e => { console.error('tasks', e); process.exitCode = 1; });
}

// a task taken and left alone for 3 days goes back to everyone, unless a suggestion about it is open
async function libere(github, repo, now) {
  const prs = await github.paginate(github.rest.pulls.list, { ...repo, state: 'open', per_page: 100 });
  for (const i of await github.paginate(github.rest.issues.listForRepo, { ...repo, state: 'open', labels: 'taken', per_page: 100 })) {
    if (i.pull_request || prs.some(p => new RegExp(`(Task |#)${i.number}\\b`).test(`${p.title}\n${p.body}`))) continue;
    const l = await github.paginate(github.rest.issues.listComments, { ...repo, issue_number: i.number, per_page: 100 });
    const t = Math.max(...l.filter(c => c.author_association === 'OWNER').map(c => Date.parse((/^<!-- taken:(\S+) -->/.exec(c.body) || [])[1])).filter(Boolean), 0);
    if (now - t > RESERVE * 864e5) await retirer(github, repo, i.number, 'taken');
  }
}

async function one(github, repo, pr, now) {
  const n = pr.number, noms = pr.labels.map(l => l.name), sha = pr.head.sha;
  const label = (...labels) => github.rest.issues.addLabels({ ...repo, issue_number: n, labels });
  const coms = await github.paginate(github.rest.issues.listComments, { ...repo, issue_number: n, per_page: 100 });
  const lu = sujet => (coms.find(c => c.user.type === 'Bot' && c.body.startsWith(`${MARQUE}${sujet} -->`)) || { body: '' }).body;
  const etat = lu('etat'), fin = Date.parse((/<!-- end:(\S+) -->/.exec(etat) || [])[1]), vu = (/<!-- sha:(\w+) -->/.exec(etat) || [])[1];
  const suivi = (f, h) => `\n<!-- end:${new Date(f).toISOString()} -->\n<!-- sha:${h} -->`;

  if (vu && vu !== sha && !lu('modif').includes(sha.slice(0, 7))) {
    await label('changed-since-vote');
    await dire(github, repo, n, 'modif', `⚠️ The files have changed since the vote opened (now ${sha.slice(0, 7)}): please review them again before approving.`);
  }
  if (noms.includes('ready-for-review')) return;

  const { cat, manque } = lire(pr.body);
  if (manque.length) {
    if (noms.includes('vote')) await retirer(github, repo, n, 'vote');
    if (!noms.includes('needs-info')) await label('needs-info');
    return dire(github, repo, n, 'etat', `Missing: ${manque.join(', ')}. Edit your first message and the vote will open by itself, within an hour or so.`);
  }
  if (noms.includes('needs-info')) await retirer(github, repo, n, 'needs-info');
  for (const l of noms) if (l.startsWith('cat:') && l !== `cat:${cat}`) await retirer(github, repo, n, l);
  if (!noms.includes(`cat:${cat}`)) await label(`cat:${cat}`);

  // no vote on a version that does not build or crashes
  const w = (await github.rest.actions.listWorkflowRuns({ ...repo, workflow_id: 'build.yml', head_sha: sha, per_page: 20 })).data.workflow_runs[0], bon = w && w.status === 'completed' ? w.conclusion : 'wait';
  if (!noms.includes('vote') && bon !== 'success') return dire(github, repo, n, 'etat', bon === 'wait' ? '⏳ The automatic check is running. The vote opens as soon as it has passed.' : `❌ The automatic check failed: [see why](${w.html_url}). The vote opens once it is repaired.`);

  if (!noms.includes('vote') || !fin) {
    const f = now + JOURS * 864e5;
    await dire(github, repo, n, 'etat', `🗳️ **Vote open** until ${new Date(f).toISOString().slice(0, 16).replace('T', ' at ')} (UTC). It ends after 12 hours if 5 people have voted and 3 in 4 agree. Vote in the game (Contribute, Releases to test), or add 👍 or 👎 to the first message.${suivi(f, sha)}`);
    return label('vote');
  }
  const r = await github.paginate(github.rest.reactions.listForIssue, { ...repo, issue_number: n, per_page: 100 });
  // not the author, not bots, not people who added both
  // votes given in the game: the relay writes the total in a comment signed by the owner
  const jeu = (coms.filter(c => c.author_association === 'OWNER').map(c => /^<!-- game-votes:(\d+):(\d+) -->/.exec(c.body)).find(Boolean) || [0, 0, 0]).map(Number);
  const de = c => new Set(r.filter(x => x.content === c && x.user && x.user.type !== 'Bot' && x.user.id !== pr.user.id).map(x => x.user.id));
  const a = de('+1'), b = de('-1'), pour = [...a].filter(x => !b.has(x)).length + jeu[1], contre = [...b].filter(x => !a.has(x)).length + jeu[2], tot = pour + contre;
  if (now < fin && !(now > fin - JOURS * 864e5 + TOT && tot >= ASSEZ && Math.max(pour, contre) / tot >= NET)) return;
  await dire(github, repo, n, 'etat', `🗳️ **Vote closed**: ${tot ? `${Math.round(pour / tot * 100)}% in favour (${pour} 👍, ${contre} 👎)` : 'no votes'}. An admin will now decide.${suivi(fin, vu)}`);
  await label('ready-for-review');
  await retirer(github, repo, n, 'vote');
}

// where the built page goes: "." for the game, "trials/N" for a suggestion
async function target({ github, context, core }) {
  const repo = context.repo, poser = (dossier, action, numero) => { core.setOutput('folder', dossier); core.setOutput('action', action); if (numero) core.setOutput('number', numero); };
  const prs = await github.paginate(github.rest.pulls.list, { ...repo, state: 'open', per_page: 100 });
  core.setOutput('open', prs.map(p => p.number).join(' ')); // the trials of all other suggestions are removed
  const w = context.payload.workflow_run;
  if (!w || w.conclusion !== 'success') return;
  if (w.event === 'push') { if (w.head_branch === 'main' && w.head_repository.full_name === `${repo.owner}/${repo.repo}`) poser('.', 'publish'); return; }
  if (w.event !== 'pull_request') return;
  const pr = prs.find(p => p.head.sha === w.head_sha && p.head.repo && p.head.repo.id === w.head_repository.id);
  if (pr) poser(`trials/${pr.number}`, 'publish', pr.number);
}
const link = ({ github, context, numero }) => dire(github, context.repo, numero, 'essai', `🎮 **[Play this suggestion](https://${context.repo.owner.toLowerCase()}.github.io/${context.repo.repo}/trials/${numero}/)** (online one or two minutes after this message)`);
module.exports = { sweep, one, libere, target, link, lire };
