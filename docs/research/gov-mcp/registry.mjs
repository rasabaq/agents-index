// Downloads the full official MCP registry list (latest version of every server)
// and writes registry.json: [{name, repo, website, remotes, packages}].
// Run: node docs/research/gov-mcp/registry.mjs > docs/research/gov-mcp/registry.json
const BASE = 'https://registry.modelcontextprotocol.io/v0/servers?version=latest&limit=100';
const out = [];
let cursor = null;
for (let page = 0; page < 2000; page++) {
  const url = cursor ? `${BASE}&cursor=${encodeURIComponent(cursor)}` : BASE;
  let res;
  for (let tries = 0; tries < 4; tries++) {
    res = await fetch(url);
    if (res.ok) break;
    await new Promise(r => setTimeout(r, 2000 * (tries + 1)));
  }
  if (!res.ok) throw new Error(`${res.status} on ${url}`);
  const body = await res.json();
  for (const item of body.servers || []) {
    const s = item.server || item;
    out.push({
      name: s.name,
      repo: s.repository?.url || null,
      website: s.websiteUrl || null,
      remotes: (s.remotes || []).map(r => r.url),
      packages: (s.packages || []).map(p => `${p.registryType}:${p.identifier}`),
    });
  }
  cursor = body.metadata?.nextCursor || body.metadata?.next_cursor;
  if (!cursor) break;
}
process.stderr.write(`${out.length} servers\n`);
console.log(JSON.stringify(out));
