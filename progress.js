'use strict';

// This module is also loaded by the offline Node tests. All storage goes
// through an adapter so a blocked localStorage getter is handled as well.
function createProgress({ lessons, phases, storage }) {
  const key = 'jphub-v1';
  const backupKey = key + '-before-import';
  const limit = 3000000;
  const fresh = () => ({
    v: 1,
    current: 1,
    steps: {},
    stars: [],
    days: {},
    notes: {},
    errors: [],
    cards: {},
    exams: {},
    speed: 1,
    goal: 3,
  });
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const lessonIds = new Set(lessons.map((l) => String(l.id)));
  const words = new Set(lessons.flatMap((l) => l.words.map((_, i) => l.id + '-' + i)));
  const tests = new Set(['0', ...lessons.map((l) => String(Math.ceil(l.id / 4)))]);
  for (const l of lessons) if (l.book > 1) tests.add('b' + l.book);
  const problems = new Set(
    lessons.flatMap((l) =>
      ['listen', 'read', 'quiz', ...l.words.map((_, i) => 'w' + i)].map((k) => l.id + '-' + k),
    ),
  );
  const activities = new Set([
    ...[1,2,3,4,5].flatMap(n=>[...'wkgarm'].map(t=>'study-'+n+'-'+t)),
    ...lessons.flatMap((l) => phases.map((p) => l.id + '-' + p)),
    ...[...words].map((w) => 'card-' + w),
    ...[...tests, 'kana', 'errors', ...[...lessonIds].map((n) => 'v' + n)].map((v) => 'exam-' + v),
  ]);

  function check(ok) {
    if (!ok) throw new Error('不支持的学习记录格式');
  }
  function record(obj, keys) {
    check(obj && typeof obj === 'object' && Object.getPrototypeOf(obj) === Object.prototype);
    if (keys) check(Object.keys(obj).length === keys.length && keys.every((k) => own(obj, k)));
  }
  function dict(obj, allowed, verify) {
    record(obj);
    for (const [k, v] of Object.entries(obj)) {
      check(allowed(k));
      verify(v);
    }
  }
  function unique(a, allowed) {
    check(
      Array.isArray(a) &&
        a.length <= allowed.size &&
        a.every((x) => allowed.has(x)) &&
        new Set(a).size === a.length,
    );
  }
  function date(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const d = new Date(s + 'T00:00:00Z');
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === s;
  }
  // v1 backups may predate the optional study area.
  function validateStudy(s) {
    const level = n => Number.isInteger(n) && n >= 1 && n <= 5;
    const num = (n,max) => Number.isInteger(n) && n >= 0 && n <= max;
    const keys = ['level','cards','done','scores','active'];
    record(s, keys);
    check(level(s.level));
    dict(s.cards, k => /^[wkg](0|[1-9][0-9]{0,4})$/.test(k) && Number(k.slice(1))<({w:11479,k:2383,g:526})[k[0]], v => {
      check(Array.isArray(v) && v.length===2 && num(v[0],5) && date(v[1]));
    });
    check(Array.isArray(s.done) && s.done.length <= 1500 &&
      s.done.every(k => /^(r|a|l)[1-5]-\d{1,3}$/.test(k)) && new Set(s.done).size === s.done.length);
    function answers(a) {
      check(Array.isArray(a) && a.length>0 && a.length<=150 && a.every(x=> x === -1 || num(x,3)));
    }
    dict(s.scores,k=>/^[1-5]$/.test(k),v=>{
      record(v,['date','answers','version']);
      check(date(v.date) && num(v.version,100));
      answers(v.answers);
    });
    if(s.active !== null) {
      const a=s.active;
      record(a,['level','part','index','deadline','answers','flags','heard','version']);
      check(level(a.level) && num(a.part,2) && num(a.index,149) && num(a.version,100));
      check(Number.isSafeInteger(a.deadline) && a.deadline>=0);
      answers(a.answers);
      for(const list of [a.flags,a.heard])
        check(Array.isArray(list) && list.length<=a.answers.length &&
          new Set(list).size===list.length && list.every(n=>num(n,a.answers.length-1)));
    }
  }
  function validate(d) {
    record(d);
    const keys = Object.keys(fresh());
    if (own(d,'study')) {
      keys.push('study');
      validateStudy(d.study);
    }
    record(d, keys);
    check(d.v === 1 && Number.isInteger(d.current) && lessonIds.has(String(d.current)));
    check([0.7, 0.85, 1, 1.15].includes(d.speed) && [1, 3, 5, 8].includes(d.goal));
    unique(d.stars, words);
    unique(d.errors, problems);
    dict(
      d.steps,
      (k) => lessonIds.has(k),
      (a) => unique(a, new Set(phases)),
    );
    dict(
      d.notes,
      (k) => lessonIds.has(k),
      (s) => check(typeof s === 'string' && s.length <= 1500),
    );
    dict(
      d.exams,
      (k) => tests.has(k),
      (x) => check(Number.isInteger(x) && x >= 0 && x <= 100),
    );
    dict(
      d.cards,
      (k) => words.has(k),
      (c) => {
        record(c, ['level', 'due']);
        check(Number.isInteger(c.level) && c.level >= 0 && c.level <= 5 && date(c.due));
      },
    );
    dict(d.days, date, (a) => unique(a, activities));
    return d;
  }
  function decode(raw) {
    check(typeof raw === 'string' && raw.length <= limit && new Blob([raw]).size <= limit);
    return validate(JSON.parse(raw));
  }
  let last = null,
    reason = '',
    originalBad = false,
    pending = false;
  function load() {
    try {
      last = storage().getItem(key);
    } catch {
      reason = 'unavailable';
      return fresh();
    }
    if (last !== null) {
      try {
        return decode(last);
      } catch {
        reason = 'corrupt';
        originalBad = true;
      }
    }
    return fresh();
  }
  function isCurrent() {
    try {
      if (storage().getItem(key) !== last) {
        reason = 'conflict';
        return false;
      }
      if (reason === 'conflict') reason = originalBad ? 'corrupt' : pending ? 'unavailable' : '';
      return true;
    } catch {
      reason = 'unavailable';
      return false;
    }
  }
  function save(data) {
    const raw = JSON.stringify(data);
    pending = raw !== last;
    if (!isCurrent()) return false;
    if (originalBad) {
      reason = 'corrupt';
      return false;
    }
    try {
      if (pending) {
        if (raw.length > limit / 3) check(new Blob([raw]).size <= limit);
        storage().setItem(key, raw);
      }
      last = raw;
      pending = false;
      reason = '';
      return true;
    } catch {
      reason = 'unavailable';
      return false;
    }
  }
  function previous() {
    try {
      const raw = storage().getItem(backupKey);
      if (raw !== null) return { raw, data: decode(raw) };
    } catch {
      /* Missing or unreadable snapshots are never restored automatically. */
    }
    return null;
  }
  function replace(data) {
    const raw = JSON.stringify(validate(data));
    if (!isCurrent()) return false;
    // A failed write must leave the active database and the in-memory session intact.
    try {
      const s = storage();
      if (last !== null && raw !== last) {
        const prior = s.getItem(backupKey);
        s.setItem(backupKey, last);
        try {
          s.setItem(key, raw);
        } catch (e) {
          if (prior === null) s.removeItem(backupKey);
          else s.setItem(backupKey, prior);
          throw e;
        }
      } else if (last === null) s.setItem(key, raw);
      last = raw;
      pending = false;
      originalBad = false;
      reason = '';
      return true;
    } catch {
      return false;
    }
  }
  return {
    key,
    limit,
    load,
    validate,
    decode,
    save,
    isCurrent,
    replace,
    previous,
    get reason() {
      return reason;
    },
    get pending() {
      return pending;
    },
    get damaged() {
      return originalBad ? last : null;
    },
  };
}
if (typeof module !== 'undefined') module.exports = { createProgress };
