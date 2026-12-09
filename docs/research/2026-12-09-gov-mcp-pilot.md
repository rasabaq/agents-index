# Government MCP servers: pilot in Chile, Brazil, Mexico and India

Checked 2026-12-09. Research only: this changes no data file, no page and no score.

## Question

In each country, which MCP servers let an AI agent use a government service, and what can the agent do there? Three levels:

| Class | The agent can |
| --- | --- |
| `own-account-act` | Log in as the person or company and file, issue, pay or cancel something at a government system (an F29, a boleta, an NF-e, a CFDI, a GST return) |
| `own-account-read` | Log in as the person or company and only read their data |
| `public-data` | Read public government data with no login (laws, tenders, company lookups, statistics) |

## Sources

1. The official MCP registry (`registry.modelcontextprotocol.io`), name search.
2. The npm search API, the query `mcp <term>`.
3. GitHub repository search, the first 50 results per term, newest first.

`gov-mcp/collect.mjs` runs the three searches with these terms:

| Country | Terms |
| --- | --- |
| CL | sii, chile, claveunica, clave-unica, mercadopublico, mercado-publico, boleta, cmf, fonasa, registro-civil, pjud |
| BR | receita, govbr, gov-br, brasil, nfe, nfse, esocial, sefaz, inss, cnpj, cpf, simples-nacional |
| MX | cfdi, mexico, curp, imss, infonavit, sat-mx, sat-mexico, rfc |
| IN | aadhaar, digilocker, gst, gstn, incometax, income-tax-india, india, uidai, epfo, umang, mca21 |

The run found 2,477 candidates (CL 475, BR 942, MX 380, IN 680). A keyword pre-filter (`gov-mcp/prefilter.mjs`) kept the candidates whose name or description names an agency or the country, and grouped them by repo: 787 groups (CL 83, BR 415, MX 72, IN 217). Rerun over the same `candidates.json`, it reproduces exactly the 787 groups in `gov-mcp/raw-labels.json`, none missing and none extra. `candidates.json` (1 MB) is not committed; a new `collect.mjs` run returns a newer set.

## Labels and rules

Helpers labeled the 787 groups by reading each README and tool list, following `gov-mcp/SPEC.md`. The main rules:

- A private e-invoicing provider (a Brazilian NF-e issuer, a Mexican PAC, an Indian GSP) counts only when its server submits to the tax authority for the user. Then it is `own-account-act`.
- When unsure, take the lower class. If a repo cannot be read, take the lower class and say so.
- `stale` means no commit since 2025-12-08, or archived.
- Counts are unique publishers, not servers. One publisher can publish dozens of servers (`mcp-dir` publishes over 130 SEFAZ and Receita Federal servers). Copies of the same code and repos of the same provider share a `group` and count once. A publisher counts once in each class where it has a server.

This check added one label, `sandbox-only`: a server that files only against a test system. It is outside the three classes and outside the counts.

## What was checked by hand

- **All 30 `own-account-act` records.** Each README was opened (the npm README or the provider's own page for the six with no GitHub repo) and the tool list read. index-guy checked 8; this check covered the other 24. Results are in `gov-mcp/corrections.json`, one reason per change.
- **The registry flag.** The helpers set `inRegistry` from whether a hit came from the registry search, which matches names only, so servers listed under another name were missed. `gov-mcp/registry.mjs` downloads the full registry (87,170 servers on 2026-12-09) and `gov-mcp/apply.mjs` matches each record to it by registry name, exact GitHub repo URL, npm package, or for other sites the host of the registry's website or remote URL. This set 25 records from false to true. Three act servers sit in the registry under a different repo or none, and were matched by hand: Timbrix (`mx.timbrix/mcp`), IA ERP (`cl.ia-erp/ia-erp`) and the Wasabil plugin (`com.wasabil/mcp`).
- **The mcp-dir SEFAZ batch (137 servers).** Four READMEs read: SP DEC caixa postal, CE DAE, PB DAR, PR guia IPVA. The DEC servers carry a "Leitura e escrita" badge, but the SP one has one tool, `consultar`. The DAE, DAR and IPVA servers say "Somente leitura". No label changed.
- **Two unreadable repos.** `junter1989k-ai/india-invoice-mcp` and `junter1989k-ai/mexico-invoice-mcp` return 404, and their endpoints (`inv-in.wishpool.app`, `inv-mx.wishpool.app`) did not answer on 2026-12-09. Their registry text claims IRN and CFDI issuing. They keep the lower class.
- **Servers published by a government agency.** No server in the registry uses a government domain from the four countries (gob.cl, gov.br, gob.mx, gov.in, nic.in, or an agency's own domain). A web search for each country found one: India's National Statistics Office publishes the eSankhyiki MCP server (`nso-india/esankhyiki-mcp`, beta, public statistics), announced in PIB release 2224472. The keyword search had missed it, so it was added by hand in `gov-mcp/added.json`. No agency server was found in Chile, Brazil or Mexico. This was a search, not a full census.

## Corrections

| Server | Before | After | Why |
| --- | --- | --- | --- |
| `vishnu27597/gstr1-mcp-server` (IN) | act | sandbox-only | Files GSTR-1 only against the GST sandbox |
| `iamafsheenn/itcguard-coderelay5` (IN) | act | sandbox-only | Hackathon prototype on a sandbox |
| FOX NF-e (BR) | act | read | Its site says a person approves the transmission in the portal; the MCP server prepares the note |
| `thiagopatzdorf/nota-aberta` (BR) | act | public-data | The app issues NFS-e, but its MCP server has 4 read-only tax calculator tools |
| `DeHor-Labs/mcp-fiscal-brasil` (BR) | public-data | act | `manifestar_nfe` sends the recipient's manifest event to SEFAZ with the company's A1 certificate. The certificate tools are opt-in; the README's `NFE_AMBIENTE` setting defaults to `producao` |
| `nwerp/…`, `johnmasieroad/…`, `nikolasdehor/mcp-fiscal-brasil` (BR) | 3 publishers | 1 (DeHor-Labs) | Copies of the DeHor-Labs repo, or its old name |
| `bperezpereira/mcp`, `Wasabil-llc/wasabil-claude-plugin` (CL) | 2 publishers | 1 (Wasabil) | Both connect to `mcp.wasabil.com` |
| `nso-india/esankhyiki-mcp` (IN) | missing | public-data | Added by hand; published by the agency |

`cleitonleonel/nfse_manager` calls itself "Servidor MCP Oficial". That means official for its own app; no government published it.

## Results

Unique publishers, not stale. In brackets: how many of them are in the official registry.

| Country | Act | Read | Public data |
| --- | --- | --- | --- |
| CL | 8 (3) | 1 (1) | 27 (9) |
| BR | 16 (8) | 5 (4) | 48 (33) |
| MX | 1 (1) | 1 (0) | 13 (8) |
| IN | 0 (0) | 0 (0) | 25 (16) |

How the act servers log in, per publisher. The `login` field in `labeled.json` holds the same value per server: `user-password`, `digital-certificate` or `provider`.

| Country | The user's own portal password (`user-password`) | The company's own digital certificate (`digital-certificate`) | A private invoicing provider's API key or OAuth (`provider`) |
| --- | --- | --- | --- |
| CL | 4: albertomarturelo/sii, pabloreyespo/sii-mcp, crilam/mcp-sii, TopKreativa/sii-boletas-mcp | 0 | 4: Facturador Pulsando, SharkPOS, Wasabil, IA ERP |
| BR | 1: emissaoja (stores the Emissor Nacional password) | 10: admnwk, DeHor-Labs, cmendezs, Corvo, cleitonleonel, saviski, caffdigitalplatform, mauricio-tonny, andrebassi, linikers | 5: Brasil NFe, usefulapi (m190), CodeSpar (NFe.io and Focus NFe), Arquivix, Stackin |
| MX | 0 | 0 | 1: Timbrix (a PAC) |
| IN | 0 | 0 | 0 |

No act server in the four countries uses an API credential that the agency issues for API use. The certificate is the company's ICP-Brasil A1, the same one its own invoicing software uses; two of the ten (Corvo and andrebassi/nfse-digital) are hosted services that keep the certificate on their side. A provider issues the documents through its own connection to the tax authority and gives the agent a key to its API. We did not check how each provider holds the company's credentials. So the countries are not alike: half of Chile's act publishers take the user's SII password, while 10 of Brazil's 16 sign with the company's own certificate.

The helper spec (`SPEC.md`) had one value, `agency-api-token`, for both an agency-issued key and a provider's key. Every act record that had it is a provider, so `corrections.json` sets those 12 records to `provider`. Read and public-data records keep the helper values.

What this shows, in one line per country:

- **Chile.** Four independent builders issue SII documents (boletas, BHE, F29) by logging in with the user's own SII password. Four invoicing providers do the same through their own API. The SII publishes no agent API.
- **Brazil.** 10 of the 16 talk straight to SEFAZ or the national NFS-e system (Sefin Nacional) and sign with the company's A1 certificate. Seven of those issue notes; the rest send events or cancel. The other 6 go through a provider, or through emissaoja, which stores the Emissor Nacional password.
- **Mexico.** Only Timbrix, a PAC that stamps CFDI with an API key.
- **India.** None in production. The two GST filers found run only against the sandbox. The one agency server (MoSPI) serves public statistics.

A server that logs in with the user's own tax password is a risk to that user. These rows describe what exists; they are not a recommendation to install anything.

## Known limits

- The registry search matches names only, and GitHub search returns 50 results per term. A server whose name and description avoid every term is missed; the MoSPI server is one example.
- PyPI has no search API, so Python-only servers are found only through GitHub.
- Two servers file only against a test system and are left out of the counts: `vishnu27597/gstr1-mcp-server` (GSTR-1 on the GST sandbox) and `iamafsheenn/itcguard-coderelay5` (a hackathon prototype). Either becomes act if it points at the live system; the monthly snapshot should check them.
- `public-data` and `own-account-read` records were labeled by helpers. Only the act records, the registry flag, four mcp-dir servers and the two junter1989k-ai repos were checked by hand.
- A server counts when it exists and is maintained. We did not measure installs or use.

## Files

| File | What it holds |
| --- | --- |
| `gov-mcp/collect.mjs` | The search over the registry, npm and GitHub |
| `gov-mcp/prefilter.mjs` | The keyword pre-filter and grouping rule; run it to compare with `raw-labels.json` |
| `gov-mcp/SPEC.md` | The labeling rules the helpers followed |
| `gov-mcp/raw-labels.json` | The 787 helper-labeled groups, noise included |
| `gov-mcp/corrections.json` | The hand checks: label and group changes, each with a reason |
| `gov-mcp/added.json` | Servers found by hand that the search missed |
| `gov-mcp/registry.mjs` | Downloads the full registry to `registry.json` (16 MB, not committed) |
| `gov-mcp/apply.mjs` | Builds `labeled.json` from the files above and prints the counts |
| `gov-mcp/labeled.json` | The 342 government MCP servers with their final labels |

To rebuild: `node docs/research/gov-mcp/registry.mjs > docs/research/gov-mcp/registry.json`, then `node docs/research/gov-mcp/apply.mjs`. A newer registry can change the registry counts.
