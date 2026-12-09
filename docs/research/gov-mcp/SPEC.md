# Labeling spec: government MCP servers pilot (Agent Index)

Agent Index (agentindex.art) tracks what AI agents can do per country. Pilot question: per country, which community or official MCP servers let an AI agent use GOVERNMENT services (tax, ID, procurement, courts, social security, registries, laws, statistics, central bank).

Input: a JSON array of candidate groups `{key, country, entries:[{source: registry|npm|github, name, description, url, pushedAt, date, archived, stars}]}`. One group = one repo or package. Many are noise from keyword search.

Output: a JSON array with exactly one record per input group, same order:
`{key, country, label, publisher, repoUrl, agency, services, lastCommit, stale, login, inRegistry, evidence}`

## label (exactly one)
- `not-mcp`: not an MCP server (library, CLI, list, tutorial, awesome-list).
- `not-gov`: MCP server but not a government service (stock market, private SaaS such as Siigo/Bling/Omie/Tally, weather, a bank's private API). Private e-invoice or tax PROVIDERS (PACs in Mexico, GSPs in India, NF-e emitters in Brazil) count as `not-gov` UNLESS the server files, stamps or submits to the tax authority on the user's behalf; then label it by that (usually `own-account-act`).
- `public-data`: government data with no user login (laws, tenders, public company/CNPJ/RUT lookups, statistics, open data portals).
- `own-account-read`: logs in as the user or company to the government service and only reads their data.
- `own-account-act`: logs in as the user or company and files, pays, issues or submits something to the government service (tax return, F29, NF-e emission to SEFAZ, CFDI stamping, GST filing, e-way bill).

When unclear, choose the LOWER class: act > read > public-data. If unsure it is government at all, `not-gov`. Decide from the README and code, not the one-line description.

## other fields
- `publisher`: GitHub owner, or npm/registry namespace.
- `repoUrl`: GitHub URL if any, else npm or registry URL.
- `agency`: e.g. SII, Receita Federal, SEFAZ, SAT, GSTN, UIDAI. `null` for not-gov/not-mcp.
- `services`: short list, e.g. ["F29", "boletas"].
- `login`: `none` | `agency-api-token` (official API key/OAuth issued for API use, incl. via an authorized provider) | `user-password` (the user's own portal password, or scraping a logged-in portal) | `digital-certificate` | `unknown`.
- `lastCommit`: YYYY-MM-DD of last push (`gh api repos/OWNER/REPO --jq .pushed_at`). For not-mcp/not-gov you may use the entry's pushedAt/date or null.
- `stale`: true if lastCommit is before 2025-12-08 or the repo is archived.
- `inRegistry`: true if any entry has source `registry`.
- `evidence`: one short phrase (max 25 words) from or paraphrasing the README that justifies the label.

## method
1. Triage by name and description. Label obvious noise without opening anything.
2. For everything plausibly government AND MCP, read the README: `gh api repos/OWNER/REPO/readme -H 'Accept: application/vnd.github.raw' | head -150` (gh is logged in). npm only: `curl -s https://registry.npmjs.org/PKG | jq -r .readme | head -150`. Look at the tool list to decide read vs act.
3. If one publisher has many near-identical servers (e.g. io.github.mcp-dir publishes many Receita Federal servers), read 2 representatives and apply the same label to the rest, with "batch" in evidence.
4. Never invent. If you cannot read a repo, use the lower class and evidence "README not readable".
5. Do not modify any git repo. Write only your output file. Verify it parses and the record count equals the input group count.

Reply with: counts per label, and the most notable `own-account-act` and `own-account-read` servers (repoUrl + one line each, max 8).
