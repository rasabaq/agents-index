// Builds labeled.json from the helper labels (raw-labels.json), the hand corrections
// (corrections.json) and the official MCP registry (registry.json, from registry.mjs).
// Run: node docs/research/gov-mcp/apply.mjs   (writes labeled.json and prints the counts)
import fs from 'node:fs';
const here = new URL('.', import.meta.url).pathname;
const read = f => JSON.parse(fs.readFileSync(here + f, 'utf8'));
// added.json: records found by hand that the keyword search missed.
const raw = [...read('raw-labels.json'), ...read('added.json')];
const fixes = read('corrections.json');
if (!fs.existsSync(here + 'registry.json')) throw new Error('run registry.mjs first (registry.json is not committed: 16 MB)');
const registry = read('registry.json');

const norm = u => (u || '').toLowerCase().trim()
  .replace(/^git\+/, '').replace(/^git@github\.com:/, 'https://github.com/')
  .replace(/^http:\/\//, 'https://').replace(/^https:\/\/www\./, 'https://')
  .replace(/\.git$/, '').replace(/[#?].*$/, '').replace(/\/+$/, '');
const host = u => { try { return new URL(norm(u)).hostname; } catch { return ''; } };
const npmPkg = u => (norm(u).match(/npmjs\.com\/package\/(.+)$/) || [])[1];

const byRepo = new Map(), byPkg = new Map(), byHost = new Map();
const names = new Set(registry.map(s => s.name));
{
  for (const s of registry) {
    if (s.repo) byRepo.set(norm(s.repo), s.name);
    for (const p of s.packages) if (p.startsWith('npm:')) byPkg.set(p.slice(4).toLowerCase(), s.name);
    for (const u of [s.website, ...s.remotes]) if (u) { const h = host(u); if (h && !byHost.has(h)) byHost.set(h, s.name); }
  }
}
// Registry server name -> listed under that name.
// GitHub repo URL -> exact match on the registry's repository.url.
// npm package page -> match on the registry's npm package id.
// Any other site -> match on the host of the registry's websiteUrl or remote URL.
function registryMatch(r) {
  // A record whose key or URL is a registry server name came from the registry itself.
  for (const id of [r.key, r.repoUrl]) if (names.has(id)) return { by: 'name', name: id };
  const u = norm(r.repoUrl);
  if (/^https:\/\/github\.com\//.test(u)) {
    const id = u.split('/').slice(0, 5).join('/');
    return byRepo.has(id) ? { by: 'repo', name: byRepo.get(id) } : null;
  }
  const pkg = npmPkg(r.repoUrl);
  if (pkg) return byPkg.has(pkg) ? { by: 'npm', name: byPkg.get(pkg) } : null;
  const h = host(r.repoUrl);
  return byHost.has(h) ? { by: 'domain', name: byHost.get(h) } : null;
}

const out = raw.map(r => {
  const fix = fixes[r.key] || {};
  const rec = { ...r, ...fix.set, checkedByHand: !!fix.checked };
  if (fix.reason) rec.correction = fix.reason;
  if (rec.label !== 'not-gov' && rec.label !== 'not-mcp') {
    const m = registryMatch(rec) || (fix.registry && { by: 'hand', name: fix.registry });
    rec.inRegistry = !!m;
    if (m) { rec.registryName = m.name; rec.registryMatch = m.by; }
  }
  return rec;
});
const unknown = Object.keys(fixes).filter(k => !raw.some(r => r.key === k));
if (unknown.length) throw new Error('corrections for unknown keys: ' + unknown.join(', '));
// labeled.json keeps the government MCP servers (the three classes and sandbox-only); raw-labels.json keeps the noise.
const kept = out.filter(r => !['not-gov', 'not-mcp'].includes(r.label));
fs.writeFileSync(here + 'labeled.json', JSON.stringify(kept, null, 2) + '\n');

// Counts: unique publishers (the "group" field merges copies and one provider's repos), not stale.
const labels = ['own-account-act', 'own-account-read', 'public-data'];
const rows = {};
for (const c of ['CL', 'BR', 'MX', 'IN']) {
  rows[c] = {};
  for (const l of labels) {
    const s = out.filter(r => r.country === c && r.label === l && !r.stale);
    const pubs = rs => new Set(rs.map(r => (r.group || r.publisher).toLowerCase())).size;
    rows[c][l] = pubs(s);
    rows[c][l.replace('own-account-', '') + ' in registry'] = pubs(s.filter(r => r.inRegistry));
  }
}
console.table(rows);
