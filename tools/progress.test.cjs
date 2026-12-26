'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { lessons } = require('../course.js');
const { createProgress } = require('../progress.js');
const phases = ['words', 'grammar', 'talk', 'listen', 'speak', 'read', 'write', 'quiz'];
function mock() {
  const data = new Map();
  let fail = '';
  const store = {
    getItem: (k) => data.get(k) ?? null,
    setItem(k, v) {
      if (k === fail) throw Error('Storage full');
      data.set(k, v);
    },
    removeItem: (k) => data.delete(k),
  };
  return {
    open: () => createProgress({ lessons, phases, storage: () => store }),
    data,
    block(k) {
      fail = k;
    },
  };
}
const valid = {
  v: 1,
  current: 2,
  steps: { 1: phases },
  stars: ['1-0', '24-23'],
  days: {
    '2026-12-26': ['1-words', 'card-1-0', 'exam-0', 'exam-1', 'exam-kana', 'exam-v24', 'exam-errors'],
  },
  notes: { 1: '私は学生です。' },
  errors: ['1-w0', '24-w23', '24-read', '1-listen', '12-quiz'],
  cards: { '1-0': { level: 2, due: '2028-02-29' } },
  exams: { 0: 55, 6: 100 },
  speed: 0.85,
  goal: 5,
};
test('existing v1 records import and round trip including all types of activity', () => {
  const { open } = mock(),
    a = open();
  a.load();
  assert.deepEqual(a.decode(JSON.stringify(valid)), valid);
  assert(a.save(valid));
  assert.deepEqual(open().load(), valid);
});
test('import rejects unknown fields, invalid references, impossible dates and duplicate entries', () => {
  const a = mock().open();
  for (const value of [
    null,
    [],
    { v: 2 },
    { current: '2' },
    { goal: 4 },
    { speed: 0 },
    { extra: {} },
    { stars: ['1-0', '1-0'] },
    { stars: ['1-24'] },
    { errors: ['25-listen'] },
    { errors: ['1-w24'] },
    { notes: { 0: 'test' } },
    { notes: { 2: '長'.repeat(1501) } },
    { steps: { 2: ['quiz', 'quiz'] } },
    { steps: { 25: [] } },
    { days: { '2026-02-29': [] } },
    { days: { '2026-01-01': ['exam-9'] } },
    { exams: { 7: 90 } },
    { exams: { 1: 101 } },
    { cards: { '24-1': { level: 1, due: '2025-02-29' } } },
    { cards: { '24-1': { level: 1, due: '2025-03-01', x: 1 } } },
  ]) {
    const candidate = value === null || Array.isArray(value) ? value : { ...valid, ...value };
    assert.throws(() => a.decode(JSON.stringify(candidate)));
  }
  assert.throws(() => a.decode(' '.repeat(a.limit + 1)));
  assert.throws(() => a.decode('not JSON'));
});
test('malformed browser data survives startup, navigation, editing and reload', () => {
  const m = mock(),
    a = m.open();
  m.data.set(a.key, 'incomplete');
  const d = a.load();
  assert.equal(a.reason, 'corrupt');
  d.current = 3;
  assert.equal(a.save(d), false);
  assert.equal(a.damaged, 'incomplete');
  assert.equal(m.data.get(a.key), 'incomplete');
  assert.equal(m.open().load().current, 1);
});
test('a stale tab cannot replace newer progress or clear removed data', () => {
  const m = mock(),
    a = m.open(),
    b = m.open();
  a.load();
  const old = b.load();
  assert(a.save(valid));
  assert.equal(b.isCurrent(), false);
  old.current = 5;
  assert.equal(b.save(old), false);
  assert.equal(b.reason, 'conflict');
  assert.equal(b.replace(old), false);
  assert.deepEqual(m.open().load(), valid);
  m.data.delete(a.key);
  assert.equal(a.save(valid), false);
  assert(!m.data.has(a.key));
});
test('failed import preserves both the live record and recovery slot', () => {
  const m = mock(),
    a = m.open(),
    initial = a.load();
  a.save(initial);
  assert(a.replace(valid));
  assert.deepEqual(a.previous().data, initial);
  for (const k of [a.key + '-before-import', a.key]) {
    m.block(k);
    assert.equal(a.replace({ ...valid, current: 4 }), false);
    assert.deepEqual(m.open().load(), valid);
    assert.deepEqual(a.previous().data, initial);
  }
  m.block('');
  assert(a.replace(a.previous().data));
  assert.deepEqual(m.open().load(), initial);
  assert.deepEqual(a.previous().data, valid);
});
test('quota errors keep unsaved work available until retry', () => {
  const m = mock(),
    a = m.open();
  a.load();
  m.block(a.key);
  assert(!a.save(valid));
  assert(a.pending);
  assert.equal(a.reason, 'unavailable');
  m.block('');
  assert(a.save(valid));
  assert(!a.pending);
  assert.deepEqual(m.open().load(), valid);
});
test('access-denied browser can still work with in-memory data', () => {
  const a = createProgress({
    lessons,
    phases,
    storage() {
      throw Error('Denied');
    },
  });
  const d = a.load();
  assert.equal(a.reason, 'unavailable');
  assert(!a.save(d));
  assert(!a.replace(valid));
  assert.deepEqual(a.decode(JSON.stringify(d)), d);
});
