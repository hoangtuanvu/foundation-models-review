# Contributing

Thank you for helping. A literature review goes stale fast, and one maintainer cannot read everything.

## Ways to help

1. **Suggest a paper** with the [Suggest a paper form](https://github.com/hoangtuanvu/foundation-models-review/issues/new?template=suggest-paper.yml). A maintainer or another contributor turns accepted suggestions into entries.
2. **Report a problem** with the [Report a problem form](https://github.com/hoangtuanvu/foundation-models-review/issues/new?template=report-problem.yml): a wrong number, a misread paper, a broken link or a claim that needs a caveat. Link the source that shows the correct fact.
3. **Edit a page.** The "Edit this page" link at the bottom of each page opens its Markdown file in GitHub's editor. GitHub makes a fork for you and opens a pull request.
4. **Add works yourself** by editing a section's file in `research/`, as below.

## Add a work

Each section is one file, `research/<section>.json`. The quickest way is to copy an entry in its `papers` list and change it:

    {
      "key": "guu2020realm",
      "title": "REALM: Retrieval-Augmented Language Model Pre-Training",
      "arxiv": "2002.08909",
      "url": "https://arxiv.org/abs/2002.08909",
      "type": "method",
      "themes": ["rag"],
      "contribution": "Pre-trained a masked language model jointly with a latent Wikipedia retriever, showing that retrieval can be learned during pre-training.",
      "milestone": false
    }

- `key`: the first author's family name, the year and the first meaningful word of the title, in lower case. Prose cites the work as `[@key]`.
- `title`: exactly as the source gives it. The check compares it with arXiv and fails when the ID belongs to a different paper.
- `arxiv` and `url`: the arXiv ID and abstract page when there is one. Otherwise leave out `arxiv`, give the official page (publisher, model card or benchmark site) as `url`, and add `authors` ("First Author, Second Author, Third Author et al.") and `year`. For works on arXiv, the check fills in the authors, year and month.
- `type`: one of `benchmark`, `dataset`, `method`, `model`, `survey` or `system`.
- `themes`: ids from the same file's `themes` list.
- `contribution`: one sentence in plain words: what is new, and the main result with its number when there is one.
- `venue` (optional): where it was published. The check confirms it with Semantic Scholar; an unconfirmed venue shows as "arXiv preprint".
- `milestone`: leave it `false`. The maintainers pick the few works the timeline shows.

Then cite the work where it matters: in its section's summary or theme text in the same file, or in the page's prose in `content/`.

## What the checks do

Every pull request runs four commands, and you can run them yourself (see the README):

| Command | Fails when |
|---|---|
| `npm run ingest` | an arXiv ID is malformed or not found, its title belongs to a different paper, a work lacks its key, title or http(s) URL, or a page outside arXiv does not answer |
| `npm test` | a unit test fails |
| `npm run build` | prose cites a key that no section defines |
| `npm run check` | a link or anchor inside the site is broken |

Please don't commit changes to `data/verification.json`: it caches past answers, and the maintainers refresh it.

## Writing style

- Cite a primary source for each claim, and keep numbers exactly as the source reports them.
- Mark your own reasoning as reasoning, and show disagreement between sources instead of picking one.
- Prefer plain words to hype: "4 points higher on X", not "revolutionary".
- Stay vendor-neutral.

## Diagrams

The maintainers draw the diagrams. To change one, open an issue that says what is wrong or missing. You can also edit its specification in `diagrams/*.json` in a pull request, and a maintainer redraws it.

## Review and licence

A maintainer reviews every pull request, and the checks must pass before it merges. By contributing, you agree that your contribution is licensed under this repository's licences: MIT for code, and Creative Commons Attribution 4.0 for text, data and diagrams.

Be kind and constructive. Harassment or abuse gets you blocked.
