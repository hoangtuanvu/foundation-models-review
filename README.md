# Foundation Models Review

An open literature review of large language models (LLM), vision-language models (VLM), audio-language models (ALM) and speech, and of their use in health, law, finance and the public sector. Every cited work is checked against arXiv or its official source. The site adds interactive architecture diagrams, a timeline per area, benchmark tables and a searchable list of every cited work.

Read it at https://hoangtuanvu.github.io/foundation-models-review/

## Contribute

The review stays useful only while it is complete, current and correct, so help is welcome:

- **Suggest a paper** with the [Suggest a paper form](https://github.com/hoangtuanvu/foundation-models-review/issues/new?template=suggest-paper.yml). You need a GitHub account, not git.
- **Report a problem**, such as a wrong number, a misread paper or a broken link, with the [Report a problem form](https://github.com/hoangtuanvu/foundation-models-review/issues/new?template=report-problem.yml).
- **Edit a page or add works yourself.** Every page has an "Edit this page" link that opens GitHub's editor, and [CONTRIBUTING.md](CONTRIBUTING.md) explains the files.

Every pull request is checked automatically: each cited work against arXiv or its official page, the tests, the build and every link inside the site. A maintainer reviews it, and the site redeploys itself after each merge.

## Build it locally

You need Node.js 26 or later.

    npm ci
    npm run ingest   # checks every work against arXiv and Semantic Scholar; writes data/
    npm test
    npm run build    # writes the site to site/
    npm run check    # checks every link inside site/

Then serve it with `python3 -m http.server -d site` and open http://localhost:8000.

## What is where

| Path | What it holds |
|---|---|
| `research/` | One JSON file per section: its works, themes, benchmarks, timeline and search log. New works go here. |
| `content/` | The prose of each page, in Markdown, citing works as `[@key]`. |
| `data/` | Written by `npm run ingest`. `verification.json` caches what arXiv and Semantic Scholar answered, and `manual-checks.json` records works checked by hand. |
| `diagrams/` | Diagram specifications (`*.json`), their interactive viewers (`html/`) and static images (`svg/`). The maintainers redraw them. |
| `build.mjs`, `lib.mjs`, `src/`, `scripts/`, `test/` | The site generator, its styles and scripts, the checks and their tests. |

## Licence

The code is under the MIT licence ([LICENSE](LICENSE)). The text, data and diagrams are under Creative Commons Attribution 4.0 International ([LICENSE-CONTENT](LICENSE-CONTENT)). Third-party code inside the diagram viewers keeps its own licence, given in each file's notices.

This is an independent review compiled with AI research assistants and checked against arXiv and official sources. It is not an official NVIDIA publication.
