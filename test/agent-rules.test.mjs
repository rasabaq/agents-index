import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkAgentRules, ladder, tags, rulesCards, sources, chipRows } from '../src/agent-rules.js';

const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const rules = read('data/agent-rules.json');
const meta = read('data/meta.json');

test('agent-rules.json passes its checks', () => {
  assert.deepEqual(checkAgentRules(meta, rules), []);
});

test('the ladder places companies by their terms only', () => {
  const by = Object.fromEntries(ladder(rules).map((r) => [r.scope, r.who.map((w) => w.company)]));
  // Zocdoc, Swiggy and Lemonade allow agents only in a statement, so they sit on no rung.
  assert.deepEqual(by, { 'all-agents': [], 'unauthorized-only': ['United Airlines', 'eBay', 'Delta Air Lines', 'Instacart'], 'own-channel': ['Walmart', 'Gusto', 'Magalu'], identified: ['Amazon', 'Walmart'] });
  // Amazon's lawsuit stance (undisclosed-only) is not a rung; its veto is a tag.
  assert.deepEqual(tags(rules).map((t) => `${t.company}: ${t.tag}`), [
    "United Airlines: don't give agents your login",
    'Amazon: can bar any single agent on request',
    'Delta Air Lines: can bar any single agent on request',
    'Etsy: can bar any single agent on request',
    'Gusto: can bar any single agent on request',
  ]);
});

test('a bad stance is an error', () => {
  const bad = structuredClone(rules);
  const s = bad.companies[0].stances[0];
  s.stance = 'allows';
  s.how = ['news'];
  s.url = 'http://x';
  s.markets = ['XX'];
  s.date = '2099-01-01';
  const errors = checkAgentRules(meta, bad).join('\n');
  for (const want of [/goes with "blocks", not "allows"/, /"how" must list/, /https url/, /tracked country codes/, new RegExp(`after checkedAt ${rules.checkedAt}`)]) assert.match(errors, want);
});

test('the cards: one per channel list or timeline, then the ladder; every source listed once', () => {
  const html = rulesCards(rules);
  assert.equal((html.match(/class="dc-card"/g) ?? []).length, 3);
  assert.match(html, /United Airlines shuts out agents it has not approved/);
  assert.match(html, /Amazon wants agents to say who they are/);
  assert.match(html, /Case pending/);
  assert.match(html, /Walmart sits on two rungs/);
  assert.equal(sources(rules).length, new Set(rules.companies.flatMap((c) => c.stances.map((s) => s.url))).size);
});

test('ladder chips wrap to a new row instead of running off the rung', () => {
  const rows = chipRows(['United Airlines', 'eBay', 'Delta Air Lines', 'Instacart'].map((company) => ({ company, stance: 'blocks' })));
  assert.deepEqual(rows.map((r) => r.map((w) => w.company)), [['United Airlines', 'eBay', 'Delta Air Lines'], ['Instacart']]);
  for (const w of rows.flat()) assert.ok(w.x + w.wd <= 306);
});
