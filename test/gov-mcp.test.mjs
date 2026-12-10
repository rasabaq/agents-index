import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { summarize, checkGovMcp, govCards, flowTitle } from '../src/gov-mcp.js';

const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const gov = read('data/gov-mcp.json');
const meta = read('data/meta.json');

test('gov-mcp.json matches the labeled pilot data and passes its checks', () => {
  const labeled = read('docs/research/gov-mcp/labeled.json');
  assert.deepEqual(gov.countries, summarize(labeled, Object.keys(gov.countries)), 'run node scripts/gov-mcp.mjs');
  assert.deepEqual(checkGovMcp(meta, gov), []);
});

test('the pilot numbers are the ones in the report', () => {
  const pick = (c) => [c.act, c.read, c.publicData];
  assert.deepEqual(pick(gov.countries.CL), [8, 1, 27]);
  assert.deepEqual(pick(gov.countries.BR), [16, 5, 48]);
  assert.deepEqual(gov.countries.BR.actLogin, { 'user-password': 1, 'digital-certificate': 10, provider: 5, 'agency-api': 0 });
  assert.equal(gov.countries.IN.statePublished.length, 1);
});

test('summarize counts each publisher once, skips stale and sandbox servers', () => {
  const r = (more) => ({ country: 'CL', label: 'own-account-act', publisher: 'a', login: 'user-password', stale: false, ...more });
  const out = summarize([r(), r({ publisher: 'b', group: 'a' }), r({ publisher: 'c', stale: true }), r({ publisher: 'd', label: 'sandbox-only' }), r({ publisher: 'e', login: 'provider' })], ['CL']);
  assert.equal(out.CL.act, 2);
  assert.equal(out.CL.actServers, 3);
  assert.deepEqual(out.CL.actLogin, { 'user-password': 1, 'digital-certificate': 0, provider: 1, 'agency-api': 0 });
});

test('logins that do not add up, unknown countries and a late date are errors', () => {
  const bad = structuredClone(gov);
  bad.countries.CL.actLogin.provider = 5;
  bad.countries.XX = bad.countries.MX;
  bad.collectedAt = '2099-01-01';
  const errors = checkGovMcp(meta, bad);
  assert.ok(errors.some((e) => /CL: the logins add up to 9, not the 8/.test(e)));
  assert.ok(errors.some((e) => /unknown country "XX"/.test(e)));
  assert.ok(errors.some((e) => /after asOf/.test(e)));
});

test('the card titles follow the data', () => {
  assert.equal(flowTitle('Chile', gov.countries.CL.actLogin), 'In Chile, half get in with your own password');
  assert.equal(flowTitle('Brazil', gov.countries.BR.actLogin), "In Brazil, most get in with the company's certificate");
  const html = govCards(gov, { CL: 'Chile', BR: 'Brazil', MX: 'Mexico', IN: 'India' });
  assert.equal((html.match(/class="gm-card/g) ?? []).length, 6);
  assert.match(html, /Folio 18342/);
  assert.match(html, /None in Chile, Brazil or Mexico. Not a full count/);
});
