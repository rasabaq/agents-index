// Collects candidate MCP servers for government services in the pilot countries.
// Sources: the official MCP registry (name search), the npm search API and GitHub repository search.
// It only collects candidates. A person labels each one by reading its README and code (see docs/research/2026-12-09-gov-mcp-pilot.md).
//
// Run: GITHUB_TOKEN=$(gh auth token) node docs/research/gov-mcp/collect.mjs > docs/research/gov-mcp/candidates.json

const TERMS = {
  CL: ['sii', 'chile', 'claveunica', 'clave-unica', 'mercadopublico', 'mercado-publico', 'boleta', 'cmf', 'fonasa', 'registro-civil', 'pjud'],
  BR: ['receita', 'govbr', 'gov-br', 'brasil', 'nfe', 'nfse', 'esocial', 'sefaz', 'inss', 'cnpj', 'cpf', 'simples-nacional'],
  MX: ['cfdi', 'mexico', 'curp', 'imss', 'infonavit', 'sat-mx', 'sat-mexico', 'rfc'],
  IN: ['aadhaar', 'digilocker', 'gst', 'gstn', 'incometax', 'income-tax-india', 'india', 'uidai', 'epfo', 'umang', 'mca21'],
};

const GH = process.env.GITHUB_TOKEN;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url, headers = {}) {
  for (let i = 0; i < 3; i++) {
    const res = await fetch(url, { headers: { 'user-agent': 'agentindex-research', ...headers } });
    if (res.ok) return res.json();
    if (res.status === 403 || res.status === 429) { await sleep(20000); continue; }
    throw new Error(`${res.status} ${url}`);
  }
  throw new Error(`rate limited: ${url}`);
}

async function registry(term) {
  const out = [];
  let cursor = '';
  do {
    const u = `https://registry.modelcontextprotocol.io/v0/servers?search=${encodeURIComponent(term)}&version=latest&limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`;
    const d = await getJson(u);
    for (const { server: s } of d.servers || []) {
      out.push({
        source: 'registry', id: `registry:${s.name}`, name: s.name, description: s.description || '',
        url: s.repository?.url || s.websiteUrl || '', inRegistry: true,
      });
    }
    cursor = d.metadata?.nextCursor || '';
  } while (cursor);
  return out;
}

async function npm(term) {
  const d = await getJson(`https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(`mcp ${term}`)}&size=50`);
  return (d.objects || [])
    .map(({ package: p }) => ({
      source: 'npm', id: `npm:${p.name}`, name: p.name, description: p.description || '',
      url: p.links?.repository || p.links?.npm || '', date: p.date,
    }))
    .filter((c) => /mcp/i.test(`${c.name} ${c.description}`));
}

async function github(term) {
  if (!GH) return [];
  const q = encodeURIComponent(`${term.replace(/-/g, ' ')} mcp in:name,description,readme`);
  const d = await getJson(`https://api.github.com/search/repositories?q=${q}&per_page=50&sort=updated`, {
    authorization: `Bearer ${GH}`, accept: 'application/vnd.github+json',
  });
  await sleep(2500); // search API: 30 requests a minute
  return (d.items || []).map((r) => ({
    source: 'github', id: `github:${r.full_name.toLowerCase()}`, name: r.full_name, description: r.description || '',
    url: r.html_url, pushedAt: r.pushed_at, stars: r.stargazers_count, archived: r.archived,
  }));
}

const found = new Map();
for (const [country, terms] of Object.entries(TERMS)) {
  for (const term of terms) {
    for (const fn of [registry, npm, github]) {
      let hits = [];
      try { hits = await fn(term); } catch (e) { console.error(String(e)); }
      for (const h of hits) {
        const key = `${country}|${h.id}`;
        const prev = found.get(key);
        if (prev) prev.terms = [...new Set([...prev.terms, term])];
        else found.set(key, { country, ...h, terms: [term] });
      }
    }
  }
}

console.log(JSON.stringify({ collectedAt: new Date().toISOString().slice(0, 10), terms: TERMS, candidates: [...found.values()] }, null, 1));
