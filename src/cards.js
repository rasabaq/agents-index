// Data cards: a black card with a title, a short takeaway, a diagram and a source line. Used by the countries page
// ("Agents and the state", src/gov-mcp.js) and the companies page ("Rules on agents", src/agent-rules.js).
// Styles are in console.css (.dc-*). Strings passed in must already be escaped.

// Colours the diagrams share, picked to read on the black card.
export const INK = '#f4f1ee', MUTED = '#7e8192', GREY = '#3a3b47', PINK = '#ff2e88', GREEN = '#7cf29a', AMBER = '#ffb672';

// One card. no is its number on the page (1 → "001").
export const card = (no, { title, sub, viz, src }) =>
  `<article class="dc-card"><div class="dc-head"><h3>${title}</h3><span class="dc-i" aria-hidden="true">${String(no).padStart(3, '0')}</span></div>${sub ? `<p class="dc-sub">${sub}</p>` : ''}<div class="dc-viz">${viz}</div><p class="dc-foot"><span>Agent Index</span><span>${src}</span></p></article>`;

// A rounded box inside a diagram, with its own SVG content.
export const box = (x, y, w, h, inner, { stroke = '#2a2b38', dash = false } = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="#0b0c13" stroke="${stroke}"${dash ? ' stroke-dasharray="3 3"' : ''}/>${inner}`;

// The "AI agent" box the flow diagrams start from.
export const agentBox = (x, cy, w = 54) => box(x, cy - 20, w, 40, `<text x="${x + w / 2}" y="${cy - 3}" text-anchor="middle" font-size="11" fill="#eee">AI</text><text x="${x + w / 2}" y="${cy + 11}" text-anchor="middle" font-size="11" fill="#eee">agent</text>`);
