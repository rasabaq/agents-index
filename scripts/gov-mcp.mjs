// Usage: node scripts/gov-mcp.mjs   — writes data/gov-mcp.json from docs/research/gov-mcp/labeled.json.
// The counts are computed (src/gov-mcp.js summarize); the words around them are set here and checked by hand.
// Run it again after labeled.json changes; test/gov-mcp.test.mjs fails if the two files disagree.
import { readFile, writeFile } from 'node:fs/promises';
import { summarize } from '../src/gov-mcp.js';

const read = async (path) => JSON.parse(await readFile(new URL(`../${path}`, import.meta.url), 'utf8'));
const labeled = await read('docs/research/gov-mcp/labeled.json');

// The pilot countries, in the order the cards show them.
const PILOT = ['CL', 'BR', 'MX', 'IN'];

const gov = {
  about: 'Open-source MCP servers that let an AI agent use a government service, counted by builder (unique publisher), for the pilot countries. Context beside the index: it never changes a score.',
  // The day the candidates were collected and labeled (the pilot report's date). The counts stay frozen at this
  // date while asOf in meta.json moves with the weekly updates, so the page shows it next to the numbers.
  collectedAt: '2026-12-09',
  report: 'docs/research/2026-12-09-gov-mcp-pilot.md',
  // The government systems the servers that act for you reach: a short name for the diagram, a long one for the text.
  agency: {
    CL: { short: 'SII', long: 'the SII' },
    BR: { short: 'Fisco', long: 'SEFAZ, the Receita Federal or a city NFS-e system' },
    MX: { short: 'SAT', long: 'the SAT' },
    IN: { short: 'GSTN', long: 'the GST network' },
  },
  countries: summarize(labeled, PILOT),
  // The turns are quoted word for word from the server's README (read 2026-12-09); the caption and chips are ours,
  // and each says only what the README says (it asks for a "sí" before issuing; it stores your RUT and clave).
  example: {
    name: 'TopKreativa/sii-boletas-mcp',
    url: 'https://github.com/TopKreativa/sii-boletas-mcp',
    caption: 'A Chilean server issues a real SII receipt from a chat. It asks before each one, but it logs in with your tax password.',
    turns: [
      { who: 'you', text: 'Emite una boleta por 3 cafés de $3.000, pagados con transferencia.' },
      { who: 'agent', text: 'Revisé con el SII: boleta afecta, 3 × Café a $3.000, total $9.000, transferencia. ¿La emito?' },
      { who: 'you', text: 'Sí.' },
      { who: 'agent', text: '✅ Boleta emitida. Folio 18342 · Total $9.000 · PDF guardado en Boletas SII.' },
    ],
    chips: [
      { text: 'your RUT and tax password', tone: 'risk' },
      { text: 'never issues without your "sí"', tone: 'safe' },
    ],
  },
};

await writeFile(new URL('../data/gov-mcp.json', import.meta.url), `${JSON.stringify(gov, null, 2)}\n`);
console.log(PILOT.map((c) => `${c} act ${gov.countries[c].act} read ${gov.countries[c].read} public ${gov.countries[c].publicData}`).join('\n'));
