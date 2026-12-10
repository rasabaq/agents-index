// Usage: node scripts/validate.mjs   — exits 1 and lists problems if the dataset is invalid.
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { validate, checkThemes, scoreCountries } from '../src/observatory.js';
import { checkErrands } from '../src/errands.js';
import { checkCrew } from '../src/crew.js';
import { checkAdoption } from '../src/adoption.js';
import { checkAssistants } from '../src/assistants.js';
import { checkGovMcp } from '../src/gov-mcp.js';
import { checkAgentRules } from '../src/agent-rules.js';

const read = async (name) => JSON.parse(await readFile(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));

const meta = await read('meta');
// How many people use AI (data/adoption.json): context beside the index, checked here but never scored.
const adoption = await read('adoption');
// The big assistants' agent features by country (data/assistants.json): a table on the countries page, never scored.
const assistants = await read('assistants');
// Government MCP servers in the pilot countries (data/gov-mcp.json): cards on the countries page, never scored.
const gov = await read('gov-mcp');
// Company rules on AI agents (data/agent-rules.json): cards on the companies page, never scored.
const rules = await read('agent-rules');
const categories = await Promise.all(meta.categories.map((c) => read(c.id).catch(() => ({ category: c.id, capabilities: [] }))));
// The errands (src/errands.js) name capabilities by id, so a renamed capability shows here too. The themes
// (THEMES in src/observatory.js) name categories, so a new category shows here until it is in one.
// The hero's agent log (src/crew.js) names cells and products, so a changed note or a dropped cell shows here too.
const errors = [
  ...validate(meta, categories),
  ...checkErrands(categories.flatMap((c) => c.capabilities.map((cap) => cap.id))),
  ...checkThemes(meta.categories.map((c) => c.id)),
  ...checkCrew(categories, (logo) => existsSync(new URL(`../images/logos/${logo}.png`, import.meta.url))),
  ...checkAdoption(meta, adoption),
  ...checkAssistants(meta, assistants),
  ...checkGovMcp(meta, gov),
  ...checkAgentRules(meta, rules),
];

if (errors.length) {
  console.error(`${errors.length} problem(s):\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
for (const r of scoreCountries(meta, categories)) console.log(`${String(r.rank).padStart(2)}. ${r.name.padEnd(16)} ${r.score}`);
console.log('Dataset OK');
