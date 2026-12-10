# Agent Index

[![Live site](https://img.shields.io/badge/live-agentindex.art-ff2d87)](https://agentindex.art)
[![CI](https://github.com/rasabaq/agents-index/actions/workflows/ci.yml/badge.svg)](https://github.com/rasabaq/agents-index/actions/workflows/ci.yml)
[![Code: MIT](https://img.shields.io/badge/code-MIT-blue)](LICENSE)
[![Data: CC BY 4.0](https://img.shields.io/badge/data-CC%20BY%204.0-lightgrey)](data/LICENSE)

Not how much AI a country has, but **what AI agents can actually do there**.

[![The Agent Index home page](docs/images/hero.png)](https://agentindex.art)

In the US, an AI agent can buy from a merchant inside a chat assistant. In Chile, can it? This index tracks concrete agent capabilities country by country. Every status cites a source, and the countries are ranked by what agents can do for ordinary people and businesses.

**[Open the Agent Index at agentindex.art →](https://agentindex.art)**

## A quick tour

| | |
| --- | --- |
| [![World map with each tracked country and its score](docs/images/map.png)](https://agentindex.art/#v-map) | [![Country view for the United States: score, what works today and what does not yet](docs/images/console.png)](https://agentindex.art/#country=US) |
| **World map.** Where agents can act today. A brighter country has a higher score. | **Country view.** How many things work today and what agents cannot do yet, then everyday errands step by step: what an agent does, where it helps and what you still do. Every item links to its sources. |

## How it works

```mermaid
flowchart LR
  A["data/*.json<br/>status + sources"] --> B["src/observatory.js<br/>scoring + validation"]
  B --> C["agentindex.art<br/>map, console, charts"]
  B --> D["npm test / validate<br/>CI on every PR"]
```

Each country gets a status for every capability: Live, Limited, Announced or Not yet. The score is the share of capabilities that work today. See [docs/methodology.md](docs/methodology.md) for the details.

## Run it

```sh
npm start          # serves the site on http://localhost:8080
npm test           # scoring and validation tests
npm run validate   # checks every data file and prints the ranking
npm run check-links  # fails on dead source links (404/410)
npm run refresh-repos  # measures the open-source repos: stars, installs, last commit
npm run refresh-sites  # reads each company homepage for its logo
npm run changes      # writes what changed (data/changes.json, changes.xml) from the git history
```

The site has no build step and no dependencies. Node 20 or later runs the checks.

## Layout

| Path | What it holds |
| --- | --- |
| `data/meta.json` | Countries, categories and the `asOf` date |
| `data/adoption.json` | How many people use AI in each country, from Microsoft and Anthropic. Shown beside the index, never scored |
| `data/assistants.json` | Which agent features of the big AI assistants work in each country, with its own `asOf`. Shown on the countries page, never scored |
| `data/gov-mcp.json` | Government MCP servers in the pilot countries, counted by builder, written by `scripts/gov-mcp.mjs` from `docs/research/gov-mcp/labeled.json`. Shown on the countries page, never scored |
| `data/agent-rules.json` | Company rules on third-party AI agents: each stance with an exact quote, its source, how far it reaches and what kind of text it is. Shown on the companies page, never scored |
| `data/<category>.json` | Capabilities, the status in each country with sources, and the companies that enable them |
| `src/observatory.js` | Scoring and validation, shared by the site and Node |
| `src/adoption.js` | Checks `data/adoption.json`, ranks the countries on it, and writes the "agents vs people" sentence |
| `src/assistants.js` | Checks `data/assistants.json`: the same cell rules as the category files |
| `src/agent-rules.js`, `src/cards.js` | Checks `data/agent-rules.json` and draws the "Rules on agents" cards; the card frame both card sections share |
| `src/gov-mcp.js` | Counts `labeled.json` into `data/gov-mcp.json`, checks it, and draws the "Agents and the state" cards |
| `src/feed.js`, `src/csv.js` | What changed, one row per move for the home page; and every cell as a CSV file for the footer's Download CSV |
| `src/errands.js`, `src/icons.js` | The everyday errands (the checks each step uses) and the twelve pixel icons, one per category |
| `docs/methodology.md` | How the data is collected and scored |
| `llms.txt` | A plain guide for AI assistants: what the index is, how a cell reads, and a link to every data file. A test keeps it in step with `data/` |
| `index.html` | The home page, top to bottom: the hero, the world map, the console (country view, country picker, the errands, then the matrix, closed), Compare two countries, Who builds it, and one line on the method with what changed lately |
| `countries.html` | One fact sheet per country: a rail of every country, then the chosen one's verdict, gap reasons, facts, who uses AI there (with a chart of every country), its region compared by theme, which assistant features work there, every check by area, and its companies (`#country=CL`). Below it, "Agents and the state": cards on government MCP servers in the pilot countries (`#state`) |
| `companies.html` | The companies table, "Rules on agents" (cards on company rules about AI agents, `#rules-on-agents`), the flows chart and the open-source table |
| `app.js`, `hero.js`, `countries.js`, `lists.js` | The console, the hero, the countries page and the companies page tables |
| `overview.js` | The home country view's overview: a mosaic of every check by gap reason, and the small fingerprint beside the country name |
| `data.js`, `ui.js`, `detail.js` | The data, fetched once per page, the small helpers every page shares, and the cell detail dialog of the home and countries pages |
| `charts/charts.js`, `charts/viz-*.js` | The three charts (map, compare, flows): `charts.js` draws each chart into its `<section data-chart="<id>">` slot in `index.html` or `companies.html` |
| `styles.css`, `console.css`, `hero.css`, `countries.css`, `charts/charts.css` | Shared tokens, then the home page parts, the countries page and the chart windows |
| `scripts/` | Data checks and refresh scripts run by `npm` |
| `test/` | Node tests for scoring, validation and the data |

## Update the data

1. Edit a category file in `data/`. Every Live, Limited or Announced cell needs a source URL. Add `"confidence": "low"` when the sources are thin.
2. Bump `asOf` in `data/meta.json`. No source date may be later than `asOf`.
3. Run `npm run validate`.

To add an open-source repo, add it to `repos[]` in the category file it serves, with `repo` ("owner/name"), `name`, `role`, `capabilities`, and its `packages` (`npm`, `pypi` or `packagist`) and Docker Hub `images` if it ships any. Then run `npm run refresh-repos <category>` to fill its `usage` from GitHub, npm, PyPI, Packagist and Docker Hub.

Every company has a `url` (the source for what it does) and a `homepage` (its own site). Its `markets` cover all its `capabilities`; when one capability works in fewer markets, add `"marketsByCapability": { "<capability id>": ["BR", "IN"] }`. Run `npm run refresh-sites <category>` to store the logo from its homepage in `icon`: the apple-touch-icon, else the largest icon link, else `/favicon.ico`. Sites that block scripts get `null`, and the page shows a monogram. Repo logos are the GitHub owner's avatar, so they need no data.

## Contribute

See [CONTRIBUTING.md](CONTRIBUTING.md). To report a wrong status, open a [data correction](https://github.com/rasabaq/agents-index/issues/new?template=data-correction.yml), or use "Suggest a correction" on any cell of the site.

## License

- Code: [MIT](LICENSE).
- Data in `data/`: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (see [data/LICENSE](data/LICENSE)). You may reuse it with credit to the Agent Index.
