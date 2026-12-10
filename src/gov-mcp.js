// Government MCP servers (data/gov-mcp.json): open-source servers that let an AI agent use a government service,
// counted by builder, for the pilot countries. It sits beside the index as context and never changes a score.
// The counts come from docs/research/gov-mcp/labeled.json (see docs/research/2026-12-09-gov-mcp-pilot.md);
// scripts/gov-mcp.mjs writes them. Shared by the countries page and Node (validate, tests).
import { esc, flag } from '../ui.js';
import { join } from './observatory.js';

export const LABELS = ['own-account-act', 'own-account-read', 'public-data'];
// How a server that acts for you logs in. "agency-api" is a credential the agency itself issues for agents; no
// pilot server uses one, and the cards show it as an empty door.
export const LOGINS = ['user-password', 'digital-certificate', 'provider', 'agency-api'];

const key = (r) => (r.group || r.publisher).toLowerCase();
const uniq = (rs) => new Set(rs.map(key)).size;

// The counts per country, by unique publisher (the "group" field merges copies), leaving out stale servers and
// those that only work against a test system. Each publisher's login is the one on its servers.
export function summarize(labeled, codes) {
  const out = {};
  for (const code of codes) {
    const rows = labeled.filter((r) => r.country === code && !r.stale && LABELS.includes(r.label));
    const by = (label) => rows.filter((r) => r.label === label);
    const act = by('own-account-act');
    const login = Object.fromEntries(LOGINS.map((l) => [l, 0]));
    for (const k of new Set(act.map(key))) {
      const l = act.find((r) => key(r) === k).login;
      login[l === 'agency-api-token' ? 'agency-api' : l] += 1;
    }
    out[code] = {
      act: uniq(act),
      read: uniq(by('own-account-read')),
      publicData: uniq(by('public-data')),
      actServers: act.length,
      actLogin: login,
      statePublished: rows.filter((r) => r.agencyPublished).map((r) => ({ publisher: r.publisher, label: r.label, url: r.repoUrl, agency: r.agency ?? null })),
    };
  }
  return out;
}

export function checkGovMcp(meta, gov) {
  const errors = [];
  const where = 'gov-mcp.json';
  if (!gov) return [`${where}: missing`];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(gov.collectedAt ?? '')) errors.push(`${where}: "collectedAt" must be a YYYY-MM-DD date`);
  else if (gov.collectedAt > meta.asOf) errors.push(`${where}: "collectedAt" ${gov.collectedAt} is after asOf ${meta.asOf}`);
  if (!gov.about || !gov.report) errors.push(`${where}: needs "about" and "report"`);
  const codes = meta.countries.map((c) => c.code);
  for (const [code, c] of Object.entries(gov.countries ?? {})) {
    const at = `${where}/${code}`;
    if (!codes.includes(code)) errors.push(`${where}: unknown country "${code}"`);
    for (const f of ['act', 'read', 'publicData', 'actServers']) if (!Number.isInteger(c[f]) || c[f] < 0) errors.push(`${at}: "${f}" needs a whole number of 0 or more`);
    const sum = LOGINS.reduce((n, l) => n + (c.actLogin?.[l] ?? NaN), 0);
    if (sum !== c.act) errors.push(`${at}: the logins add up to ${sum}, not the ${c.act} publishers that act`);
    if (!gov.agency?.[code]?.short || !gov.agency[code].long) errors.push(`${at}: needs a short and a long agency name in "agency"`);
    for (const s of c.statePublished ?? []) if (!/^https:\/\//.test(s.url ?? '')) errors.push(`${at}: a state-published server needs an https url`);
  }
  if (!Object.keys(gov.countries ?? {}).length) errors.push(`${where}: needs at least one country`);
  const ex = gov.example;
  if (ex && (!/^https:\/\//.test(ex.url ?? '') || !ex.turns?.length)) errors.push(`${where}: the example needs an https url and turns`);
  return errors;
}

/* ---------- Cards ---------- */

// Colours for each door; the agency's own door is green, empty in every pilot country.
const DOOR = {
  'user-password': { c: '#ff2e88', label: 'Your own password', note: 'your portal login' },
  'digital-certificate': { c: '#f4f1ee', label: 'Company certificate', note: 'its digital signature' },
  provider: { c: '#5ec8ff', label: 'Private provider', note: "the provider's own link" },
  'agency-api': { c: '#7cf29a', label: 'Official agent access', note: 'issued by the state' },
};
const GREY = '#3a3b47', MUTED = '#7e8192', AMBER = '#ffb672';

// Card number (001, 002 …) in the order govCards draws them.
let cardNo = 0;
const card = ({ title, sub, viz, src }) => {
  cardNo += 1;
  return `<article class="gm-card"><div class="gm-head"><h3>${title}</h3><span class="gm-i" aria-hidden="true">${String(cardNo).padStart(3, '0')}</span></div>${sub ? `<p class="gm-sub">${sub}</p>` : ''}<div class="gm-viz">${viz}</div><p class="gm-foot"><span>Agent Index</span><span>${src}</span></p></article>`;
};
const box = (x, y, w, h, inner, { stroke = '#2a2b38', dash = false } = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="#0b0c13" stroke="${stroke}"${dash ? ' stroke-dasharray="3 3"' : ''}/>${inner}`;

// An agent on the left, the four doors in the middle (line width by count), the agency on the right.
function flow(name, agency, login) {
  const W = 340, H = 250, aw = 54, dx = 92, dw = 156, gx = W - 62, gw = 62, cy = H / 2;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(name)}: ${LOGINS.map((l) => `${DOOR[l].label} ${login[l]}`).join(', ')}">`;
  LOGINS.forEach((l, i) => {
    const d = DOOR[l], v = login[l], y0 = 20 + i * 58, y = y0 + 19, col = v ? d.c : GREY, w = v ? 1.2 + v * 0.85 : 1;
    const curve = (mid) => `M${aw},${cy} C${aw + 28},${cy} ${dx - 28},${y} ${dx},${y} ${mid}${dx + dw},${y} C${dx + dw + 26},${y} ${gx - 26},${cy} ${gx},${cy}`;
    s += `<path d="${curve('M')}" fill="none" stroke="${col}" stroke-opacity="${v ? 0.55 : 1}" stroke-width="${w}"${v ? '' : ' stroke-dasharray="3 4"'}/>`;
    if (v) {
      // Up to six dots run along the line, through the door (L) instead of jumping over it (M).
      for (let k = 0; k < Math.min(v, 6); k++) s += `<circle class="gm-move" r="2.4" fill="${d.c}"><animateMotion dur="${3.2 + i * 0.3}s" begin="${(-k * 3.2) / Math.min(v, 6)}s" repeatCount="indefinite" path="${curve('L')}"/></circle>`;
    }
    s += box(dx, y0, dw, 38, `<text x="${dx + 10}" y="${y0 + 16}" font-size="11" fill="${v ? '#ddd' : MUTED}">${d.label}</text><text x="${dx + 10}" y="${y0 + 30}" font-size="9.5" fill="${MUTED}">${d.note}</text><text x="${dx + dw - 10}" y="${y0 + 26}" text-anchor="end" font-size="18" fill="${v ? d.c : MUTED}">${v}</text>`, { stroke: v ? `${d.c}66` : '#2a2b38', dash: !v });
  });
  s += box(0, cy - 20, aw, 40, `<text x="${aw / 2}" y="${cy - 3}" text-anchor="middle" font-size="11" fill="#eee">AI</text><text x="${aw / 2}" y="${cy + 11}" text-anchor="middle" font-size="11" fill="#eee">agent</text>`);
  s += box(gx, cy - 20, gw, 40, `<text x="${gx + gw / 2}" y="${cy + 4}" text-anchor="middle" font-size="11" fill="#eee">${esc(agency)}</text>`, { stroke: '#444' });
  return `${s}</svg>`;
}

const doorWords = { 'user-password': 'with your own password', 'digital-certificate': "with the company's certificate", provider: 'through a private provider', 'agency-api': 'through an official door' };
// The title names the most used door (the first in LOGINS order on a tie) and how big its share is.
export function topDoor(login) {
  return LOGINS.reduce((a, l) => (login[l] > login[a] ? l : a), LOGINS[0]);
}
export function flowTitle(name, login) {
  const all = LOGINS.reduce((s, l) => s + login[l], 0), top = topDoor(login), share = login[top] / all;
  const many = share > 0.5 ? 'most' : share === 0.5 ? 'half' : 'the largest group';
  return `In ${name}, ${many} get in ${doorWords[top]}`;
}

function rings(rows) {
  const cols = 2, h = 150, H = Math.ceil(rows.length / cols) * h + 30;
  let s = `<svg viewBox="0 0 320 ${H}" role="img" aria-label="${rows.map((r) => `${esc(r.name)}: ${r.act} of ${r.act + r.read + r.publicData} act for you`).join('; ')}">`;
  rows.forEach((r, i) => {
    const cx = 80 + (i % cols) * 160, cy = 64 + Math.floor(i / cols) * h, R = 46, t = r.act + r.read + r.publicData, C = 2 * Math.PI * R;
    const seg = (v, off, col) => (v && t ? `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${col}" stroke-width="10" stroke-dasharray="${Math.max(0, (v / t) * C - 2)} ${C}" stroke-dashoffset="${(-off / t) * C}" transform="rotate(-90 ${cx} ${cy})"/>` : '');
    s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#1c1d27" stroke-width="10"/>${seg(r.publicData, r.act + r.read, GREY)}${seg(r.read, r.act, '#f4f1ee')}${seg(r.act, 0, AMBER)}`;
    s += `<text x="${cx}" y="${cy + 2}" text-anchor="middle" font-size="22" fill="#f4f1ee">${r.act}</text><text x="${cx}" y="${cy + 17}" text-anchor="middle" font-size="9.5" fill="${MUTED}">act, of ${t}</text>`;
    s += `<text x="${cx}" y="${cy + R + 22}" text-anchor="middle" font-size="12" fill="#ddd">${esc(r.name)}</text>`;
  });
  const y = H - 8;
  s += `<g font-size="10" fill="${MUTED}"><circle cx="40" cy="${y - 3}" r="4" fill="${AMBER}"/><text x="48" y="${y}">acts for you</text><circle cx="135" cy="${y - 3}" r="4" fill="#f4f1ee"/><text x="143" y="${y}">reads</text><circle cx="195" cy="${y - 3}" r="4" fill="${GREY}"/><text x="203" y="${y}">public data only</text></g>`;
  return `${s}</svg>`;
}

function stateRows(rows) {
  const bld = (x, y, on) => `<g transform="translate(${x},${y})" fill="none" stroke="${on ? '#7cf29a' : GREY}" stroke-width="1.4"${on ? '' : ' stroke-dasharray="2 3"'}><path d="M0 14 L22 2 L44 14 Z"/><path d="M5 16 V36 M15 16 V36 M29 16 V36 M39 16 V36"/><path d="M-2 38 H46"/></g>`;
  let s = `<svg viewBox="0 0 320 ${rows.length * 58 + 10}" role="img" aria-label="Servers published by each government: ${rows.map((r) => `${esc(r.name)} ${r.statePublished.length}`).join(', ')}">`;
  rows.forEach((r, i) => {
    const y = 6 + i * 58, v = r.statePublished.length, s0 = r.statePublished[0];
    const what = v ? `${(s0.agency ?? s0.publisher).split(' (')[0]} · ${s0.label === 'public-data' ? 'public data only' : s0.label === 'own-account-read' ? 'reads your account' : 'acts for you'}` : 'none found';
    s += `<rect x="4" y="${y}" width="312" height="48" rx="10" fill="#0b0c13" stroke="#1f202b"/>${bld(16, y + 5, v > 0)}`;
    s += `<text x="76" y="${y + 21}" font-size="12.5" fill="#eee">${esc(r.name)}</text><text x="76" y="${y + 37}" font-size="10" fill="${MUTED}">${esc(what)}</text>`;
    s += `<text x="300" y="${y + 31}" text-anchor="end" font-size="22" fill="${v ? '#7cf29a' : MUTED}">${v}</text>`;
  });
  return `${s}</svg>`;
}

function mix(rows) {
  const act = rows.filter((r) => r.act);
  let y = 22, s = '';
  for (const r of act) {
    s += `<text x="4" y="${y}" font-size="12.5" fill="#eee">${esc(r.name)}</text><text x="316" y="${y}" text-anchor="end" font-size="11" fill="${MUTED}">${r.act} act</text>`;
    let k = 0;
    for (const l of LOGINS) for (let j = 0; j < r.actLogin[l]; j++, k++) s += `<circle cx="${10 + (k % 16) * 19}" cy="${y + 18 + Math.floor(k / 16) * 19}" r="7" fill="${DOOR[l].c}"/>`;
    y += 44 + Math.floor(Math.max(r.act - 1, 0) / 16) * 19;
  }
  const used = LOGINS.filter((l) => act.some((r) => r.actLogin[l]));
  let x = 10;
  s += `<g font-size="10" fill="${MUTED}">${used.map((l) => { const t = `<circle cx="${x}" cy="${y - 3}" r="4" fill="${DOOR[l].c}"/><text x="${x + 8}" y="${y}">${DOOR[l].label.toLowerCase()}</text>`; x += DOOR[l].label.length * 5 + 22; return t; }).join('')}</g>`;
  return `<svg viewBox="0 0 320 ${y + 8}" role="img" aria-label="${act.map((r) => `${esc(r.name)}: ${LOGINS.filter((l) => r.actLogin[l]).map((l) => `${r.actLogin[l]} ${DOOR[l].label.toLowerCase()}`).join(', ')}`).join('; ')}">${s}</svg>`;
}

function chat(ex) {
  const turns = ex.turns.map((t) => `<p class="gm-bub ${t.who === 'you' ? 'you' : 'ai'}">${esc(t.text)}</p>`).join('');
  const chips = ex.chips.map((c) => `<span class="gm-chip"><i style="background:${c.tone === 'risk' ? DOOR['user-password'].c : c.tone === 'safe' ? '#7cf29a' : MUTED}"></i>${esc(c.text)}</span>`).join('');
  return `<div class="gm-chat">${turns}<div class="gm-chips">${chips}</div></div>`;
}

// The six cards for the "Agents and the state" section. names maps a country code to its name.
export function govCards(gov, names) {
  cardNo = 0;
  const rows = Object.entries(gov.countries).map(([code, c]) => ({ code, name: names[code] ?? code, ...c }));
  const src = `Counted ${gov.collectedAt}`;
  const out = [];
  for (const r of rows.filter((x) => x.act >= 5).sort((a, b) => a.act - b.act)) {
    const top = topDoor(r.actLogin);
    out.push(card({
      title: esc(flowTitle(r.name, r.actLogin)),
      sub: `${r.act} builders whose agent files or issues at ${esc(gov.agency[r.code].long)} for you. ${r.actLogin[top]} log in ${doorWords[top]}.${r.actLogin['agency-api'] ? '' : ' None uses a door the state built for agents.'}`,
      viz: flow(r.name, gov.agency[r.code].short, r.actLogin),
      src: `${flag(r.code)}${src} · by builder`,
    }));
  }
  out.push(card({
    title: 'Most builders stop at public data',
    sub: rows.map((r) => `${esc(r.name)} ${r.act} of ${r.act + r.read + r.publicData}`).join(' · ') + ' act for you.',
    viz: rings(rows),
    src: `${src} · by builder`,
  }));
  const published = rows.reduce((a, r) => a + r.statePublished.length, 0);
  const none = rows.filter((r) => !r.statePublished.length).map((r) => esc(r.name));
  const month = new Date(`${gov.collectedAt}T12:00:00`).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  out.push(card({
    title: 'The state barely shows up',
    sub: `Servers published by a government agency that we found (web search, ${month}): ${published}. None in ${join(none, 'or')}. Not a full count.`,
    viz: stateRows(rows),
    src: `${src} · web search`,
  }));
  if (gov.example) out.push(card({ title: 'What “acts for you” looks like', sub: esc(gov.example.caption), viz: chat(gov.example), src: `<a href="${esc(gov.example.url)}" rel="noopener">${esc(gov.example.name)}</a> · README read ${gov.collectedAt}` }));
  out.push(card({ title: 'Different countries, different doors', sub: 'One dot per builder that acts for you, coloured by how it logs in. The doors differ, so the counts are not comparable as a score.', viz: mix(rows), src: `${src} · login field` }));
  return out.join('');
}
