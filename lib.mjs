// Pure helpers shared by scripts/ingest.mjs, build.mjs and the tests.
export const AREAS = [
  {id: 'llm', short: 'LLM', title: 'Large language models', sections: ['llm-foundations', 'llm-posttraining', 'llm-systems', 'llm-agents']},
  {id: 'vlm', short: 'VLM', title: 'Vision-language models', sections: ['vlm-image', 'vlm-video', 'vlm-generation']},
  {id: 'alm', short: 'ALM', title: 'Audio-language models', sections: ['alm']},
  {id: 'speech', short: 'Speech', title: 'Speech', sections: ['speech-asr', 'speech-dialogue']},
  {id: 'domains', short: 'Domains', title: 'Domain applications', sections: ['domains']},
];

const ENT = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'};
export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ENT[c]);

// A citation is [@key] or [@key1; @key2].
export const CITE = /\[(@[A-Za-z0-9_.:-]+(?:\s*;\s*@[A-Za-z0-9_.:-]+)*)\]/g;
const keysOf = inner => inner.split(';').map(s => s.trim().slice(1));

// Organisation authors keep their whole name ("Qwen Team", "DeepSeek-AI").
const ORG = /\b(team|ai|lab|labs|research|inc|corp|google|nvidia|meta|openai|anthropic|microsoft|deepmind|alibaba|qwen|deepseek|mistral|moonshot|bytedance|tencent|baidu|zhipu|xiaomi|stepfun|minimax|apple|amazon|ibm|hugging|government)\b/i;
const family = n => ORG.test(n) || !/\s/.test(n) ? n : n.split(/\s+/).pop();

/** "Ashish Vaswani, Noam Shazeer, Niki Parmar et al." of 2017 gives "Vaswani et al., 2017". */
export function citeLabel(p) {
  const etal = /\bet al\.?/i.test(p.authors || '');
  const names = String(p.authors || '').replace(/\s*\([^)]*\)/g, '').replace(/\s*\bet al\.?/i, '').split(/\s*,\s*|\s+and\s+/).map(s => s.trim()).filter(Boolean);
  if (!names.length) return p.title + ', ' + p.year;
  const who = etal || names.length > 2 ? family(names[0]) + ' et al.'
    : names.length === 2 ? family(names[0]) + ' and ' + family(names[1]) : family(names[0]);
  return who + ', ' + p.year;
}

/** Gives works that share an author-year label a, b, c suffixes in order of first posting (Liu et al., 2023a). */
export function disambiguate(papers) {
  const groups = {};
  for (const p of Object.values(papers)) (groups[citeLabel(p)] = groups[citeLabel(p)] || []).push(p);
  for (const [l, ps] of Object.entries(groups)) if (ps.length > 1)
    ps.sort((a, b) => (a.month || 0) - (b.month || 0) || a.title.localeCompare(b.title)).forEach((p, i) => { p.cite = l + String.fromCharCode(97 + i); });
  return papers;
}

/** Replaces each [@key; ...] with author-year links; throws on a key that is not a known work. */
export function renderCitations(text, papers, used) {
  return String(text).replace(CITE, (all, inner) => '(' + keysOf(inner).map(k => {
    const p = papers[k];
    if (!p) throw new Error('Unknown citation key "' + k + '"');
    if (used) used.add(k);
    return '<a class="cite" href="#ref-' + k + '" title="' + esc(p.title) + '">' + esc(p.cite || citeLabel(p)) + '</a>';
  }).join('; ') + ')');
}

export const normTitle = t => String(t).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/** The same title up to case and punctuation, or at least 80% shared words. */
export function titleMatch(a, b) {
  const A = normTitle(a), B = normTitle(b);
  if (A === B) return true;
  const wa = new Set(A.split(' ')), wb = new Set(B.split(' '));
  const shared = Array.from(wa).filter(w => wb.has(w)).length;
  return shared / Math.max(wa.size, wb.size) >= 0.8;
}

/** An arXiv work's venue: the stated one when Semantic Scholar lists it (by name or acronym, year aside),
 *  else Semantic Scholar's own, else "arXiv preprint" (always true for an arXiv work). */
export function venueOf(stated, names) {
  const norm = s => ' ' + String(s || '').replace(/\b(19|20)\d{2}\b/g, ' ').replace(/[^a-z0-9]+/gi, ' ').trim().toLowerCase() + ' ';
  const words = s => norm(s).trim().split(' ').filter(w => w && !VENUE_STOP.has(w) && !/^\d+$/.test(w));
  const real = names.filter(n => n && !/arxiv/i.test(n));
  if (!real.length) return /report|card|white paper/i.test(stated) ? stated : 'arXiv preprint'; // a document type, not a venue claim
  const s = norm(stated), acronyms = words(stated).map(w => w === 'neurips' ? 'nips' : w);
  const confirmed = s.trim() && real.some(n => s.includes(norm(n)) || norm(n).includes(s) || acronyms.includes(words(n).map(w => w[0]).join('')));
  return confirmed ? stated : real[0];
}
const VENUE_STOP = new Set(['of', 'on', 'and', 'the', 'for', 'in', 'ieee', 'acm', 'cvf', 'advances']);

export const normArxiv = id => String(id).trim().replace(/^arxiv:/i, '').replace(/v\d+$/i, '');
const canonId = p => p.arxiv ? 'arxiv:' + normArxiv(p.arxiv)
  : 'url:' + String(p.url || '').trim().toLowerCase().replace(/[#?].*$/, '').replace(/\/+$/, '');

/** Merges section files into one entry per work (by arXiv ID, else URL) and remaps every section's citations. */
export function mergeSections(raw) {
  const papers = {}, byCanon = {}, problems = [];
  const remaps = raw.map(s => {
    const remap = {};
    for (const p of s.papers || []) {
      const id = canonId(p);
      const themes = (p.themes || []).map(t => s.section + '--' + t);
      let key = byCanon[id];
      if (key) {
        const q = papers[key];
        q.sections = Array.from(new Set(q.sections.concat(s.section)));
        q.areas = Array.from(new Set(q.areas.concat(s.area)));
        q.themes = Array.from(new Set(q.themes.concat(themes)));
        q.milestone = q.milestone || !!p.milestone;
      } else {
        key = p.key;
        for (let n = 2; papers[key]; n++) key = p.key + '-' + n;
        byCanon[id] = key;
        papers[key] = Object.assign({}, p, {key: key, sections: [s.section], areas: [s.area], themes: themes, milestone: !!p.milestone});
      }
      remap[p.key] = key;
    }
    return remap;
  });
  const sections = raw.map((s, i) => {
    const map = k => {
      if (remaps[i][k]) return remaps[i][k];
      if (!papers[k]) problems.push(s.section + ': cites unknown key ' + k);
      return k;
    };
    const fix = text => String(text == null ? '' : text).replace(CITE, (all, inner) => '[' + keysOf(inner).map(k => '@' + map(k)).join('; ') + ']');
    const out = Object.assign({}, s);
    delete out.papers;
    out.summary_md = fix(s.summary_md);
    out.themes = (s.themes || []).map(t => Object.assign({}, t, {takeaway: fix(t.takeaway), body_md: fix(t.body_md), open_problems: (t.open_problems || []).map(fix)}));
    out.benchmarks = (s.benchmarks || []).map(b => Object.assign({}, b, {key: b.key ? map(b.key) : null, note: fix(b.note)}));
    out.timeline = (s.timeline || []).map(t => Object.assign({}, t, {key: map(t.key)}));
    return out;
  });
  return {papers: papers, sections: sections, problems: problems};
}
