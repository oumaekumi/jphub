// node tools/speech.cjs [optional alternate course file]
const { lessons, basics, soundGroups } = require(process.argv[2] || '../library.js');
const entries = new Map();
function add(text, sound = text) {
  if (!entries.has(text)) entries.set(text, sound);
}
for (const { chars } of soundGroups)
  for (const [h] of chars) if (h !== '　') add(h, h === 'を' ? 'お' : h);
for (const b of basics) {
  add(b[2]);
  add(b[3]);
}
for (const l of lessons) {
  add(l.jp);
  for (const [w, r] of l.words) add(w, r);
  for (const g of l.grammar) add(g[2]);
  for (const [x] of l.talk) add(x);
  add(l.listen[0]);
  add(l.read[0]);
  add(l.write[1].replaceAll('/', ''));
  add(l.write[3]);
}
require('fs').writeFileSync('.work/text.json', JSON.stringify(Object.fromEntries(entries)));
