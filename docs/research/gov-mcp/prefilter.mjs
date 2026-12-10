// The keyword pre-filter used on 2026-12-08 to cut 2,477 candidates to 787 groups.
// Copied verbatim from index-guy's terminal run. A candidate was kept when
// K[candidate.country].test(candidate.name + " " + candidate.description) was true.
// Groups were then keyed by repo: (url || name), lowercased, without "git+", ".git", a trailing "/",
// and with "https://github.com/" replaced by "gh:"; keyed per country as `${country}|${repo}`.
// BR was split in two halves (BR-a, BR-b) by array order after grouping.

export const K = {
  CL: /\b(sii|servicio de impuestos|clave ?[uú]nica|mercado ?p[uú]blico|chilecompra|cmf|fonasa|registro civil|pjud|poder judicial|contralor|boleta|dte|f29|f22|rut\b|bcn|ley chile|leychile|sence|afc|chile)/i,
  BR: /(receita|gov\.?br|nf-?e|nfs-?e|esocial|sefaz|inss|cnpj|\bcpf\b|simples nacional|\bdas\b|irpf|pgfn|datajud|dou\b|di[aá]rio oficial|transpar[eê]ncia|ibge|bacen|banco central do brasil|siafi|tse\b|brasil)/i,
  MX: /(\bsat\b|cfdi|curp|imss|infonavit|\brfc\b|factura|m[eé]xico|issste|gob\.mx|dof\b|banxico|inegi)/i,
  IN: /(aadhaar|uidai|digilocker|\bgst|income ?tax|itr\b|epfo|umang|mca21|\bpan\b|data\.gov\.in|india|indian|ondc|upi\b|npci|e-?way bill|irctc|rbi\b)/i,
};

export const groupKey = (x) =>
  (x.url || x.name).toLowerCase().replace(/^git\+/, '').replace(/\.git$/, '').replace(/\/$/, '').replace(/^https?:\/\/(www\.)?github\.com\//, 'gh:');

// Run: node docs/research/gov-mcp/prefilter.mjs
// Applies the filter to candidates.json, groups the hits and compares them with raw-labels.json.
if (import.meta.url === `file://${process.argv[1]}`) {
  const fs = await import('node:fs');
  const here = new URL('.', import.meta.url).pathname;
  const { candidates } = JSON.parse(fs.readFileSync(here + 'candidates.json', 'utf8'));
  const groups = new Map();
  for (const c of candidates) {
    if (!K[c.country].test(`${c.name} ${c.description}`)) continue;
    const key = `${c.country}|${groupKey(c)}`;
    if (!groups.has(key)) groups.set(key, { key: groupKey(c), country: c.country });
  }
  const byCountry = {};
  for (const g of groups.values()) byCountry[g.country] = (byCountry[g.country] || 0) + 1;
  const labeled = JSON.parse(fs.readFileSync(here + 'raw-labels.json', 'utf8'));
  const have = new Set(labeled.map(r => `${r.country}|${r.key}`));
  const made = new Set(groups.keys());
  console.log('groups', groups.size, byCountry);
  console.log('in raw-labels but not reproduced', [...have].filter(k => !made.has(k)).length);
  console.log('reproduced but not in raw-labels', [...made].filter(k => !have.has(k)).length);
}
