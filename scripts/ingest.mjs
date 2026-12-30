// Merges research/<section>.json into data/, removes duplicate works and verifies each work:
// an arXiv ID against the arXiv API (the title must match; title, authors and date then come from arXiv),
// any other work by fetching its official URL, or by a hand check recorded in data/manual-checks.json.
// Run: npm run ingest   (needs the network; answers are cached in data/verification.json)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { AREAS, mergeSections, titleMatch, normArxiv, venueOf } from '../lib.mjs';

const readJson = (path, fallback) => existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : fallback;
const REQUIRED = ['section', 'area', 'title', 'summary_md', 'searches', 'counts', 'themes', 'papers', 'benchmarks', 'timeline'];
const raw = AREAS.flatMap(a => a.sections).map(id => {
  const s = readJson('research/' + id + '.json', null);
  if (!s) throw new Error('Missing research/' + id + '.json');
  const gaps = REQUIRED.filter(f => !(f in s));
  if (gaps.length) throw new Error('research/' + id + '.json lacks ' + gaps.join(', '));
  for (const p of s.papers) {
    if (!p.key || !p.title) throw new Error('research/' + id + '.json: a work lacks its key or title');
    if (!/^https?:\/\//i.test(p.url || '')) throw new Error('research/' + id + '.json: ' + p.key + ' needs an http(s) URL');
  }
  return s;
});
const merged = mergeSections(raw);
const papers = merged.papers, problems = merged.problems;

const cache = readJson('data/verification.json', {arxiv: {}, urls: {}});
mkdirSync('data/sections', {recursive: true});
// Saved after every batch, so a rate-limited run keeps what it fetched; run again to resume.
const saveCache = () => writeFileSync('data/verification.json', JSON.stringify(cache, null, 1) + '\n');
const manual = readJson('data/manual-checks.json', {});
const tag = (xml, t) => (xml.match(new RegExp('<' + t + '[^>]*>([\\s\\S]*?)</' + t + '>')) || [])[1] || '';
const squash = s => s.replace(/\s+/g, ' ').trim();
const unxml = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const unmath = s => s.replace(/\$([^$]*)\$/g, (m, x) => x.replace(/[_^{}\\]/g, ''));
const sleep = ms => new Promise(r => setTimeout(r, ms));

const ARXIV_ID = /^(\d{4}\.\d{4,5}|[a-z-]+(\.[A-Z]{2})?\/\d{7})$/;
const ids = Array.from(new Set(Object.values(papers).filter(p => p.arxiv).map(p => normArxiv(p.arxiv))));
for (const id of ids.filter(id => !ARXIV_ID.test(id))) problems.push('malformed arXiv ID ' + id);
const todo = ids.filter(id => ARXIV_ID.test(id) && !cache.arxiv[id]);
for (let i = 0; i < todo.length; i += 50) {
  if (i) await sleep(3500); // arXiv asks API clients to wait 3 s between calls
  const res = await fetch('https://export.arxiv.org/api/query?id_list=' + todo.slice(i, i + 50).join(',') + '&max_results=50', {signal: AbortSignal.timeout(90000)});
  if (!res.ok) throw new Error('arXiv API answered ' + res.status);
  for (const e of (await res.text()).split('<entry>').slice(1)) {
    const id = (tag(e, 'id').match(/abs\/(.+?)(v\d+)?$/) || [])[1];
    if (!id) continue;
    cache.arxiv[id] = {title: squash(tag(e, 'title')), published: tag(e, 'published').slice(0, 10),
      authors: Array.from(e.matchAll(/<name>([\s\S]*?)<\/name>/g), m => squash(m[1])), journal_ref: squash(tag(e, 'arxiv:journal_ref')) || null};
  }
  saveCache();
}

// Venue check: Semantic Scholar's venue names for each arXiv work, up to 500 IDs a call.
cache.s2 = cache.s2 || {};
const s2todo = ids.filter(id => ARXIV_ID.test(id) && !(id in cache.s2));
let s2missed = 0;
for (let i = 0; i < s2todo.length; i += 400) {
  if (i) await sleep(3500);
  const res = await fetch('https://api.semanticscholar.org/graph/v1/paper/batch?fields=venue,publicationVenue', {method: 'POST',
    headers: {'content-type': 'application/json'}, body: JSON.stringify({ids: s2todo.slice(i, i + 400).map(id => 'ARXIV:' + id)}), signal: AbortSignal.timeout(90000)});
  // shortcut: a refused venue check leaves those venues unconfirmed, so venueOf shows "arXiv preprint"; refusals are not cached, so the next run that gets through confirms them
  if (!res.ok) { s2missed = s2todo.length - i; console.warn('Semantic Scholar answered ' + res.status + ': ' + s2missed + ' venues unconfirmed for now; run ingest again later to confirm them'); break; }
  (await res.json()).forEach((r, j) => {
    const pv = r && r.publicationVenue;
    cache.s2[s2todo[i + j]] = r ? [r.venue].concat(pv ? [pv.name].concat(pv.alternate_names || []) : []).filter(Boolean) : [];
  });
  saveCache();
}

async function check(url) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const r = await fetch(url, {method: method, redirect: 'follow', signal: AbortSignal.timeout(20000), headers: {'user-agent': 'Mozilla/5.0 (compatible; literature-review-link-check)'}});
      if (r.status < 400) return {ok: true, status: r.status};
      if (method === 'GET') return {ok: false, status: r.status};
    } catch (e) {
      if (method === 'GET') return {ok: false, status: String((e.cause && e.cause.code) || e.name)};
    }
  }
}
const urls = Array.from(new Set(Object.values(papers).filter(p => !p.arxiv && !(cache.urls[p.url] && cache.urls[p.url].ok)).map(p => p.url)));
for (let i = 0; i < urls.length; i += 8) await Promise.all(urls.slice(i, i + 8).map(async u => { cache.urls[u] = await check(u); }));
saveCache();

for (const p of Object.values(papers)) {
  if (p.arxiv) {
    const id = normArxiv(p.arxiv), a = cache.arxiv[id];
    if (!a) { problems.push(p.key + ': arXiv ' + id + ' not found'); continue; }
    const names = a.authors.map(unxml).filter(n => /[a-z]/i.test(n)); // arXiv lists ":" as an author of some reports
    if (!titleMatch(p.title, unmath(unxml(a.title)))) { problems.push(p.key + ': arXiv ' + id + ' is "' + a.title + '", not "' + p.title + '"'); continue; }
    Object.assign(p, {arxiv: id, title: unmath(unxml(a.title)), year: Number(a.published.slice(0, 4)), month: Number(a.published.slice(5, 7)), verified: 'arxiv',
      authors: names.slice(0, 3).join(', ') + (names.length > 3 ? ' et al.' : '')});
    p.venue = (a.journal_ref && unxml(a.journal_ref)) || venueOf(p.venue, cache.s2[id] || []);
  } else if (cache.urls[p.url] && cache.urls[p.url].ok) p.verified = 'url';
  else if (manual[p.key]) Object.assign(p, {verified: 'manual', checked: manual[p.key]});
  else problems.push(p.key + ': ' + p.url + ' answered ' + (cache.urls[p.url] && cache.urls[p.url].status));
}

writeFileSync('data/papers.json', JSON.stringify(Object.fromEntries(Object.keys(papers).sort().map(k => [k, papers[k]])), null, 1) + '\n');
for (const s of merged.sections) writeFileSync('data/sections/' + s.section + '.json', JSON.stringify(s, null, 1) + '\n');
const all = Object.values(papers);
console.log(all.length + ' works: ' + all.filter(p => p.verified === 'arxiv').length + ' verified on arXiv, '
  + all.filter(p => p.verified === 'url').length + ' by URL, ' + all.filter(p => p.verified === 'manual').length + ' by hand.');
if (problems.length) { console.log(problems.length + ' problems:\n- ' + problems.join('\n- ')); process.exitCode = 1; }
