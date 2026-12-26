// Run with Node.js from the root of the repository.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { lessons, units, soundGroups, basics } = require('../course.js');
const audio = vm.runInNewContext(fs.readFileSync('audio.js', 'utf8') + ';audioMap');
const check = (s) => assert(audio[s], 'Missing recording: ' + s);
assert.equal(lessons.length, 24);
assert.equal(units.length, 6);
for (const g of soundGroups)
  for (const [h, k, r] of g.chars) {
    assert(h && k && r);
    if (h !== '　') check(h);
  }
for (const a of basics) {
  check(a[2]);
  check(a[3]);
}
assert.equal(audio['は'][1], 'ハ');
assert.equal(audio['へ'][1], 'ヘ');
for (const l of lessons) {
  assert(l.title && l.goal && l.jp);
  check(l.jp);
  assert.equal(l.words.length, 24);
  assert.equal(new Set(l.words.map((x) => x[0])).size, 24);
  for (const w of l.words) {
    assert.equal(w.length, 3);
    assert(w.every(Boolean));
    check(w[0]);
  }
  assert.equal(l.grammar.length, 3);
  assert.equal(l.talk.length, 4);
  for (const g of l.grammar) {
    assert.equal(g.length, 4);
    check(g[2]);
  }
  for (const t of l.talk) {
    assert.equal(t.length, 2);
    check(t[0]);
  }
  for (const q of [l.read, l.listen]) {
    assert.equal(q.length, 6);
    check(q[0]);
  }
  assert.equal(l.test.length, 5);
  for (const q of [l.read, l.listen, l.test]) {
    assert.equal(new Set(q.slice(-4, -1)).size, 3);
    assert(q.every(Boolean));
  }
  assert.equal(l.write.length, 4);
  check(l.write[1].replaceAll('/', ''));
  check(l.write[3]);
}
const clips = [...new Set(Object.values(audio).map((v) => v[0]))];
for (const k of clips) {
  assert(/^[0-9a-f]{12}$/.test(k));
  const bin = fs.readFileSync('assets/audio/' + k + '.mp3');
  assert(bin.length > 1024 && bin[0] === 255 && (bin[1] & 224) === 224, k);
}
console.log(
  'OK',
  lessons.length,
  'lessons,',
  Object.keys(audio).length,
  'playable prompts,',
  clips.length,
  'recordings.',
);
