This page says how the works in the review were found, chosen and checked, and where the review is weak.

## Scope and questions

The review covers four areas of foundation-model research and their domain applications, from the Transformer in 2017 to December 2026:

- **LLM:** architectures, scaling and pretraining; post-training, alignment and reasoning; efficient inference and serving; retrieval, tools, agents and evaluation.
- **VLM:** vision encoders and connectors; image, document and video understanding; GUI agents and vision-language-action models; image and video generation.
- **ALM:** audio encoders; LLMs that listen to speech, sound and music; omni models; neural audio codecs and audio generation.
- **Speech:** recognition and translation; speech representation learning; synthesis; spoken language models and full-duplex dialogue.
- **Domains:** how models are adapted, grounded and evaluated for health, legal, finance and the public sector, with a Vietnamese and Southeast Asian lens.

Where ALM and Speech meet (speech LLMs), a work sits in the section that discusses it most, and the other sections cite it from there.

For each area the review asks four questions: which architectures and training recipes the field converged on, and why; what the evidence says about their trade-offs; which benchmarks matter, and which are saturated; and which problems remain open.

## Design

This is a scoping review with documented searches, not a full PRISMA systematic review: the field is too large and fast for exhaustive screening. Eleven research agents, one per section, searched on 2026-12-29: nine in parallel, then two more for the sections added later that day (visual generation, and domain applications), which were given the list of works already in the review so that they would not repeat them. Each logged its queries, chose works against the criteria below, verified them and wrote a thematic synthesis. One editor then merged the sections, removed duplicate works, checked every citation and edited the text.

## Sources and searches

- **arXiv API** (cs.CL, cs.CV, cs.LG, cs.SD, eess.AS, cs.AI), sorted by relevance, and by submission date to find 2025 and 2026 work.
- **Semantic Scholar Graph API**, for citation counts, for chaining through references and, when the site is built, to confirm venues.
- **Web search**, at most 15 queries per section, for 2026 work and for official technical reports, model cards and proceedings pages that are not on arXiv.
- **Citation chaining** from two or three recent surveys per section.

The search log below lists every query the agents logged, with the result and kept counts they reported.

## Selection

A work was included when it:

1. introduced a method, architecture, model family, training recipe, dataset or benchmark that the field adopted or that shaped later work;
2. is among the strongest work of 2025 and 2026; or
3. is a major survey.

Citation counts set the reading order but did not decide inclusion. Primary sources (the paper, the official technical report or the model card) were preferred over blogs and news.

## Verification

- **arXiv works:** each arXiv ID was resolved with the arXiv API, and the returned title had to match the cited one (ignoring case and punctuation, or sharing at least 80% of its words). The title, first three authors and date of first posting on this site come from arXiv. A venue is shown only when arXiv's journal reference or Semantic Scholar's record confirms it; otherwise the work is listed as an arXiv preprint.
- **Other works:** the official URL had to answer. Where a publisher blocks automated checks, the page was checked by hand and the check was recorded.
- **Citations in the text:** the site build refuses any citation that does not point to a verified work.
- **Claims:** the agents took numbers only from the abstract or text of the work they cite. A separate fact-check agent then re-checked 50 claims against their primary sources: 23 flagged as likely to be wrong or out of date (vendor figures, dates, venues) and 27 numbers, three per section, against arXiv abstracts. 43 held and 3 were not in the text. 4 were corrected: a result given to the wrong model variant, two release dates, and two sets of vendor figures that now name their vendor. None had to be removed. A second pass on the two sections added later re-checked 50 more claims, 25 per section: 35 held and 5 were corrected (a benchmark baseline credited to the wrong model, a model-size range attached to the wrong comparison, missing conditions on one result, and two wordings). The other 10 come from official pages that could not be re-read because the page fetch was blocked, so they rest on the research agents' own reading. Other claims were not re-read against their full papers.

## Limitations

- **AI-assisted.** Research agents (Claude models) found, chose and summarized the works, so the synthesis can contain errors of fact or emphasis. Read the cited source before you rely on a claim.
- **One editor.** No second, independent screener checked inclusion; the selection reflects the agents' and the editor's judgement.
- **Breadth over depth.** Each section covers 60 to 90 works, so many good papers are left out.
- **Domains in one section.** Health, legal, finance and the public sector share one section, so it maps each domain's main models, benchmarks and risks rather than reviewing any of them in depth. Regional work is covered only where a public primary source exists.
- **Venues.** Semantic Scholar's venue records lag for recent papers, so some 2026 papers already accepted at a venue still show as arXiv preprints. Venues of works not on arXiv come from their official pages.
- **Benchmarks move.** A benchmark's status (active, saturated or contested) is as the reviewed work reports it in late 2026.
- **Search counts.** The result and kept counts in the search log are as the agents reported them; they were not re-run.
- **Search date.** Searches ran on 2026-12-29; later work is not covered, and citation counts change.

## Tools

The search, selection and verification steps follow the literature-review procedure of Scientific Agent Skills: Kassis, T., Agarwal, V., He, Y., Patel, D., & Brueckner, A. M. (2026). *Scientific Agent Skills: A Library of Procedural Knowledge for Research Agents.* [arXiv:2609.00065](https://arxiv.org/abs/2609.00065).

The architecture diagrams were written as JSON specifications. On a wide screen each one is interactive: Live plays the flow along its arrows, and nodes can be searched, focused and zoomed. Phones, touch screens and print get a static SVG of the same diagram.

## Contributing

The review is open source at [github.com/hoangtuanvu/foundation-models-review](https://github.com/hoangtuanvu/foundation-models-review). Anyone can suggest a paper or report a problem with the issue forms there, or propose an edit as a pull request. Every change passes the same automated checks before it is merged: each work must match its arXiv record (or its page must answer), each citation must resolve, and each link inside the site must work. [CONTRIBUTING.md](https://github.com/hoangtuanvu/foundation-models-review/blob/main/CONTRIBUTING.md) explains how. The text, data and diagrams are licensed under CC BY 4.0, and the code under the MIT licence.
