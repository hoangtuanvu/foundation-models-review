import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citeLabel, renderCitations, mergeSections, titleMatch, venueOf, disambiguate } from '../lib.mjs';

test('citeLabel uses the family name, et al. and organisation authors', () => {
  assert.equal(citeLabel({authors: 'Ashish Vaswani, Noam Shazeer, Niki Parmar et al.', year: 2017}), 'Vaswani et al., 2017');
  assert.equal(citeLabel({authors: 'Tri Dao, Albert Gu', year: 2024}), 'Dao and Gu, 2024');
  assert.equal(citeLabel({authors: 'DeepSeek-AI', year: 2025}), 'DeepSeek-AI, 2025');
  assert.equal(citeLabel({authors: 'Qwen Team', year: 2025}), 'Qwen Team, 2025');
  assert.equal(citeLabel({authors: 'Government Digital Service', year: 2025}), 'Government Digital Service, 2025');
  assert.equal(citeLabel({authors: 'Hugging Face', year: 2023}), 'Hugging Face, 2023');
  assert.equal(citeLabel({authors: 'John Schulman et al. (Thinking Machines Lab)', year: 2025}), 'Schulman et al., 2025');
});

test('renderCitations links known keys and refuses unknown ones', () => {
  const papers = {lee2020a: {title: 'A <b>', authors: 'Ann Lee', year: 2020}, li2021b: {title: 'B', authors: 'Bo Li, Cy Wu, Di Ng', year: 2021}};
  const used = new Set();
  assert.equal(renderCitations('see [@lee2020a; @li2021b].', papers, used),
    'see (<a class="cite" href="#ref-lee2020a" title="A &lt;b&gt;">Lee, 2020</a>; <a class="cite" href="#ref-li2021b" title="B">Li et al., 2021</a>).');
  assert.deepEqual(Array.from(used), ['lee2020a', 'li2021b']);
  assert.throws(() => renderCitations('[@nope2020x]', papers), /Unknown citation key "nope2020x"/);
});

test('mergeSections keeps one entry for a work that two sections cite under different keys', () => {
  const s1 = {section: 's1', area: 'alm', summary_md: '[@radford2022robust]', themes: [], benchmarks: [], timeline: [],
    papers: [{key: 'radford2022robust', arxiv: '2212.04356', url: 'https://arxiv.org/abs/2212.04356', themes: ['t']}]};
  const s2 = {section: 's2', area: 'speech', summary_md: '', themes: [{id: 't', body_md: 'x [@radford2022whisper]'}], benchmarks: [], timeline: [{key: 'radford2022whisper'}],
    papers: [{key: 'radford2022whisper', arxiv: '2212.04356v1', url: 'https://arxiv.org/abs/2212.04356', themes: ['t'], milestone: true}]};
  const r = mergeSections([s1, s2]);
  assert.deepEqual(Object.keys(r.papers), ['radford2022robust']);
  assert.deepEqual(r.papers.radford2022robust.areas, ['alm', 'speech']);
  assert.equal(r.papers.radford2022robust.milestone, true);
  assert.equal(r.sections[1].themes[0].body_md, 'x [@radford2022robust]');
  assert.equal(r.sections[1].timeline[0].key, 'radford2022robust');
  assert.deepEqual(r.problems, []);
});

test('titleMatch ignores case and punctuation but not a different paper', () => {
  assert.ok(titleMatch('Attention Is All You Need', 'Attention is all you need.'));
  assert.ok(!titleMatch('Attention Is All You Need', 'BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding'));
});

test('venueOf keeps a confirmed venue and replaces an unconfirmed one', () => {
  const neurips = ['Neural Information Processing Systems', 'Neural Information Processing Systems', 'NeurIPS', 'Neural Inf Process Syst', 'NIPS'];
  assert.equal(venueOf('NeurIPS 2017', neurips), 'NeurIPS 2017');
  assert.equal(venueOf('NeurIPS 2024 Datasets and Benchmarks', neurips), 'NeurIPS 2024 Datasets and Benchmarks');
  assert.equal(venueOf('ICLR 2024', neurips), 'Neural Information Processing Systems');
  assert.equal(venueOf('arXiv preprint', neurips), 'Neural Information Processing Systems');
  assert.equal(venueOf('EMNLP 2024', ['arXiv.org']), 'arXiv preprint');
  assert.equal(venueOf('EMNLP 2024', []), 'arXiv preprint');
  assert.equal(venueOf('Technical report', ['arXiv.org']), 'Technical report');
  assert.equal(venueOf('TMLR 2024', ['Trans. Mach. Learn. Res.']), 'TMLR 2024');
  assert.equal(venueOf('JMLR 2024', ['Journal of machine learning research']), 'JMLR 2024');
  assert.equal(venueOf('NeurIPS 2022', ['Advances in Neural Information Processing Systems 35']), 'NeurIPS 2022');
  assert.equal(venueOf('IEEE JSTSP 2022', ['IEEE Journal on Selected Topics in Signal Processing']), 'IEEE JSTSP 2022');
  assert.equal(venueOf('CVPR 2017', ['International Journal of Computer Vision']), 'International Journal of Computer Vision');
});

test('disambiguate adds a, b suffixes to works that share an author-year label', () => {
  const ps = {late: {title: 'B', authors: 'Ann Liu, Bo Li, Cy Wu et al.', year: 2023, month: 10},
    early: {title: 'A', authors: 'Ann Liu, Di Ma, Ed Ng et al.', year: 2023, month: 4}, other: {title: 'C', authors: 'Fay Ko', year: 2023}};
  disambiguate(ps);
  assert.equal(ps.early.cite, 'Liu et al., 2023a');
  assert.equal(ps.late.cite, 'Liu et al., 2023b');
  assert.equal(ps.other.cite, undefined);
});
