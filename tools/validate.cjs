// Run with Node.js from the root of the repository.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { lessons, units, soundGroups, basics, books } = require('../library.js');
const raw = fs.readFileSync('audio.js', 'utf8');
const audio = JSON.parse(raw.match(/^const\s+audioMap\s*=\s*([\s\S]+);\s*$/)[1]);
const check = (s) => assert(audio[s], 'Missing recording: ' + s);
assert.equal(lessons.length, 104);
assert.equal(units.length, 26);
assert.deepEqual(books.map(b => b.end-b.start+1), [24,24,16,16,12,12]);
assert.deepEqual(books.flatMap(b => b.unitIds), units.map((u, i) => i));
assert.equal(new Set(books.map(b=>b.final)).size, books.length);
for (const [i,l] of lessons.entries()) {
  assert.equal(l.id,i+1);
  const book=books[l.book-1];
  assert(l.id>=book.start && l.id<=book.end);
  assert.equal(l.no,l.id-book.offset);
  assert.equal(new Set(l.words.slice(0,12).map(w=>w[2])).size,12,'Ambiguous core gloss in '+l.id);
  if (i>=24) {
    assert.equal(l.test[0].replace('（　）',l.test[1]).split('　')[0],l.talk[0][0]);
    assert.notEqual(l.write[1].replaceAll('/',''),l.write[3]);
    assert(l.read[0]!==l.listen[0]);
  }
}
console.log('Distinct vocabulary spellings:',new Set(lessons.flatMap(l=>l.words.map(w=>w[0]))).size);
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
assert.deepEqual(
  fs
    .readdirSync('assets/audio')
    .filter((x) => x.endsWith('.mp3'))
    .sort(),
  clips.map((k) => k + '.mp3').sort(),
  'Recording directory and index differ',
);
for (const k of clips) {
  assert(/^[0-9a-f]{12}$/.test(k));
  const bin = fs.readFileSync('assets/audio/' + k + '.mp3');
  assert(bin.length > 1024 && bin[0] === 255 && (bin[1] & 224) === 224, k);
  // speech.py writes raw MPEG-1 Layer III frames without ID3 metadata.
  // Walk the complete stream to detect partial downloads and truncated tails.
  let offset = 0;
  while (offset < bin.length) {
    const h = bin.readUInt32BE(offset);
    assert.equal(h >>> 17, 0x7ffd, 'Invalid MP3 frame in ' + k);
    const rate = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320][(h >>> 12) & 15];
    const hz = [44100, 48000, 32000][(h >>> 10) & 3];
    assert(rate && hz, k);
    offset += Math.floor((144000 * rate) / hz) + ((h >>> 9) & 1);
  }
  assert.equal(offset, bin.length, 'Incomplete MP3 frame in ' + k);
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
