// Runs the real build.mjs on synthetic data in a temp folder: every page renders with no leftovers,
// duplicate works merge, and raw HTML in research text comes out escaped (agent text is untrusted).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, cpSync, readFileSync, readdirSync, symlinkSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { AREAS, mergeSections } from '../lib.mjs';

test('build renders every page from synthetic data and escapes research HTML', () => {
  const dir = mkdtempSync(join(tmpdir(), 'review-build-'));
  for (const f of ['build.mjs', 'lib.mjs', 'src', 'diagrams/svg', 'diagrams/html']) cpSync(f, join(dir, f), {recursive: true});
  symlinkSync(resolve('node_modules'), join(dir, 'node_modules'));
  const shared = {key: 'example2020shared', title: 'A Shared Example Work', authors: 'Ada Example, Bo Sample, Cy Test et al.', year: 2020, month: 3,
    venue: 'Example Conference 2020', arxiv: null, url: 'https://example.org/shared', type: 'method', themes: ['theme-one'], contribution: 'Introduced the shared example.', milestone: true};
  const raw = AREAS.flatMap(a => a.sections.map(id => {
    const own = {key: 'writer2021' + id.replace(/-/g, ''), title: 'Second Work for ' + id, authors: 'Dee Writer', year: 2021, month: 7,
      venue: 'arXiv preprint', arxiv: null, url: 'https://example.org/' + id, type: 'model', themes: ['theme-one'], contribution: 'A second example.', milestone: false};
    return {section: id, area: a.id, title: 'Section ' + id, searched_on: '2026-01-01',
      summary_md: 'Summary of ' + id + ' [@example2020shared; @' + own.key + '].',
      searches: [{source: 'arXiv API', query: 'ti:"example"', results: 10, kept: 2}], counts: {screened: 10, included: 2},
      themes: [{id: 'theme-one', title: 'Theme one', takeaway: 'A takeaway [@example2020shared].',
        body_md: 'Body <script>alert(1)</script> and **bold** [@' + own.key + '].', open_problems: ['An open problem [@example2020shared].']}],
      papers: [shared, own],
      benchmarks: [{name: 'Bench ' + a.id, key: own.key, measures: 'Something', status: 'active', note: 'A note [@' + own.key + '].'}],
      timeline: [{date: '2020-03', label: 'Shared example', key: 'example2020shared'}],
      architecture_notes: 'Notes.', verify_manually: []};
  }));
  const merged = mergeSections(raw);
  assert.deepEqual(merged.problems, []);
  for (const p of Object.values(merged.papers)) p.verified = 'url';
  mkdirSync(join(dir, 'data/sections'), {recursive: true});
  writeFileSync(join(dir, 'data/papers.json'), JSON.stringify(merged.papers));
  for (const s of merged.sections) writeFileSync(join(dir, 'data/sections', s.section + '.json'), JSON.stringify(s));
  mkdirSync(join(dir, 'content'));
  for (const f of ['home', 'methods'].concat(AREAS.map(a => a.id)))
    writeFileSync(join(dir, 'content', f + '.md'), '## Overview\n\nText [@example2020shared].\n\n{{figure overview | An example figure | A caption [@example2020shared].}}\n');

  execFileSync(process.execPath, ['build.mjs', 'site'], {cwd: dir, stdio: 'pipe'});
  const pages = readdirSync(join(dir, 'site')).filter(f => f.endsWith('.html'));
  assert.deepEqual(pages.sort(), ['alm.html', 'domains.html', 'index.html', 'llm.html', 'methods.html', 'papers.html', 'speech.html', 'vlm.html']);
  for (const f of pages) {
    const html = readFileSync(join(dir, 'site', f), 'utf8');
    assert.doesNotMatch(html, /undefined|NaN|\[@|<script>alert/, f);
  }
  const llm = readFileSync(join(dir, 'site/llm.html'), 'utf8');
  assert.match(llm, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(llm, /href="#ref-example2020shared"/);
  const rows = readFileSync(join(dir, 'site/papers.html'), 'utf8').match(/<tr id="p-/g) || [];
  assert.equal(rows.length, 1 + raw.length); // the shared work appears once
  rmSync(dir, {recursive: true, force: true}); // a failed run keeps its folder for debugging
});
