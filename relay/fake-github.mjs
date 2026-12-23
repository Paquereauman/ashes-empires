// A tiny GitHub in memory, for the tests: node relay/test.mjs
import http from 'node:http';
import { createHash } from 'node:crypto';
export function fake() {
  const obj = new Map(), refs = new Map(), issues = {}, events = {}, comments = {}, log = [];
  const put = (k, v) => { const sha = createHash('sha1').update(k + JSON.stringify(v)).digest('hex'); obj.set(sha, v); return sha; };
  const seed = (repo, files) => { const tree = {}; for (const [p, t] of Object.entries(files)) tree[p] = put('b', { content: Buffer.from(t).toString('base64') }); refs.set(`${repo}:main`, put('c', { tree: put('t', tree), parents: [] })); issues[repo] = []; };
  const files = (repo, b) => obj.get(obj.get(refs.get(`${repo}:${b}`)).tree);
  const show = (repo, b, p) => Buffer.from(obj.get(files(repo, b)[p]).content, 'base64');
  const s = http.createServer(async (q, r) => {
    let b = ''; for await (const c of q) b += c; b = b ? JSON.parse(b) : {};
    const u = new URL(q.url, 'http://x'), m = /^\/repos\/([^/]+\/[^/]+)\/(.*)$/.exec(decodeURIComponent(u.pathname)), repo = m[1], p = m[2], M = q.method;
    log.push(M + ' ' + repo + ' ' + p); const end = (st, o) => { r.writeHead(st, { 'content-type': 'application/json' }); r.end(st === 204 ? '' : JSON.stringify(o)); }; let x;
    if (p === 'git/blobs') return end(201, { sha: put('b', { content: b.content }) });
    if ((x = /^git\/blobs\/(.+)/.exec(p))) return end(200, obj.get(x[1]));
    if (p === 'git/trees') { const t = { ...(b.base_tree ? obj.get(b.base_tree) : {}) }; for (const f of b.tree) t[f.path] = f.sha; return end(201, { sha: put('t', t) }); }
    if ((x = /^git\/trees\/(.+)/.exec(p))) return end(200, { tree: Object.keys(obj.get(obj.get(x[1]).tree)).map(path => ({ path, type: 'blob' })) });
    if (p === 'git/commits') return end(201, { sha: put('c', { tree: b.tree, parents: b.parents, author: b.author, n: log.length }) });
    if ((x = /^git\/commits\/(.+)/.exec(p))) return end(200, { tree: { sha: obj.get(x[1]).tree } });
    if ((x = /^git\/ref\/heads\/(.+)/.exec(p))) { const h = refs.get(`${repo}:${x[1]}`); return h ? end(200, { object: { sha: h } }) : end(404, {}); }
    if (p === 'git/refs') { refs.set(`${repo}:${b.ref.slice(11)}`, b.sha); return end(201, {}); }
    if ((x = /^git\/refs\/heads\/(.+)/.exec(p))) { const k = `${repo}:${x[1]}`; if (!b.force && obj.get(b.sha).parents[0] !== refs.get(k)) return end(422, {}); refs.set(k, b.sha); return end(200, {}); }
    if ((x = /^contents\/(.+)/.exec(p))) { const t = files(repo, 'main'), d = x[1] + '/'; return end(200, Object.keys(t).filter(k => k.startsWith(d) && !k.slice(d.length).includes('/')).map(k => ({ name: k.slice(d.length), sha: t[k] }))); }
    if (M === 'POST' && p === 'issues' && s.breakNext) { s.breakNext--; return end(502, {}); }
    if (p === 'issues' || p === 'pulls') {
      if (M === 'GET') { const l = u.searchParams.get('labels'), st = u.searchParams.get('state'); return end(200, issues[repo].filter(i => (st === 'all' || i.state === st) && (!l || i.labels.includes(l)) && (p === 'issues' || i.pr)).map(i => i.pr ? (p === 'pulls' ? { ...i, head: { sha: refs.get(`${repo}:${i.head}`) } } : { ...i, pull_request: {} }) : i)); }
      const n = issues[repo].length + 1, i = { number: n, state: 'open', labels: b.labels || [], ...b, pr: p === 'pulls', html_url: `https://github.com/${repo}/${p}/${n}` }; issues[repo].push(i); return end(201, i);
    }
    if (/^compare\//.test(p)) return end(200, { behind_by: 0 });
    if (p === 'actions/runs') return end(200, { workflow_runs: s.build ? (u.searchParams.has('head_sha') ? [u.searchParams.get('head_sha')] : issues[repo].filter(i => i.pr).map(i => refs.get(`${repo}:${i.head}`))).map(head_sha => ({ name: 'Build', head_sha, status: 'completed', conclusion: s.build })) : [] });
    if ((x = /^pulls\/(\d+)\/files/.exec(p))) { const i = issues[repo][x[1] - 1], a = files(repo, i.head), m = files(repo, 'main'); return end(200, Object.keys(a).filter(k => a[k] !== m[k]).map(filename => ({ filename }))); }
    if ((x = /^pulls\/(\d+)\/merge/.exec(p))) { const i = issues[repo][x[1] - 1]; if (b.sha !== refs.get(`${repo}:${i.head}`)) return end(409, {}); refs.set(`${repo}:main`, b.sha); i.state = 'closed'; i.merged = true; return end(200, {}); }
    if ((x = /^pulls\/(\d+)$/.exec(p))) { const i = issues[repo][x[1] - 1]; if (M === 'PATCH') Object.assign(i, b); return end(200, { ...i, changed_files: 1, head: { sha: refs.get(`${repo}:${i.head}`) } }); }
    if ((x = /^issues\/(\d+)\/labels$/.exec(p))) { for (const l of b.labels) label(repo, +x[1], l, 'Boss'); return end(200, []); }
    if (M === 'GET' && (x = /^issues\/(\d+)$/.exec(p))) { const i = issues[repo][x[1] - 1]; return i ? end(200, i) : end(404, {}); }
    if ((x = /^issues\/(\d+)\/events/.exec(p))) return end(200, events[repo + x[1]] || []);
    if ((x = /^issues\/(\d+)\/comments/.exec(p)) && M === 'GET') return end(200, (comments[repo + x[1]] || []).map((body, i) => ({ id: `${x[1]}-${i}`, body, author_association: 'OWNER' })));
    if ((x = /^issues\/comments\/(\d+)-(\d+)$/.exec(p))) { comments[repo + x[1]][x[2]] = b.body; return end(200, {}); }
    if ((x = /^issues\/(\d+)\/comments/.exec(p))) { (comments[repo + x[1]] ??= []).push(b.body); return end(201, {}); }
    if ((x = /^issues\/(\d+)\/labels\/(.+)/.exec(p))) { const i = issues[repo][x[1] - 1]; i.labels = i.labels.filter(l => l !== x[2]); return end(200, []); }
    if ((x = /^issues\/(\d+)$/.exec(p))) { Object.assign(issues[repo][x[1] - 1], b); return end(200, {}); }
    end(404, {});
  });
  const label = (repo, n, name, who) => { issues[repo][n - 1].labels.push(name); (events[repo + n] ??= []).push({ event: 'labeled', label: { name }, actor: { login: who } }); };
  return { s, seed, files, show, issues, comments, label, log, listen: port => new Promise(ok => s.listen(port || 0, '127.0.0.1', () => ok(`http://127.0.0.1:${s.address().port}`))) };
}
