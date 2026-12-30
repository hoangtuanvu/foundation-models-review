// Renders site/ from data/ (verified works and section syntheses), content/ (overview prose and figures)
// and diagrams/ (each diagram's viewer page and SVG). Run: npm run build
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, rmSync, existsSync } from 'node:fs';
import { Marked } from 'marked';
import { AREAS, esc, citeLabel, renderCitations, disambiguate } from './lib.mjs';

const OUT = process.argv[2] || 'site';
if (!/^[\w-]+$/.test(OUT)) throw new Error('The output must be a folder name inside the project, got ' + OUT);
const SITE = 'Foundation Models Review';
const UPDATED = new Date().toISOString().slice(0, 10); // the build date: the site rebuilds on each merge to main
const REPO = 'https://github.com/hoangtuanvu/foundation-models-review';
const LEDE = {
  llm: 'Architectures, scaling, post-training and reasoning, efficient serving, retrieval and agents.',
  vlm: 'Vision encoders and connectors, high resolution, documents, video, GUI agents, vision-language-action, and image and video generation.',
  alm: 'Audio encoders, audio-language LLMs, omni models, neural codecs and audio generation.',
  speech: 'Recognition, translation, synthesis, spoken language models and full-duplex dialogue.',
  domains: 'Health, legal, finance and public-sector models: domain adaptation, benchmarks, risks and sovereign deployment.',
};
const papers = disambiguate(JSON.parse(readFileSync('data/papers.json', 'utf8')));
const sections = Object.fromEntries(AREAS.flatMap(a => a.sections).map(id => [id, JSON.parse(readFileSync('data/sections/' + id + '.json', 'utf8'))]));

const unverified = Object.values(papers).filter(p => !['arxiv', 'url', 'manual'].includes(p.verified));
if (unverified.length) throw new Error('Unverified works; fix or drop them, then rerun npm run ingest: ' + unverified.map(p => p.key).join(', '));

const own = new Marked({gfm: true});
// Agent-written research text: render its Markdown, but print any raw HTML in it as text.
const research = new Marked({gfm: true}).use({renderer: {html: token => esc(token.text)}});
const wrapTables = html => html.replace(/<table>/g, '<div class="table-wrap"><table>').replace(/<\/table>/g, '</table></div>');
const md = (text, used) => wrapTables(renderCitations(research.parse(String(text || '')), papers, used));
const inline = (text, used) => renderCitations(research.parseInline(String(text || '')), papers, used);
const label = p => p.cite || citeLabel(p);
const areaWorks = a => Object.values(papers).filter(p => p.areas.includes(a.id));

function svgSize(name) {
  const m = readFileSync('diagrams/svg/' + name + '.svg', 'utf8').match(/viewBox="([^"]+)"/);
  if (!m) throw new Error('diagrams/svg/' + name + '.svg has no viewBox');
  const v = m[1].trim().split(/[\s,]+/).map(Number);
  return {w: Math.round(v[2]), h: Math.round(v[3])};
}
// {{figure name | alt text | caption with [@key] citations}} on its own line in content/*.md
const FIGURE = /\{\{figure\s+([\w-]+)\s*\|\s*([^|}]+?)\s*\|\s*([^}]+?)\s*\}\}/g;
function content(file, used) {
  const text = readFileSync(file, 'utf8').replace(FIGURE, (all, name, alt, caption) => {
    const s = svgSize(name);
    if (!existsSync('diagrams/html/' + name + '.html')) throw new Error('diagrams/html/' + name + '.html is missing');
    return '<figure class="diagram"><iframe class="live" src="diagrams/' + name + '.html?present=1" title="' + esc(alt) + '" loading="lazy" allow="fullscreen" style="aspect-ratio:' + s.w + '/' + (s.h + 150) + '"></iframe>'
      + '<a class="still" href="diagrams/' + name + '.svg" aria-label="' + esc(alt) + ' (open full size)"><img src="diagrams/' + name + '.svg" width="' + s.w + '" height="' + s.h + '" alt="' + esc(alt) + '" loading="lazy"></a><figcaption>' + own.parseInline(caption) + '</figcaption></figure>';
  });
  return wrapTables(renderCitations(own.parse(text), papers, used));
}

const slug = s => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[#\w]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'section';
function withToc(html) {
  const toc = [], seen = new Set();
  const out = html.replace(/<h([23])((?:\s[^>]*)?)>([\s\S]*?)<\/h\1>/g, (all, lvl, attrs, inner) => {
    let id = (attrs.match(/\sid="([^"]+)"/) || [])[1];
    if (!id) {
      const base = slug(inner);
      id = base;
      for (let n = 2; seen.has(id); n++) id = base + '-' + n;
      attrs += ' id="' + id + '"';
    }
    seen.add(id);
    toc.push({lvl: Number(lvl), id: id, text: inner.replace(/<[^>]+>/g, '')});
    return '<h' + lvl + attrs + '>' + inner + '</h' + lvl + '>';
  });
  return {html: out, toc: toc};
}
function tocHtml(toc) {
  let s = '', open = false;
  for (const t of toc) {
    if (t.lvl === 2) { s += (open ? '</ol></li>' : '') + '<li><a href="#' + t.id + '">' + t.text + '</a><ol>'; open = true; }
    else s += '<li><a href="#' + t.id + '">' + t.text + '</a></li>';
  }
  s += open ? '</ol></li>' : '';
  return '<nav class="toc" aria-label="On this page"><details open><summary>On this page</summary><ol>' + s.replace(/<ol><\/ol>/g, '') + '</ol></details></nav>';
}

const NAV = [['index.html', 'Overview']].concat(AREAS.map(a => [a.id + '.html', a.short]), [['papers.html', 'Papers'], ['methods.html', 'Method']]);
// Footer links into the public repo: edit the page's own prose file when it has one, or use an issue form.
function contributeLinks(file) {
  const md = 'content/' + (file === 'index.html' ? 'home' : file.replace(/\.html$/, '')) + '.md';
  return (existsSync(md) ? '<a href="' + REPO + '/edit/main/' + md + '">Edit this page</a> · ' : '')
    + '<a href="' + REPO + '/issues/new?template=suggest-paper.yml">Suggest a paper</a> · '
    + '<a href="' + REPO + '/issues/new?template=report-problem.yml&amp;page=' + file + '">Report a problem</a> · '
    + '<a href="' + REPO + '">Source on GitHub</a>';
}
function page(file, title, description, body, toc) {
  const nav = NAV.map(n => '<li><a href="' + n[0] + '"' + (n[0] === file ? ' aria-current="page"' : '') + '>' + n[1] + '</a></li>').join('');
  return '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<meta name="color-scheme" content="light dark">\n'
    + '<title>' + esc(title) + ' · ' + SITE + '</title>\n<meta name="description" content="' + esc(description) + '">\n<link rel="stylesheet" href="site.css">\n</head>\n<body>\n'
    + '<a class="skip" href="#main">Skip to content</a>\n'
    + '<header class="top"><div class="wrap bar"><a class="brand" href="index.html"><span class="mark" aria-hidden="true"></span>' + SITE + '</a><nav aria-label="Site"><ul>' + nav + '</ul></nav></div></header>\n'
    + '<div class="wrap layout' + (toc ? '' : ' single') + '">' + (toc ? tocHtml(toc) : '') + '<main id="main">' + body + '</main></div>\n'
    + '<footer class="foot"><div class="wrap"><p class="contribute">' + contributeLinks(file) + '</p><p>An independent literature review, last updated ' + UPDATED + ', compiled with AI research assistants and checked against arXiv and official sources. It is not an official NVIDIA publication. Check each claim against its cited source; <a href="methods.html">Method</a> explains how works were found and verified.</p></div></footer>\n'
    + (toc ? '<script>if (matchMedia("(max-width: 1023px)").matches) document.querySelector(".toc details").open = false;</script>\n' : '')
    + '</body>\n</html>\n';
}

function refsHtml(used) {
  if (!used.size) return '';
  const list = Array.from(used, k => papers[k]).sort((a, b) => label(a).localeCompare(label(b)) || a.title.localeCompare(b.title));
  return '<h2 id="references">References</h2><ul class="refs">' + list.map(p => '<li id="ref-' + p.key + '">' + esc(p.authors) + ' (' + p.year + '). <a href="' + esc(p.url) + '">' + esc(p.title) + '</a>. <i>' + esc(p.venue) + '</i>.' + (p.arxiv ? ' arXiv:' + esc(p.arxiv) + '.' : '') + '</li>').join('') + '</ul>';
}

const MONTHS = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function timelineHtml(area, used) {
  const seen = new Map();
  for (const id of area.sections) for (const t of sections[id].timeline || []) if (papers[t.key] && !seen.has(t.key)) seen.set(t.key, t);
  const items = Array.from(seen.values()).map(t => ({key: t.key, label: t.label, y: papers[t.key].year, m: papers[t.key].month || 0})).sort((a, b) => a.y - b.y || a.m - b.m);
  if (!items.length) return '';
  items.forEach(i => used.add(i.key));
  const years = Array.from(new Set(items.map(i => i.y)));
  return '<h2 id="timeline">Timeline</h2><ol class="timeline">' + years.map(y => '<li><span class="year">' + y + '</span><ul>'
    + items.filter(i => i.y === y).map(i => '<li><time datetime="' + y + (i.m ? '-' + String(i.m).padStart(2, '0') : '') + '">' + MONTHS[i.m] + '</time> <a href="#ref-' + i.key + '">' + esc(i.label) + '</a> <span class="muted">' + esc(label(papers[i.key])) + '</span></li>').join('')
    + '</ul></li>').join('') + '</ol>';
}

function benchmarksHtml(secs, used) {
  const seen = new Map();
  for (const s of secs) for (const b of s.benchmarks || []) if (!seen.has(b.name.toLowerCase())) seen.set(b.name.toLowerCase(), b);
  if (!seen.size) return '';
  const rows = Array.from(seen.values()).map(b => {
    const known = b.key && papers[b.key];
    if (known) used.add(b.key);
    return '<tr><th scope="row">' + (known ? '<a href="#ref-' + b.key + '">' + esc(b.name) + '</a>' : esc(b.name)) + '</th><td>' + esc(b.measures) + '</td><td><span class="status">' + esc(b.status) + '</span></td><td>' + inline(b.note, used) + '</td></tr>';
  }).join('');
  return '<h2 id="benchmarks">Benchmarks</h2><div class="table-wrap"><table><caption>Benchmarks that shape this area and their status as the reviewed work reports it (saturated: top models are near the ceiling)</caption><thead><tr><th scope="col">Benchmark</th><th scope="col">Measures</th><th scope="col">Status</th><th scope="col">Note</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
}

function areaPage(a) {
  const used = new Set(), works = areaWorks(a);
  let body = '<p class="eyebrow">' + a.short + '</p><h1>' + esc(a.title) + '</h1><p class="lede">' + esc(LEDE[a.id]) + '</p>'
    + '<p class="stats">' + works.length + ' works reviewed · ' + works.filter(p => p.milestone).length + ' milestones · <a href="papers.html?area=' + a.id + '">browse them</a></p>';
  body += content('content/' + a.id + '.md', used);
  body += timelineHtml(a, used);
  for (const id of a.sections) {
    const s = sections[id];
    body += '<h2 id="' + id + '">' + esc(s.title) + '</h2>' + md(s.summary_md, used);
    for (const t of s.themes) {
      body += '<h3 id="' + id + '--' + t.id + '">' + esc(t.title) + '</h3>' + (t.takeaway ? '<p class="takeaway">' + inline(t.takeaway, used) + '</p>' : '') + md(t.body_md, used);
      if ((t.open_problems || []).length) body += '<div class="open"><p class="open-title">Open problems</p><ul>' + t.open_problems.map(x => '<li>' + inline(x, used) + '</li>').join('') + '</ul></div>';
    }
  }
  body += benchmarksHtml(a.sections.map(id => sections[id]), used);
  body += refsHtml(used);
  const r = withToc(body);
  return page(a.id + '.html', a.title, a.title + ': ' + LEDE[a.id], r.html, r.toc);
}

function homePage() {
  const used = new Set(), total = Object.keys(papers).length;
  const cards = AREAS.map(a => {
    const w = areaWorks(a);
    return '<li><a href="' + a.id + '.html"><span class="short">' + a.short + '</span><span class="title">' + esc(a.title) + '</span><span class="desc">' + esc(LEDE[a.id]) + '</span><span class="n">' + w.length + ' works · ' + w.filter(p => p.milestone).length + ' milestones</span></a></li>';
  }).join('');
  let body = '<section class="hero" aria-labelledby="title"><p class="eyebrow">A literature review · 2017 to 2026</p><h1 id="title">Large language, vision, audio and speech models</h1>'
    + '<p class="lede">What the research says about how these models are built, trained, served, evaluated and put to work: ' + total + ' works, each checked against arXiv or its official source.</p>'
    + '<form class="search" action="papers.html" method="get" role="search"><label for="q">Search the ' + total + ' works</label><div class="row"><input id="q" name="q" type="search" placeholder="speculative decoding, SigLIP, full duplex" autocomplete="off"><button type="submit">Search</button></div></form></section>'
    + '<h2 class="sr-only" id="areas-title">Areas</h2><ul class="areas" aria-labelledby="areas-title">' + cards + '</ul>';
  body += content('content/home.md', used);
  body += refsHtml(used);
  return page('index.html', 'Overview', 'A literature review of large language, vision-language, audio-language and speech models and their domain applications, 2017 to 2026.', body, null);
}

function papersPage() {
  const list = Object.values(papers).sort((a, b) => b.year - a.year || (b.month || 0) - (a.month || 0) || a.title.localeCompare(b.title));
  const types = Array.from(new Set(list.map(p => p.type))).sort();
  const short = Object.fromEntries(AREAS.map(a => [a.id, a.short]));
  const rows = list.map(p => '<tr id="p-' + p.key + '" data-area="' + esc(p.areas.join(' ')) + '" data-type="' + esc(p.type) + '" data-milestone="' + (p.milestone ? 1 : 0) + '" data-text="' + esc([p.title, p.authors, p.venue, p.contribution, p.key].join(' ').toLowerCase()) + '">'
    + '<td>' + p.year + '</td><td><a href="' + esc(p.url) + '">' + esc(p.title) + '</a>' + (p.milestone ? ' <span class="badge">Milestone</span>' : '') + '<div class="muted">' + esc(p.authors) + ' · ' + esc(p.venue) + '</div></td>'
    + '<td>' + p.areas.map(a => short[a]).join(', ') + '</td><td>' + esc(p.type) + '</td><td>' + esc(p.contribution) + '</td></tr>').join('');
  const body = '<h1>Papers</h1><p class="lede">Every work the review cites, newest first. Titles link to arXiv or the official source.</p>'
    + '<form class="filters" role="search" aria-label="Filter works" onsubmit="return false">'
    + '<div><label for="f-q">Search</label><input id="f-q" type="search" placeholder="Title, author, venue or idea" autocomplete="off"></div>'
    + '<div><label for="f-area">Area</label><select id="f-area"><option value="">All areas</option>' + AREAS.map(a => '<option value="' + a.id + '">' + a.short + '</option>').join('') + '</select></div>'
    + '<div><label for="f-type">Type</label><select id="f-type"><option value="">All types</option>' + types.map(t => '<option value="' + esc(t) + '">' + esc(t) + '</option>').join('') + '</select></div>'
    + '<div class="check"><input id="f-ms" type="checkbox"><label for="f-ms">Milestones only</label></div></form>'
    + '<p id="count" class="count" aria-live="polite">Showing ' + list.length + ' of ' + list.length + ' works</p>'
    + '<div id="none" class="none" hidden><p>No works match these filters.</p><p>Try a broader term such as "attention", "tokenizer" or "speech", or <button type="button" id="clear">clear all filters</button>.</p></div>'
    + '<div class="table-wrap"><table class="papers"><caption class="sr-only">Works reviewed</caption><thead><tr><th scope="col">Year</th><th scope="col">Work</th><th scope="col">Area</th><th scope="col">Type</th><th scope="col">Contribution</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
    + '<script src="papers.js" defer></script>';
  return page('papers.html', 'Papers', 'All works cited by the review, with search and filters.', body, null);
}

function methodsPage() {
  const used = new Set(), all = Object.values(papers), ids = AREAS.flatMap(a => a.sections);
  let body = '<h1>Method</h1>' + content('content/methods.md', used);
  const rows = ids.map(id => {
    const s = sections[id], inc = all.filter(p => p.sections.includes(id));
    return '<tr><th scope="row"><a href="' + s.area + '.html#' + id + '">' + esc(s.title) + '</a></th><td>' + s.searches.length + '</td><td>' + esc(s.counts.screened) + '</td><td>' + inc.length + '</td><td>' + inc.filter(p => p.verified === 'arxiv').length + '</td><td>' + inc.filter(p => p.verified !== 'arxiv').length + '</td></tr>';
  }).join('');
  body += '<h2 id="counts">Searches and selection</h2><div class="table-wrap"><table><caption>Per section: searches logged, works screened (as the research agents reported), works included after removing duplicates, and how each was verified</caption><thead><tr><th scope="col">Section</th><th scope="col">Searches</th><th scope="col">Screened</th><th scope="col">Included</th><th scope="col">arXiv-verified</th><th scope="col">URL or hand-checked</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  body += '<h2 id="search-log">Search log</h2><p>Every query the research agents logged, by section.</p>' + ids.map(id => {
    const s = sections[id];
    return '<details><summary>' + esc(s.title) + ' (' + s.searches.length + ' searches)</summary><div class="table-wrap"><table><thead><tr><th scope="col">Source</th><th scope="col">Query</th><th scope="col">Results</th><th scope="col">Kept</th></tr></thead><tbody>'
      + s.searches.map(q => '<tr><td>' + esc(q.source) + '</td><td><code>' + esc(q.query) + '</code></td><td>' + esc(q.results) + '</td><td>' + esc(q.kept) + '</td></tr>').join('') + '</tbody></table></div></details>';
  }).join('');
  body += refsHtml(used);
  const r = withToc(body);
  return page('methods.html', 'Method', 'How the works in this review were found, selected and verified.', r.html, r.toc);
}

rmSync(OUT, {recursive: true, force: true});
mkdirSync(OUT + '/diagrams', {recursive: true});
copyFileSync('src/site.css', OUT + '/site.css');
copyFileSync('src/papers.js', OUT + '/papers.js');
// Each diagram ships twice: the live viewer for wide screens and a static SVG for phones, touch screens and print.
for (const [dir, ext] of [['diagrams/svg', '.svg'], ['diagrams/html', '.html']])
  for (const f of readdirSync(dir).filter(f => f.endsWith(ext))) copyFileSync(dir + '/' + f, OUT + '/diagrams/' + f);
const pages = Object.assign({'index.html': homePage()}, Object.fromEntries(AREAS.map(a => [a.id + '.html', areaPage(a)])), {'papers.html': papersPage(), 'methods.html': methodsPage()});
for (const [f, html] of Object.entries(pages)) {
  const left = html.match(/.{0,60}\[@.{0,60}/);
  if (left) throw new Error(f + ': an unresolved citation remains: ' + left[0]);
  writeFileSync(OUT + '/' + f, html);
}
console.log('Built ' + Object.keys(pages).length + ' pages with ' + Object.keys(papers).length + ' works into ' + OUT + '/');
