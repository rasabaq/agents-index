// Company rules on AI agents (data/agent-rules.json): what a company's own terms, statements or court filings say
// about third-party AI agents acting on its service. A list beside the index, never scored. Shared by the companies
// page and Node (validate, tests).
import { esc } from '../ui.js';
import { join } from './observatory.js';
import { card, box, agentBox, MUTED, GREY, PINK, GREEN, AMBER } from './cards.js';

export const STANCES = ['blocks', 'allows'];
// What kind of text the stance comes from. A contract clause and a press release are not the same strength.
export const HOW = ['terms', 'technical', 'lawsuit', 'statement'];
// How far a rule reaches. Scopes with a rung sit on the ladder, from closed (1) to open (4); the ones with a tag are
// extra rules shown beside it. undisclosed-only has neither: it is the other side of "identified", shown on the
// timeline card when it comes from a lawsuit.
export const SCOPES = {
  'all-agents': { stance: 'blocks', rung: 1, label: 'No agent at all' },
  'unauthorized-only': { stance: 'blocks', rung: 2, label: 'Only agents we approve' },
  'own-channel': { stance: 'allows', rung: 3, label: 'Checks out alone only via our channel' },
  identified: { stance: 'allows', rung: 4, label: 'Any agent that identifies itself' },
  'undisclosed-only': { stance: 'blocks', label: 'Agents that hide what they are' },
  'login-only': { stance: 'blocks', tag: "don't give agents your login" },
  'on-request': { stance: 'blocks', tag: 'can bar any single agent on request' },
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function checkAgentRules(meta, rules) {
  const where = 'agent-rules.json';
  if (!rules) return [`${where}: missing`];
  const errors = [];
  const codes = new Set(meta.countries.map((c) => c.code));
  // The file has its own checkedAt (the day its sources were opened); asOf in meta.json dates the cells and only
  // moves with a recheck of them. So a source may not be newer than the file's own check.
  const checked = DATE.test(rules.checkedAt ?? '') ? rules.checkedAt : null;
  const late = (d) => checked && d > checked;
  if (!rules.about) errors.push(`${where}: needs "about"`);
  if (!checked) errors.push(`${where}: "checkedAt" must be a YYYY-MM-DD date`);
  const names = new Set();
  for (const c of rules.companies ?? []) {
    const at = `${where}/${c.company ?? '?'}`;
    if (!c.company) errors.push(`${where}: a company needs a name`);
    else if (names.has(c.company)) errors.push(`${at}: listed twice`);
    names.add(c.company);
    if (!/^[A-Z]{2}$/.test(c.hq ?? '')) errors.push(`${at}: "hq" must be a two-letter country code`);
    if (!c.stances?.length) errors.push(`${at}: needs at least one stance`);
    for (const [i, s] of (c.stances ?? []).entries()) {
      const sat = `${at}/stance ${i + 1}`;
      if (!STANCES.includes(s.stance)) errors.push(`${sat}: stance must be one of ${STANCES.join(', ')}`);
      if (!SCOPES[s.scope]) errors.push(`${sat}: unknown scope "${s.scope}"`);
      else if (SCOPES[s.scope].stance !== s.stance) errors.push(`${sat}: scope "${s.scope}" goes with "${SCOPES[s.scope].stance}", not "${s.stance}"`);
      if (!s.how?.length || s.how.some((h) => !HOW.includes(h))) errors.push(`${sat}: "how" must list one or more of ${HOW.join(', ')}`);
      if (!s.quote || s.quote.length > 400) errors.push(`${sat}: needs a quote of 400 characters or fewer, copied from the source`);
      if (!/^https:\/\//.test(s.url ?? '') || !s.title) errors.push(`${sat}: needs an https url and the page title`);
      if (!DATE.test(s.date ?? '')) errors.push(`${sat}: "date" must be a YYYY-MM-DD date`);
      else if (late(s.date)) errors.push(`${sat}: date ${s.date} is after checkedAt ${checked}`);
      if (!s.markets?.length || s.markets.some((m) => !codes.has(m))) errors.push(`${sat}: "markets" must list tracked country codes the source covers`);
      for (const e of s.events ?? []) if (!DATE.test(e.date ?? '') || !e.what || !HOW.includes(e.how)) errors.push(`${sat}: each event needs a date, what and how`);
    }
  }
  if (!names.size) errors.push(`${where}: needs at least one company`);
  return errors;
}

// The ladder: for each rung, the companies whose own terms put them there. Only "terms" stances count, so a claim
// made in a lawsuit or a press release does not decide where a company sits.
export function ladder(rules) {
  const rungs = Object.entries(SCOPES).filter(([, v]) => v.rung).sort((a, b) => a[1].rung - b[1].rung);
  return rungs.map(([scope, v]) => ({
    scope,
    label: v.label,
    who: rules.companies.filter((c) => c.stances.some((s) => s.scope === scope && s.how.includes('terms'))).map((c) => ({ company: c.company, stance: v.stance })),
  }));
}

// The extra rules beside the ladder: [{ company, tag }].
export const tags = (rules) => rules.companies.flatMap((c) => c.stances.filter((s) => SCOPES[s.scope]?.tag).map((s) => ({ company: c.company, tag: SCOPES[s.scope].tag, stance: s.stance })));

/* ---------- Cards ---------- */

const dot = (stance) => (stance === 'allows' ? GREEN : PINK);
const short = (q, n = 230) => (q.length > n ? `${q.slice(0, q.lastIndexOf(' ', n))} …` : q);
const cite = (s) => `<a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a> · ${s.date}`;

// An agent, the channels a company closes, and an X on each.
function channels(company, list) {
  const H = 60 + list.length * 60, cy = H / 2;
  let s = `<svg viewBox="0 0 320 ${H}" role="img" aria-label="${esc(company)} closes to unapproved agents: ${esc(list.join(', '))}">`;
  s += agentBox(4, cy, 62);
  list.forEach((l, i) => {
    const y = 30 + i * 60 + 17;
    s += `<path d="M66,${cy} C95,${cy} 100,${y} 124,${y}" fill="none" stroke="${PINK}" stroke-opacity=".6" stroke-width="1.6"/>`;
    s += box(124, y - 17, 124, 34, `<text x="134" y="${y + 4}" font-size="11" fill="#ddd">${esc(l)}</text>`, { stroke: `${PINK}55` });
    s += `<path d="M248,${y} L266,${y}" stroke="${PINK}" stroke-width="1.6" stroke-dasharray="2 3"/><g transform="translate(276,${y})"><circle r="9" fill="#000" stroke="${PINK}"/><path d="M-4,-4 L4,4 M4,-4 L-4,4" stroke="${PINK}" stroke-width="1.8"/></g>`;
  });
  return `${s}</svg>`;
}

function timeline(s) {
  const ev = [...s.events, ...(s.pending ? [{ date: '', what: 'Case pending', how: 'lawsuit', open: true }] : [])];
  const colour = (e) => (e.open ? MUTED : e.how === 'lawsuit' ? PINK : AMBER);
  let out = `<svg viewBox="0 0 320 ${ev.length * 54 + 10}" role="img" aria-label="${esc(ev.map((e) => `${e.date} ${e.what}`.trim()).join('; '))}">`;
  out += `<path d="M20 14 V${ev.length * 54 - 10}" stroke="#2a2b38" stroke-width="1.4"/>`;
  ev.forEach((e, i) => {
    const y = 24 + i * 54, c = colour(e), w = e.how.length * 6.2 + 14;
    out += `<circle cx="20" cy="${y}" r="6" fill="#000" stroke="${c}" stroke-width="1.6"/>`;
    out += `<text x="38" y="${y - 3}" font-size="10" fill="${MUTED}">${e.date}</text><text x="38" y="${y + 12}" font-size="12.5" fill="#eee">${esc(e.what)}</text>`;
    // The kind of step sits on the date's line, so a long description has the full width below it.
    if (!e.open) out += `<rect x="${316 - w}" y="${y - 16}" width="${w}" height="16" rx="8" fill="none" stroke="${c}" stroke-opacity=".6"/><text x="309" y="${y - 4.5}" text-anchor="end" font-size="9.5" fill="${c}">${e.how}</text>`;
  });
  return `${out}</svg>`;
}

// Lays a rung's company chips out in rows that fit the rung's width: [[{ company, stance, x, wd }], ...].
export function chipRows(who, left = 38, right = 306) {
  const rows = [[]];
  let x = left;
  for (const w of who) {
    const wd = w.company.length * 5.4 + 24;
    if (x + wd > right && rows.at(-1).length) { rows.push([]); x = left; }
    rows.at(-1).push({ ...w, x, wd });
    x += wd + 6;
  }
  return rows;
}

// One company chip: a pill with the stance's colour dot and the name, its top edge at y.
const chip = (w, y) => `<rect x="${w.x}" y="${y}" width="${w.wd}" height="14" rx="7" fill="none" stroke="#444"/><circle cx="${w.x + 8}" cy="${y + 7}" r="3" fill="${dot(w.stance)}"/><text x="${w.x + 15}" y="${y + 10.5}" font-size="9.5" fill="#ccc">${esc(w.company)}</text>`;

function ladderSvg(rules) {
  const rungs = ladder(rules).map((r) => ({ ...r, rows: chipRows(r.who) })), extra = tags(rules), top = 22, gap = 9, line = 19;
  // Each extra row of chips makes its rung taller.
  const height = (r) => 44 + (r.rows.length - 1) * line;
  const tops = rungs.reduce((acc, r, i) => [...acc, i ? acc[i - 1] + height(rungs[i - 1]) + gap : top], []);
  const bottom = tops.at(-1) + height(rungs.at(-1)), foot = bottom + 23;
  let s = `<svg viewBox="0 0 320 __H__" role="img" aria-label="${esc(rungs.map((r) => `${r.label}: ${r.who.map((w) => w.company).join(', ') || 'no case yet'}`).join('; '))}">`;
  s += `<defs><linearGradient id="dc-ladder" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PINK}"/><stop offset="1" stop-color="${GREEN}"/></linearGradient></defs>`;
  s += `<rect x="10" y="${top - 6}" width="5" height="${bottom - top + gap}" rx="2.5" fill="url(#dc-ladder)" opacity=".8"/>`;
  s += `<text x="24" y="12" font-size="9.5" fill="${PINK}">more closed</text><text x="24" y="${foot}" font-size="9.5" fill="${GREEN}">more open</text>`;
  rungs.forEach((r, i) => {
    const y = tops[i];
    s += `<rect x="26" y="${y}" width="290" height="${height(r)}" rx="10" fill="#0b0c13" stroke="#1f202b"/><text x="38" y="${y + 18}" font-size="12" fill="#ddd">${esc(r.label)}</text>`;
    if (!r.who.length) s += `<text x="38" y="${y + 35}" font-size="10" fill="${MUTED}">no case yet</text>`;
    r.rows.forEach((row, j) => {
      const cy = y + 25 + j * line;
      for (const w of row) s += chip(w, cy);
    });
  });
  if (extra.length) s += `<path d="M26 ${foot + 8} H316" stroke="#1f202b"/><text x="26" y="${foot + 22}" font-size="10" fill="${MUTED}">Extra rules, not on the ladder:</text>`;
  // Extra rules, grouped by rule so a long company name never runs off the card: the rule, then its companies.
  const groups = [...new Set(extra.map((t) => t.tag))].map((tag) => ({ tag, rows: chipRows(extra.filter((t) => t.tag === tag), 26, 316) }));
  let y = foot + 34;
  for (const g of groups) {
    s += `<text x="26" y="${y + 9}" font-size="9.5" fill="#bbb">${esc(g.tag[0].toUpperCase() + g.tag.slice(1))}</text>`;
    g.rows.forEach((row, j) => {
      const cy = y + 16 + j * line;
      for (const w of row) s += chip(w, cy);
    });
    y += 16 + g.rows.length * line + 8;
  }
  return `${s.replace('__H__', extra.length ? y : foot + 26)}</svg>`;
}

const titles = {
  'unauthorized-only': (c) => `${c} shuts out agents it has not approved`,
  'undisclosed-only': (c) => `${c} wants agents to say who they are`,
};

// The cards for the "Rules on agents" section: one per stance with channels or a timeline, then the ladder.
export function rulesCards(rules) {
  let no = 0;
  const out = [];
  for (const c of rules.companies) {
    for (const s of c.stances) {
      if (s.channels) out.push(card(++no, { title: esc((titles[s.scope] ?? ((x) => x))(c.company)), sub: `“${esc(short(s.quote))}”`, viz: channels(c.company, s.channels), src: cite(s) }));
      if (s.events) out.push(card(++no, { title: esc((titles[s.scope] ?? ((x) => x))(c.company)), sub: `“${esc(short(s.quote))}”`, viz: timeline(s), src: cite(s) }));
    }
  }
  // The ladder places companies by their terms only, so its footer lists the markets of those terms.
  const markets = [...new Set(rules.companies.flatMap((c) => c.stances.filter((s) => s.how.includes('terms')).flatMap((s) => s.markets)))];
  const rungs = ladder(rules);
  const twice = rules.companies.filter((c) => rungs.filter((r) => r.who.some((w) => w.company === c.company)).length > 1).map((c) => esc(c.company));
  out.push(card(++no, {
    title: 'Not every “block” blocks the same thing',
    sub: `Each company placed by its own terms. Pink blocks, green allows with conditions.${twice.length ? ` ${join(twice, 'and')} ${twice.length > 1 ? 'sit' : 'sits'} on two rungs.` : ''}`,
    viz: ladderSvg(rules),
    src: `Own terms · ${esc(markets.join(', '))} · <span class="nw">checked ${esc(rules.checkedAt)}</span>`,
  }));
  return out.join('');
}

// Every source the section cites, once: [{ url, title, date, company }].
export function sources(rules) {
  const seen = new Map();
  for (const c of rules.companies) for (const s of c.stances) if (!seen.has(s.url)) seen.set(s.url, { url: s.url, title: s.title, date: s.date, company: c.company });
  return [...seen.values()];
}
