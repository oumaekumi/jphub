'use strict';
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const glyph = {
  book: 'M12 6Q8 3 2 5V20Q8 18 12 21Q16 18 22 20V5Q16 3 12 6V21',
  home: 'm3 10 9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
  target: 'M21 12a9 9 0 1 1-9-9 M17 12a5 5 0 1 1-5-5 M12 12l9-9m0 0v5m0-5h-5',
  mark: 'M5 4q0-1 1-1h12q1 0 1 1v17l-7-4-7 4Z',
  search: 'M17 10.5a6.8 6.8 0 1 1-13.6 0 6.8 6.8 0 1 1 13.6 0ZM16 16l5 5',
  arr: 'M4 12h16m-6-6 6 6-6 6',
  right: 'm9 6 6 6-6 6',
  back: 'M20 12H4m6-6-6 6 6 6',
  down: 'm6 9 6 6 6-6',
  close: 'm6 6 12 12M6 18 18 6',
  check: 'm4 13 5 5L20 6',
  play: 'M6 4v16l13-8Z',
  sound: 'M3 9v6h4l5 4V5L7 9H3m12-1q4 4 0 8m3-11q7 7 0 14',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',
  mic: 'M9 6a3 3 0 1 1 6 0v6a3 3 0 1 1-6 0ZM5 11a7 7 0 0 0 14 0m-7 7v4m-4 0h8',
  chart: 'M5 20v-6m7 6V4m7 16V9',
  pen: 'm4 16-1 5 5-1L21 7l-4-4Zm10-10 4 4',
  repeat: 'M4 12a8 8 0 1 1 2 5M4 6v6h6',
  calendar: 'M3 5h18v16H3Zm5-3v6m8-6v6M3 11h18',
  fire: 'M12 22C1 22 2 12 7 7q0 4 3 4 3-3 2-10c9 6 12 21 0 21Z',
  pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
  star: 'M12 2l3 6.5 7 1-5 5 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5-5 7-1Z',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
};
const ic = (k, w = 19, fill = false) =>
  `<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${glyph[k]}"/></svg>`;
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m],
  );
const num = (i) => String(i).padStart(2, '0');
const day = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return [d.getFullYear(), num(d.getMonth() + 1), num(d.getDate())].join('-');
};
const link = (href, t, cls = '') => `<a class="${cls}" href="#${href}">${t}</a>`;
const btn = (a, t, cls = '', title = '') =>
  `<button type="button" class="${cls}" data-a="${a}" ${title ? 'aria-label="' + esc(title) + '" title="' + esc(title) + '"' : ''}>${t}</button>`;
const bar = (p) =>
  `<div class="bar"><svg aria-hidden="true" width="100%" height="100%"><rect width="${p}%" height="100%" fill="currentColor"/></svg></div>`;
const skills = [
  ['听力练习', '精听与理解', 'listen'],
  ['口语跟读', '模仿与录音', 'speak'],
  ['阅读理解', '短文与问答', 'read'],
  ['写作练习', '组句与表达', 'write'],
];
const phases = ['words', 'grammar', 'talk', ...skills.map((x) => x[2]), 'quiz'];
const labels = [
  '核心词汇',
  '语法讲解',
  '情景对话',
  '听力练习',
  '口语跟读',
  '阅读理解',
  '写作练习',
  '随堂测验',
];
const words = lessons.flatMap((l) =>
  l.words.map(([w, r, z], i) => ({ w, r, z, id: l.id, key: l.id + '-' + i })),
);
const progressStore = createProgress({ lessons, phases, storage: () => window.localStorage });
let db = progressStore.load();

function warnUnsaved(e) {
  e.preventDefault();
  e.returnValue = true;
}
function storageNotice() {
  const reason = progressStore.reason;
  const notice = $('#storageAlert');
  if (progressStore.pending) window.addEventListener('beforeunload', warnUnsaved);
  else window.removeEventListener('beforeunload', warnUnsaved);
  if (notice.dataset.reason === reason) return;
  notice.dataset.reason = reason;
  const messages = {
    corrupt: '原学习记录无法读取，已暂停写入以保留原文件。可先下载原记录，再从头像菜单导入备份。',
    conflict: '其他标签页已更改本机记录。本页已暂停保存，请导出本页记录后再刷新。',
    unavailable: '无法写入浏览器存储。新进度暂存在此页，请导出记录或恢复存储后重试。',
  };
  notice.hidden = !reason;
  notice.innerHTML = reason
    ? `<p>${messages[reason]}</p><div class="actions">
    ${progressStore.damaged !== null ? btn('original', '下载原记录', 'light small') : ''}
    ${btn('export', '导出本页记录', 'light small')}
    ${reason === 'unavailable' ? btn('resave', '重试保存', 'light small') : reason === 'conflict' ? btn('reload', '刷新', 'light small') : btn('profile', '管理备份', 'light small')}
  </div>`
    : '';
}
function save() {
  const ok = progressStore.save(db);
  storageNotice();
  return ok;
}
function checkExternal() {
  progressStore.isCurrent();
  storageNotice();
}
window.addEventListener('storage', (e) => {
  if (e.key === null || e.key === progressStore.key) checkExternal();
});
window.addEventListener('pageshow', checkExternal);
function downloadRecord(raw, original = false) {
  if (raw === null) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([raw], { type: original ? 'text/plain' : 'application/json' }));
  a.download = 'JPHub-' + day() + (original ? '-original.txt' : '.json');
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function importProgress(data, restoring = false) {
  const message = $('#backupMsg');
  if (!message || !$('#dialog').open) return;
  const label = restoring ? '恢复导入前的进度' : '导入备份';
  const warn =
    progressStore.damaged !== null
      ? '原记录无法读取，请先下载原记录留存。'
      : progressStore.pending
        ? '本页含未保存的改动，请先导出。'
        : '';
  if (!confirm(warn + '确认' + label + '并替换本机记录？备份位于' + lessonLabel(data.current) + '。')) return;
  if (!progressStore.replace(data)) {
    storageNotice();
    message.textContent =
      progressStore.reason === 'conflict'
        ? '别的标签页已更新进度，导入已取消。请先导出本页记录再刷新。'
        : '未能写入，原进度仍然保留。请检查浏览器存储空间和权限。';
    return;
  }
  db = data;
  storageNotice();
  unitShown = -1;
  $('#dialog').close();
  go('home');
  toast(restoring ? '已恢复导入前的记录' : '已导入学习记录');
}
const completed = (id) => (db.steps[id] || []).length === phases.length;
const doneCount = () => lessons.filter((l) => completed(l.id)).length;
const current = () => lessons[db.current - 1],
  nextPart = (id) => phases.find((x) => !db.steps[id]?.includes(x)) || 'words';
const finished = (id) => db.steps[id] || [];
function activity(item, saveNow = true) {
  let a = (db.days[day()] ??= []);
  if (!a.includes(item)) a.push(item);
  if (saveNow) save();
}
function mark(id, p) {
  let steps = (db.steps[id] ??= []);
  if (!steps.includes(p)) {
    steps.push(p);
    activity(id + '-' + p, false);
  }
  if (completed(id) && db.current === id)
    db.current =
      lessons.find((l) => l.id > id && !completed(l.id))?.id ||
      lessons.find((l) => !completed(l.id))?.id ||
      id;
  save();
}
const streak = () => {
  let d = 0,
    k = db.days[day()] ? 0 : 1;
  while (db.days[day(-k - d)]?.length) d++;
  return d;
};
let timer;
function toast(s) {
  $('#toast').textContent = s;
  $('#toast').classList.add('show');
  clearTimeout(timer);
  timer = setTimeout(() => $('#toast').classList.remove('show'), 2800);
}
const avatar = `<svg viewBox="0 0 44 44" aria-hidden="true" width="40"><circle cx="22" cy="22" r="22" fill="#ffebcd"/><g stroke="#443c37" stroke-width="1.45" stroke-linejoin="round"><path fill="#fff9ef" d="M8 21 9 9q2-2 10 5h7l8-5q2 0 2 12c9 22-39 22-28 0Z"/><path fill="#f5a54f" stroke="none" d="m9 21 1-11 8 5q-1 6-9 6M26 15l8-5 1 11q-6 1-9-6"/><path d="M15 22v3m14-3v3m-10 2q2 3 3 0 2 3 4 0M5 25l6 1m-6 3 6-1m22-2 6-1m-6 3 6 1" fill="none" stroke-linecap="round"/></g><ellipse cx="22" cy="25" rx="1.6" ry="1.2" fill="#754334"/></svg>`;
function header(page, volume) {
  const target = p => !volume ? p : p === 'catalog' ? 'catalog/'+volume.id :
    p === 'practice' ? 'practice/units/'+volume.id : p;
  const tabs = [
    ['home', '学习首页', 'home'],
    ['catalog', '课程目录', 'book'],
    ['practice', '专项训练', 'target'],
    ['jlpt', 'JLPT 备考', 'chart'],
    ['review', '复习本', 'mark'],
  ];
  const active =
    { lesson: 'catalog', kana: 'catalog', exam: 'practice', cards: 'review', about: 'catalog' }[page] ||
    page;
  $('#nav').innerHTML =
    `<div class="wrap top">${link('home', '<img src="assets/mark.svg" alt="">JPHub', 'brand')}<nav>${tabs.map(([p, t, k]) => link(target(p), ic(k, 18) + t, p === active ? 'on' : '')).join('')}</nav><div class="tools">${btn('search', ic('search', 22), 'plain', '搜索课程和词汇')}<b></b>${btn('profile', ic('fire', 20, true) + streak() + ' 天', 'flame', '连续学习天数')}${btn('profile', avatar, 'avatar', '我的学习与设置')}</div></div>`;
}
const actorVoice = (l,i) => typeof DialogueCast === 'undefined' ? '' : DialogueCast.voice(l.id,i);
const sound = (s, cls = '', t = '播放日语', voice = '') =>
  `<button data-say="${esc(s)}"${voice?' data-voice="'+voice+'"':''} aria-label="${t}" title="${t}" class="sound ${cls}">${ic('sound', 18)}</button>`;
let audio = null,
  queue = 0;
function silence(except) {
  $$('.take audio').forEach((p) => {
    if (p !== except) p.pause();
  });
  queue++;
  if (audio) {
    audio.onended = audio.onerror = audio.onplaying = audio.onwaiting = null;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    audio = null;
  }
  $$('.voicing,.actor.talking').forEach((x) => x.classList.remove('voicing','talking'));
}
// Reuse a single browser player even during rapid dialogue changes.
let coursePlayer;
function play(text, el, after, rate = db.speed, voice = '') {
  const was = el?.classList.contains('voicing');
  silence();
  if (was) return;
  const clip = typeof audioMap === 'undefined' ? null : audioMap[text];
  if (!clip) {
    toast('音频暂不可用，可阅读原文或刷新重试。');
    return;
  }
  el?.classList.add('voicing');
  const token = queue;
  coursePlayer ??= new Audio();
  const player = audio = coursePlayer;
  const actor = voice ? Array.from($$('.actor')).find(x => x.dataset.actor === voice) : null;
  const original = 'assets/audio/' + clip[0] + '.mp3';
  let attempt = 0;
  function start(character) {
    const thisAttempt = ++attempt;
    const active = () => token === queue && attempt === thisAttempt && audio === player;
    const clear = () => {
      if (!active()) return false;
      el?.classList.remove('voicing');
      actor?.classList.remove('talking');
      player.onended = player.onerror = player.onplaying = player.onwaiting = null;
      audio = null;
      return true;
    };
    const failed = () => {
      if (!active()) return;
      actor?.classList.remove('talking');
      if (character) {
        toast('角色音频暂不可用，改用课件朗读。');
        start(false);
      } else if (clear()) toast('音频未能加载，请检查网络或本地资源。');
    };
    player.src = character ? 'assets/dialogue/' + voice + '-' + clip[0] + '.mp3' : original;
    player.playbackRate = rate;
    player.onplaying = () => { if (active()) actor?.classList.add('talking') };
    player.onwaiting = () => { if (active()) actor?.classList.remove('talking') };
    player.onerror = failed;
    player.onended = () => { if (clear() && after) after() };
    player.play().catch(failed);
  }
  start(['hana','ren','kei','yui'].includes(voice));
}
function modal(title, body) {
  const d = $('#dialog');
  d.innerHTML = `<div class="line"><h2>${title}</h2>${btn('close', ic('close', 23), 'plain', '关闭')}</div>${body}`;
  if (!d.open) d.showModal();
}
const skillCards = (id, book) =>
  `<div class="skills">${skills.map(([t, z, p], i) => link((id ? 'lesson/' + id + '/' : 'practice/') + p + (book ? '/' + book : ''), `<div><strong>${t}</strong><span>${z}</span></div><i class="spot spot${i}"></i>`, 'skill skill' + i)).join('')}</div>`;
const head = (title, sub, aside = '') =>
  `<div class="line heading"><div><h1>${title}</h1><p>${sub}</p></div>${aside}</div>`;
const progress = () => {
  const b = bookOf(), n = bookDone(b), total = b.end-b.start+1,
    pct = Math.round((n / total) * 100),
    today = db.days[day()]?.length || 0;
  return `<aside><div class="box summary"><div class="line"><h2>学习进度</h2>${btn('profile', ic('chart', 18), 'plain', '查看学习记录')}</div>
 <div class="stat"><div class="ring" data-portion="${pct}"><strong>${pct}<small>%</small></strong></div><div><b>${b.name}</b><p>已完成 <em>${n}</em> / ${total} 课</p></div></div>
 <div class="line"><strong>今日目标</strong>${btn('profile', today + ' / ' + db.goal + ' 项 ' + ic('right', 15), 'muted')}</div>${bar(Math.min(100, (today / db.goal) * 100))}
 <div class="week">${week()}</div></div>
 ${link('kana', '<span class="kanaIcon" lang="ja">あ</span><div><b>五十音图</b><p>从假名和发音开始</p></div>' + ic('right'), 'box kanaLink')}</aside>`;
};
function week() {
  const weekday = (new Date().getDay() + 6) % 7;
  return [...'一二三四五六日']
    .map(
      (v, i) =>
        `<span class="${i === weekday ? 'today' : ''}">${v}<b class="${db.days[day(i - weekday)]?.length ? 'hit' : ''}">${db.days[day(i - weekday)]?.length ? ic('check', 14) : Number(day(i - weekday).slice(-2))}</b></span>`,
    )
    .join('');
}
let unitShown = -1;
const unitLessons = (i) => lessons.slice(i * 4, i * 4 + 4);
function listLessons(arr, mode) {
  return arr
    .map((l) => {
      const { id, title, jp } = l,
        done = completed(id),
        active = db.current === id && !done,
        part = mode || nextPart(id);
      const tag = mode
        ? finished(id).includes(mode)
          ? '已练习'
          : '去练习'
        : done
          ? '已完成'
          : finished(id).length
            ? '学习中'
            : active
              ? '当前课程'
              : '';
      return link(
        'lesson/' + id + '/' + part,
        `<span class="number">${done ? ic('check') : num(l.no)}</span><div><strong>${title}</strong><p lang="ja">${jp}</p></div><small>${tag}</small><span class="rowarrow">${ic(active ? 'play' : 'right', active ? 13 : 17, active)}</span>`,
        'lessonRow ' + (active ? 'active' : done ? 'done' : ''),
      );
    })
    .join('');
}
function unitList(i, mode) {
  return `<div class="box unit"><div class="line"><b><em>第 ${num(unitNo(i))} 单元</em>${units[i]}</b>${mode ? '' : link('exam/' + (i + 1), '单元测验 ' + (db.exams[i + 1] != null ? db.exams[i + 1] + '%' : '') + ic('right', 15), 'muted')}</div>${listLessons(unitLessons(i), mode)}</div>`;
}
function home() {
  const l = current(),
    id = l.id,
    b = bookOf(id),
    started = finished(id).length;
  if (!b.unitIds.includes(unitShown)) unitShown = Math.floor((id - 1) / 4);
  return `<section class="hero"><div class="heroText"><div class="eyebrow">${btn('books', b.name + ' ' + ic('down', 14), 'volumePicker', '切换教材 · ' + b.name)}<i></i>第 ${num(l.no)} 课</div>
 <h1>${l.title}</h1><div class="jptitle" lang="ja">${l.jp}${sound(l.jp)}</div>
 <div class="start">${link('lesson/' + id + '/' + nextPart(id), (completed(id) ? '复习课程' : started ? '继续学习' : '开始学习') + ic('arr', 20), 'primary')}<span>${ic('clock', 16)} 约 ${[25,30,35,40,45,45][l.book-1]} 分钟</span></div></div></section>
 ${skillCards(id)}
 ${link('jlpt', '<span class="prepIcon">'+ic('chart',21)+'</span><b>JLPT 备考</b><span>N5 – N1　·　词汇与汉字、真人听力、分级阅读、限时模考</span>'+ic('right',17), 'prepBanner')}
 <div class="columns"><section><div class="line sectionTitle"><h2>课程学习</h2>${link('catalog', '全部课程 ' + ic('right', 16), 'muted')}</div>
 <div class="unitTabs count${b.unitIds.length}">${b.unitIds.map(i => btn('unit:' + i, '第' + (b.id === 1 ? '一二三四五六'[i] : unitNo(i)) + '单元', unitShown === i ? 'selected' : '')).join('')}</div>
 ${unitList(unitShown)}</section>${progress()}</div>`;
}
const bookOf = (id = db.current) => books[lessons[id - 1].book - 1];
const resolveBook = (key) => books.find(b => String(b.id) === key) || bookOf();
const inBook = (b) => lessons.slice(b.start - 1, b.end);
const bookDone = b => inBook(b).filter(l => completed(l.id)).length;
const lessonLabel = id => bookOf(id).name + ' · 第 ' + num(lessons[id-1].no) + ' 课';
const unitNo = i => i + 1 - bookOf(i*4+1).offset/4;
const libraryReady = typeof books !== 'undefined' && books.at(-1)?.end === lessons.length;
const examIds = new Set(!libraryReady ? [] : [
  'errors', 'kana', ...books.map(b => b.final), ...units.map((_, i) => String(i + 1)),
  ...lessons.map(l => 'v' + l.id)
]);
function volumeTabs(b, route) {
  return `<div role="navigation" class="volumes" aria-label="选择分册">${books.map((v) => {
    const count = bookDone(v), total = v.end-v.start+1;
    return `<a href="#${route}/${v.id}" ${v.id===b.id ? 'aria-current="page"' : ''}>
      <b>${v.name}</b><span>${v.level}　${count} / ${total} 课</span>${bar(count / total * 100)}</a>`;
  }).join('')}</div>`;
}
function bookMenu(){
  modal('切换教材', `<p>全套 ${units.length} 个单元 · 已完成 ${doneCount()} / ${lessons.length} 课</p>
  <div class="bookMenu">${books.map(b=>link('catalog/'+b.id,
    `<b>${b.name}</b><span>${b.level}　${bookDone(b)} / ${b.end-b.start+1} 课</span>${ic('right',17)}`, 'hitRow')).join('')}</div>`);
}
function catalog(b) {
  const resume = bookOf() === b && !completed(db.current) ? current() : inBook(b).find(l=>!completed(l.id)) || lessons[b.start-1];
  return head('课程目录', `标准日本语 · 第二版　/　共 ${books.length} 册，${units.length} 个单元，${lessons.length} 课`,
    link('about', 'N5 → N1 学习路线 ' + ic('right'), 'light')) +
    volumeTabs(b, 'catalog') +
    `<section class="intro">${b.id===1 ? link('kana', '<span class="kanaIcon">あ</span><div><strong>入门单元 · 五十音图</strong><p>清音、浊音、拗音与特殊音拍</p></div>' + ic('right'), 'box kanaLink')
    : link('lesson/' + resume.id + '/' + nextPart(resume.id), ic('book',30)+`<div><strong>第 ${num(resume.no)} 课 · ${resume.title}</strong><p>${b.goal}</p></div>` + ic('right'), 'box kanaLink')}
    ${link('exam/'+b.final,ic('target',31)+`<div><strong>${b.name} · 综合测验</strong><p>词汇、语法、听力与阅读 · 24 题${db.exams[b.final]!=null ? ' · 最高 '+db.exams[b.final]+'%' : ''}</p></div>` +ic('right'),'box kanaLink')}</section>
    <div class="catalog">${b.unitIds.map(i=>unitList(i)).join('')}</div>`;
}
function practice(mode,b) {
  const item = skills.find(x=>x[2]===mode);
  return head('专项训练', '选择分册和技能，单项练习会记入对应课程。',
    link('exam/'+b.final,b.name+'综合测验 '+ic('arr'),'primary'))+
    volumeTabs(b, 'practice/'+(item ? mode : 'units'))+skillCards(null,b.id)+
    `<div class="line sectionTitle"><h2>${item ? item[0]+' · 选择课程' : b.name+' · 单元测验'}</h2>${item ? link('practice/units/'+b.id, '单元测验 '+ic('right'), 'muted') : ''}</div>
    <div class="catalog">${b.unitIds.map(i=>item ? unitList(i,mode) :
      link('exam/'+(i+1),`<div><b>第 ${unitNo(i)} 单元　${units[i]}</b><p>第 ${i*4+1-b.offset}–${i*4+4-b.offset} 课 · 8 道题</p></div><span>${db.exams[i+1]!=null?'最高 '+db.exams[i+1]+'%':''}${ic('right')}</span>`,'box testLink')).join('')}</div>`;
}
let lessonNow,
  partNow,
  exam = null,
  choice = null,
  kanaset = 0,
  kata = false,
  cardRun = null,
  tiles = [],
  placed = [],
  pass = false;
const shuffled = (a) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};
const star = (k) =>
  btn(
    'star:' + k,
    ic('star', 19, db.stars.includes(k)),
    'star ' + (db.stars.includes(k) ? 'saved' : ''),
    db.stars.includes(k) ? '取消收藏' : '收藏到复习本',
  );
// Contextual readings for the recorded dialogue. The base index is also used by vocabulary.
const dialogueReadings = new Map([
  ['毎日声に出して読むようにしていますか。', 'マイニチ、コエニダシテヨムヨーニシテイマスカ。'],
  ['営業部の方のはずです。', 'エーギョーブノカタノハズデス。'],
  ['高齢の方にとって分かりやすい名前ですか。', 'コーレーノカタニトッテワカリヤスイナマエデスカ。'],
  ['長い分、少し重くなります。', 'ナガイブン、スコシオモクナリマス。'],
  ['念のため明朝も見に行きます。', 'ネンノタメミョーチョーモミニイキマス。'],
  ['その分、配る資料を減らしてはどうでしょう。', 'ソノブン、クバルシリョーヲヘラシテワドーデショー。'],
  ['この味は港町ならではのものですね。', 'コノアジワミナトマチナラデワノモノデスネ。'],
  ['議題ごとに間を取りましょう。', 'ギダイゴトニマヲトリマショー。'],
]);
function phonetic(text) {
  const voice = dialogueReadings.get(text) ?? (typeof audioMap === 'undefined' ? null : audioMap[text]?.[1]);
  if (!voice) return '';
  const hira = voice.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96));
  return `<details class="reading"><summary>听读提示</summary><span lang="ja">${esc(hira)}</span><small>按合成音标注，ー 表示拉长一拍，助词按实际读音标记。</small></details>`;
}
function kanaHelp() {
  return `<details class="supp"><summary>入门速查 · 助词、数字与时间</summary>
 <h3>从句子结尾找意思</h3><p>日语常把谓语放在末尾。先听句尾，再看名词后面的小词。比如 私は学校へ行きます，は 提示话题「我」，へ 指方向「学校」，行きます 表示「去」。助词 は、へ、を 分别读 wa、e、o。</p>
 <h3>数字的组合</h3><p>一 いち、二 に、三 さん、四 よん／し、五 ご、六 ろく、七 なな／しち、八 はち、九 きゅう／く、十 じゅう。十一是 じゅういち，二十是 にじゅう。百 ひゃく、千 せん、一万 いちまん。三百、六百、八百分别读 さんびゃく、ろっぴゃく、はっぴゃく。</p>
 <h3>时刻与时长</h3><p>几点用数字加 時（じ），注意四時 よじ、七時 しちじ、九時 くじ。六時半 是六点半，六時間 是六小时。分钟用 分，常见读法有 一分 いっぷん、五分 ごふん、十分 じゅっぷん。</p>
 <h3>动词分组</h3><p>从基本形看，する、来る 和 ～する 属于三类。以 る 结尾且前一拍在い段或え段的词常是二类，例如 見る、食べる。帰る、入る、走る 是一类例外。其余以 う、く、ぐ、す、つ、ぬ、ぶ、む 等结尾的动词属于一类。</p>
 </details>`;
}
function wordRow({ w, r, z, key: k }) {
  return `<div class="word"><div><b lang="ja">${w}</b><span lang="ja">${r}</span></div><span>${z}</span>${sound(w)}${star(k)}</div>`;
}
function lessonPage(l, p) {
  lessonNow = l;
  partNow = p;
  if (p === 'grammar' && typeof DialogueCast !== 'undefined' && !navigator.connection?.saveData)
    DialogueCast.warm(l.id,'low');
  const n = l.id,
    idx = phases.indexOf(p);
  if (!completed(n)) {
    db.current = n;
    save();
  }
  const crumbs = `${link('catalog/' + l.book, ic('back', 17) + ' 课程目录')}<span>/</span>${bookOf(n).name}<span>/</span>第 ${num(Math.ceil(l.no / 4))} 单元`;
  const main = () => {
    switch (p) {
      case 'words':
        return `<p>先听发音，再读假名。点击星号把词加入复习本。</p><div class="wordlist">${words
          .filter((w) => w.id === n)
          .slice(0, 12)
          .map(wordRow)
          .join(
            '',
          )}</div><details class="supp"><summary>${l.book === 1 ? "课内补充词" : "单元复习词"} · 12 个</summary><div class="wordlist">${words
          .filter((w) => w.id === n)
          .slice(12)
          .map(wordRow)
          .join(
            '',
          )}</div></details>${link('exam/v' + n, '本课词义自测 · 12 题 ' + ic('arr', 16), 'light small')}`;
      case 'grammar':
        return l.grammar
          .map(
            ([form, note, example, cn], i) =>
              `<article><h3><em>${num(i + 1)}</em> ${form}</h3><p>${note}</p><div class="sample"><div><b lang="ja">${example}</b>${phonetic(example)}<p>${cn}</p></div>${sound(example)}</div></article>`,
          )
          .join('');
      case 'talk':
        if (typeof Scene !== 'undefined') return Scene.view(l);
        return `<div class="line"><p>先听一遍，再分角色朗读。</p>${btn('allTalk', ic('play', 13, true) + ' 连续播放', 'light small')}</div>${dialogue(l)}`;
      case 'listen':
      case 'read':
      case 'quiz':
        return '<div id="question"></div>';
      case 'speak':
        return speaking(l);
      case 'write':
        return writing(l);
    }
  };
  return `<div class="crumb">${crumbs}</div>${head('第 ' + num(l.no) + ' 课　' + l.title, l.goal, btn('speed', ic('sound') + ' ' + db.speed + '×', 'light'))}
 <div class="study"><aside class="box phases"><b>本课进度　${finished(n).length} / 8</b>${bar(finished(n).length * 12.5)}
 ${phases.map((phase, i) => link('lesson/' + n + '/' + phase, '<span>' + num(i + 1) + '</span>' + labels[i] + (finished(n).includes(phase) ? ic('check', 16) : ''), phase === p ? 'selected' : '')).join('')}</aside>
 <section class="box sheet"><div class="line"><h2>${labels[idx]}</h2><span class="muted">${num(idx + 1)} / 08</span></div>${main()}
 <div class="line bottomline">${idx ? link('lesson/' + n + '/' + phases[idx - 1], ic('back', 16) + ' 上一步', 'muted') : link('kana', '五十音图', 'muted')}${btn('advance', (idx === 7 ? '完成测验' : '完成并继续') + ic('arr'), 'primary next')}</div></section></div>`;
}
function dialogue(l) {
  return l.talk
    .map(
      ([text, zh], i) =>
        `<div class="talk"><span>${i % 2 ? 'B' : 'A'}</span><div><b lang="ja">${text}</b>${phonetic(text)}<details><summary>查看译文</summary>${zh}</details></div>${sound(text,'','播放角色台词',actorVoice(l,i))}</div>`,
    )
    .join('');
}
function speakAll(el, i = 0) {
  if (i === 0 && el.classList.contains('voicing')) {
    silence();
    return;
  }
  if (!lessonNow?.talk[i]) return;
  play(lessonNow.talk[i][0], el, () => {
    if (el.isConnected) speakAll(el, i + 1);
  }, db.speed, actorVoice(lessonNow,i));
}
function voiceCredit(l) {
  const names=actorVoice(l,0)==='hana'?['春日部つむぎ','玄野武宏']:['青山龍星','No.7'];
  return typeof DialogueCast==='undefined'?'':`<p class="refLine">日语合成音　A　VOICEVOX:${names[0]}　 B　VOICEVOX:${names[1]}　${link('credits','配音说明')}</p>`;
}
function speaking(l) {
  return `<p>逐句听示范，跟读后录下自己的声音。对照原音，留意长音、停顿和句尾语调。</p>
 ${l.talk.map(([x, z], i) => `<div class="sample"><div><b lang="ja">${x}</b>${phonetic(x)}<p>${z}</p></div>${sound(x,'','播放角色台词',actorVoice(l,i))}${btn('rec:' + i, ic('mic', 18), 'rec', '录音跟读')}</div><div id="take${i}" class="take"></div>`).join('')}
 ${l.book>1 ? `<h3>脱稿挑战</h3><div class="sample"><p>${l.goal}。试用一个本课句型，${l.book>=5 ? '补充一条不同意见' : '换一个细节再说一遍'}。</p>${btn('rec:4',ic('mic',18),'rec','录制自由表达')}</div><div id="take4" class="take"></div>` : ''}
 <p class="muted">每次最多录制 30 秒，切到后台会停止录音。录音仅在本页回放，离开即清除。没有麦克风时可直接朗读。</p>
 <label class="confirm"><input type="checkbox" id="spoken"> 我已开口跟读，并对照示范检查了发音</label>${voiceCredit(l)}`;
}
let recorder = null,
  requestId = 0,
  micWaiting = false,
  recordTimer = null;
const recUrls = new Map();
function releaseTracks(stream) {
  stream?.getTracks().forEach((track) => track.stop());
}
function stopRec(discard = true) {
  // Revoke pending permission requests logically. Late streams must be released
  // before a recorder is created, including after navigating to another lesson.
  requestId++;
  micWaiting = false;
  clearTimeout(recordTimer);
  const r = recorder;
  recorder = null;
  if (r) {
    try {
      if (r.state !== 'inactive') r.stop();
    } catch {
      /* The browser already stopped the device. */
    } finally {
      releaseTracks(r.stream);
    }
  }
  $$('.rec').forEach((b) => {
    if (b.classList.contains('red') || b.dataset.waiting) {
      b.classList.remove('red');
      delete b.dataset.waiting;
      b.innerHTML = ic('mic', 18);
      b.setAttribute('aria-label', '录音跟读');
      const take = b.parentElement.nextElementSibling;
      if (take) take.textContent = discard ? '' : '录音已停止，麦克风已释放。';
    }
  });
  if (discard) {
    for (const [take, url] of recUrls) {
      take.querySelector('audio')?.pause();
      take.replaceChildren();
      URL.revokeObjectURL(url);
    }
    recUrls.clear();
  }
}
async function record(i, b) {
  if (micWaiting) {
    stopRec(false);
    return;
  }
  if (recorder) {
    if (recorder.state === 'recording') {
      try {
        recorder.stop();
        releaseTracks(recorder.stream);
      } catch {
        stopRec(false);
      }
    }
    return;
  }
  silence();
  const token = ++requestId,
    take = $('#take' + i);
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    take.textContent = '当前浏览器不支持录音，请用 HTTPS 或本机浏览器打开，也可直接跟读。';
    return;
  }
  if (recUrls.has(take)) {
    URL.revokeObjectURL(recUrls.get(take));
    recUrls.delete(take);
  }
  let stream;
  try {
    micWaiting = true;
    b.dataset.waiting = '1';
    b.setAttribute('aria-label', '取消录音请求');
    take.textContent = '等待麦克风权限，点击录音按钮可取消。';
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (token !== requestId || document.hidden || !b.isConnected) {
      releaseTracks(stream);
      return;
    }
    micWaiting = false;
    delete b.dataset.waiting;
    const r = (recorder = new MediaRecorder(stream)),
      chunks = [];
    r.ondataavailable = (e) => {
      if (token === requestId && e.data.size) chunks.push(e.data);
    };
    r.onerror = () => {
      if (token !== requestId) return;
      stopRec(false);
      take.textContent = '录音中断，请检查设备后重试。';
    };
    r.onstop = () => {
      releaseTracks(stream);
      if (token !== requestId) return;
      clearTimeout(recordTimer);
      recorder = null;
      b.classList.remove('red');
      b.innerHTML = ic('mic', 18);
      b.setAttribute('aria-label', '录音跟读');
      if (!chunks.length) {
        take.textContent = '未收到录音数据，请重试。';
        return;
      }
      const player = document.createElement('audio');
      player.controls = true;
      player.setAttribute('aria-label', '回听录音');
      const url = URL.createObjectURL(new Blob(chunks, { type: r.mimeType }));
      recUrls.set(take, url);
      player.src = url;
      player.onplay = () => {
        silence(player);
      };
      player.onerror = () => {
        take.textContent = '浏览器无法回放此录音，请重试。';
      };
      take.replaceChildren(player);
    };
    r.start();
    b.classList.add('red');
    b.setAttribute('aria-label', '停止录音');
    b.innerHTML = ic('pause', 16, true);
    take.textContent = '录音中… 再点一次停止';
    recordTimer = setTimeout(() => {
      if (token === requestId && r.state === 'recording') record(i, b);
    }, 30000);
  } catch {
    releaseTracks(stream);
    if (token !== requestId) return;
    stopRec(false);
    take.textContent = '未能开始录音。请检查麦克风与权限，也可以直接开口跟读。';
  }
}
function writing(l) {
  const [prompt, answer, task, model] = l.write;
  tiles = shuffled(answer.split('/'));
  placed = [];
  return `<h3>01　组句</h3><p>${prompt} 点击词块排列，再点上方词块可撤回。</p><div id="build"></div><div id="bank"></div>
 <div class="line">${btn('clearTiles', '重新排列', 'muted')}${btn('checkTiles', '检查答案', 'light')}</div><div id="tileFeedback" role="status"></div>
 <h3>02　动笔写一写</h3><p>${task}</p><textarea maxlength="1500" id="note" aria-label="日语短文" placeholder="用日语写在这里，内容自动保存在本机…">${esc(db.notes[l.id] || '')}</textarea>
 <small id="wordCount">${[...(db.notes[l.id]||'').trim()].length} 字</small>
 <details><summary>${l.book>=4 ? '对照参考片段与自查要点' : '对照参考表达'}</summary><div class="sample"><b lang="ja">${model}</b>${sound(model)}</div>${l.book>=4 ? '<p>自查：用自己的话说明材料要点了吗？举例能支持结论吗？检查句末语体是否一致。参考片段可继续扩写。</p>' : ''}</details>
 ${pad(l.words[0][0])}<label class="confirm"><input type="checkbox" id="written"> 我已写下句子，并对照范例自查</label>`;
}
const pad = (t) =>
  `<details class="pad"><summary>打开手写练习板</summary><p>用手指或鼠标描写，参考字可修改。笔迹在本页临时保留。</p><div><input maxlength="2" aria-label="参考字" id="copyChar" value="${esc([...t][0])}">${btn('wipe', '清除笔迹', 'light small')}</div><div class="square"><span id="ghost">${esc([...t][0])}</span><canvas width="640" height="640" aria-label="手写板"></canvas></div></details>`;
function initPad() {
  const canvas = $('canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.lineWidth = 12;
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.strokeStyle = '#273d44';
  function point(e) {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) * 640) / r.width, ((e.clientY - r.top) * 640) / r.height];
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    ctx.beginPath();
    ctx.moveTo(...point(e));
  };
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) {
      ctx.lineTo(...point(e));
      ctx.stroke();
    }
  };
  $('#copyChar').oninput = (e) => {
    $('#ghost').textContent = [...e.target.value][0] || '';
    ctx.clearRect(0, 0, 640, 640);
  };
}
function updateTiles() {
  const tile = (i, rm) => btn((rm ? 'undo:' : 'put:') + i, tiles[i], 'tile');
  $('#build').innerHTML = placed.map((i) => tile(i, true)).join('') || '<p>在这里组成日语句子</p>';
  $('#bank').innerHTML = tiles.map((x, i) => (placed.includes(i) ? '' : tile(i))).join('');
  $('#tileFeedback').innerHTML = '';
  pass = false;
}
function checkTiles() {
  const ans = lessonNow.write[1].replaceAll('/', ''),
    entered = placed.map((i) => tiles[i]).join('');
  pass = ans === entered;
  $('#tileFeedback').innerHTML = pass
    ? '<div class="correct feedback">组句正确！' + sound(ans) + '</div>'
    : '<div class="wrong feedback">再检查一下语序和标点。<details><summary>查看参考语序</summary>' +
      ans +
      '</details></div>';
}
function question(code) {
  const [n, kind] = code.split('-'),
    l = lessons[n - 1];
  if (kind === 'quiz') return { code, kind, title: '语法选择', values: l.test };
  if (kind === 'read' || kind === 'listen')
    return {
      code,
      kind,
      title: kind === 'listen' ? '听音选择' : '阅读短文',
      context: l[kind][0],
      values: l[kind].slice(1),
    };
  const i = Number(kind.slice(1)) % l.words.length,
    [word, read, meaning] = l.words[i];
  const other = shuffled([...new Set(l.words.map(w => w[2]).filter(z => z !== meaning))]).slice(0,2);
  return {
    code,
    kind,
    title: '词义辨析',
    values: [word + ' 的意思是？', meaning, ...other, word + '（' + read + '）表示“' + meaning + '”。'],
  };
}
function showQ(q, info = '') {
  const [prompt, ans, x, y] = q.values,
    opts = shuffled([ans, x, y]);
  choice = { q, opts, picked: false };
  const context =
    q.kind === 'listen'
      ? `<div class="listen">${btn('listen', ic('play', 21, true) + ' 播放录音', 'primary')} ${btn('slow', ic('sound', 17) + ' 慢速', 'light')}<details><summary>显示听力原文</summary><p lang="ja">${q.context}</p></details></div>`
      : q.kind === 'read'
        ? `<div class="passage" lang="ja">${q.context}${sound(q.context)}${phonetic(q.context)}</div>`
        : '';
  $('#question').innerHTML =
    `${info}${context}<h3>${esc(prompt)}</h3><div class="options">${opts.map((v, i) => btn('answer:' + i, '<b>' + 'ABCD'[i] + '</b>' + esc(v), 'option')).join('')}</div><div aria-live="polite" id="feedback"></div>`;
}
function answer(i) {
  if (choice.picked) return;
  choice.picked = true;
  const { q, opts } = choice,
    correct = opts[i] === q.values[1];
  $$('.option').forEach((b, j) => {
    b.disabled = true;
    if (opts[j] === q.values[1]) b.classList.add('correct');
    else if (i === j) b.classList.add('wrong');
  });
  if (q.code) {
    if (!correct && !db.errors.includes(q.code)) db.errors.push(q.code);
    if (correct) db.errors = db.errors.filter((x) => x !== q.code);
    save();
  }
  if (exam && correct) exam.score++;
  pass = !!exam || correct;
  $('#feedback').innerHTML =
    `<div class="feedback ${correct ? 'correct' : 'wrong'}"><strong>${correct ? '回答正确！' : '正确答案是 ' + esc(q.values[1])}</strong><p>${esc(q.values.at(-1))}</p>${!correct && q.code ? '<small>已收进复习本，答对后自动移出。</small>' : ''}</div>` +
    (exam
      ? btn(
          'nextQ',
          exam.index === exam.qs.length - 1 ? '查看结果' : '下一题 ' + ic('arr'),
          'primary afterQ',
        )
      : !correct
        ? btn('retry', '重新作答', 'light afterQ')
        : '');
}
function buildExam(type) {
  let qs = [],
    title = '';
  if (type.startsWith('v')) {
    const n = Number(type.slice(1));
    qs = Array.from({ length: 12 }, (_, i) => question(n + '-w' + i));
    title = lessonLabel(n) + ' · 核心词汇';
  } else if (type === 'errors') {
    qs = db.errors.map(question);
    title = '错题重练';
  } else if (type === 'kana') {
    const sounds = soundGroups[kanaset].chars.filter((c) => c[0] !== '　');
    qs = shuffled(sounds)
      .slice(0, 10)
      .map(([h, k, r]) => ({
        title: '假名辨音',
        kind: 'listen',
        context: h,
        values: [
          '选出听到的假名',
          kata ? k : h,
          ...shuffled(sounds.filter((c) => c[2] !== r && c[2].replace('di', 'ji') !== r))
            .slice(0, 2)
            .map((c) => c[+kata]),
          h + ' / ' + k + '　' + r,
        ],
      }));
    title = '假名辨音';
  } else {
    const b = books.find(b => b.final === type);
    const u = b ? 0 : Number(type);
    title = b ? b.name + '综合测验' : bookOf(u * 4).name + ' · 第 ' + unitNo(u - 1) + ' 单元测验';
    const pool = shuffled(b ? inBook(b) : unitLessons(u - 1));
    const kinds = ['quiz', 'listen', 'read', 'w'];
    for (let j = 0; j < (u ? 8 : 24); j++) {
      const l = pool[j % pool.length],
        kind = kinds[(j + Math.floor(j / pool.length)) % 4];
      qs.push(question(l.id + '-' + (kind === 'w' ? 'w' + Math.floor(Math.random() * 12) : kind)));
    }
  }
  exam = { qs: shuffled(qs), title, type, index: 0, score: 0 };
  return `<div class="single">${head(title, '每题作答后显示解析，错题可在复习本里重新练习。', link(type === 'errors' ? 'review' : type === 'kana' ? 'kana' : type.startsWith('v') ? 'lesson/' + type.slice(1) + '/words' : 'catalog/' + (books.find(b => b.final === type) || bookOf(Number(type)*4)).id, '退出测验', 'light'))}<div class="box sheet" id="question"></div></div>`;
}
function nextQuestion() {
  const { qs, index, score, type } = exam;
  if (index >= qs.length) {
    const percent = qs.length ? Math.round((score / qs.length) * 100) : 0;
    if (qs.length) {
      if (/^(?:\d+|b\d+)$/.test(type)) db.exams[type] = Math.max(percent, db.exams[type] || 0);
      activity('exam-' + type);
    }
    const volume = books.find(b => b.final === type);
    const next = volume ? books[volume.id] : null;
    const forward = next ? link('catalog/' + next.id, '前往' + next.name, 'light') :
      /^\d+$/.test(type) && Number(type)>0 ?
        link('catalog/' + bookOf(Number(type)*4).id, '返回本册', 'light') : '';
    $('#question').innerHTML =
      `<div class="result"><h1>${qs.length ? percent + '%' : '没有待复习的错题'}</h1><p>答对 ${score} / ${qs.length} 题</p>${type === 'kana' ? link('kana', '返回五十音图', 'light') : type.startsWith('v') ? link('lesson/' + type.slice(1) + '/words', '回到课件', 'light') : link('review', '查看复习本', 'light')} ${forward} ${qs.length ? btn('again', '再练一次', 'primary') : ''}</div>`;
    return;
  }
  const q = qs[index];
  showQ(
    q,
    `<div class="line"><b>${q.title}</b><span>${index + 1} / ${qs.length}</span></div>${bar((index / qs.length) * 100)}`,
  );
}
function advance() {
  let l = lessonNow,
    n = l.id,
    p = partNow,
    index = phases.indexOf(p);
  if (p === 'speak' && !$('#spoken').checked) return toast('请先完成跟读，再勾选自查。');
  if (p === 'write' && (!pass || !$('#written').checked))
    return toast('请先完成组句并检查答案，再勾选写作自查。');
  if (['listen', 'read', 'quiz'].includes(p) && !pass)
    return toast(choice?.picked ? '先看解析，再点“重新作答”答对本题。' : '请先选择一个答案。');
  mark(n, p);
  if (index !== 7) return go('lesson/' + n + '/' + phases[index + 1]);
  const done = completed(n);
  modal(
    done ? lessonLabel(n) + '已完成' : '随堂测验已完成',
    `<p>${done ? '听说读写与课件都已完成。可以继续学习，或到复习本巩固。' : '本课已完成 ' + finished(n).length + ' / 8 项，可以继续补齐其他环节。'}</p><div class="actions">${link('review', '复习本', 'light')}${link(done ? (n % 4 ? 'lesson/' + (n + 1) + '/words' : 'exam/' + n / 4) : 'lesson/' + n + '/' + nextPart(n), done ? (n % 4 ? '下一课' : '单元测验') : '继续本课', 'primary')}</div>`,
  );
}
function kana() {
  const { chars } = soundGroups[kanaset];
  return `<div class="single">${head('五十音图', '每个假名通常占一拍。点按听音，跟读后再试着默写。', link('exam/kana', '听音辨假名 ' + ic('arr'), 'primary'))}
 <div class="box sheet"><div class="line wrapline"><div class="tabs">${soundGroups.map(({ name }, i) => btn('set:' + i, name, kanaset === i ? 'selected' : '')).join('')}</div>${btn('script', kata ? '切换平假名' : '切换片假名', 'light small')}</div>
 <p>${['先按行练习，左到右是 a、i、u、e、o。平假名常写助词和词尾，片假名常写外来语。を 作助词读 o。', '右上角的两点表示浊音，小圆圈表示半浊音。じ 与 ぢ、ず 与 づ 的现代标准发音相同。', '小写的 ゃ、ゅ、ょ 跟在い段假名后，合成一个音拍。每行从左到右对应 ya、yu、yo。'][kanaset]}</p><div class="kanaGrid ${kanaset === 2 ? 'three' : ''}">${chars.map(([h, k, r]) => (h === '　' ? '<span></span>' : `<button lang="ja" data-say="${h}"><b>${kata ? k : h}</b><small>${r}</small></button>`)).join('')}</div>
 ${pad(chars[0][+kata])}${kanaHelp()}<h2>听清一拍的差别</h2>${basics.map(([t, d, a, b, m]) => `<article><h3>${t}</h3><p>${d}</p><b lang="ja">${a}</b> ${sound(a)}　<b lang="ja">${b}</b> ${sound(b)}　${m}</article>`).join('')}
 ${link('lesson/1/words', '开始第一课 ' + ic('arr'), 'primary')}</div></div>`;
}
const reviewWords = () => words.filter((w) => db.stars.includes(w.key));
const due = () => reviewWords().filter((w) => !db.cards[w.key] || db.cards[w.key].due <= day());
function review(tab) {
  const items = reviewWords(),
    notes = lessons.filter((l) => db.notes[l.id]?.trim());
  const opts = [
    ['words', '收藏词汇', items.length],
    ['errors', '错题', db.errors.length],
    ['notes', '写作记录', notes.length],
  ];
  const arr = tab === 'notes' ? notes : tab === 'errors' ? db.errors : items;
  return (
    head(
      '复习本',
      '收藏的词会按记忆情况安排复习。选择“还不熟”可在本轮再练。',
      items.length
        ? link('cards', due().length ? '复习到期词 · ' + due().length : '重温全部词汇', 'primary')
        : '',
    ) +
    `<div class="tabs space">${opts.map(([k, t, n]) => link('review/' + k, t + ' ' + n, (tab || 'words') === k ? 'selected' : '')).join('')}</div>
 <div class="box sheet">${
   !arr.length
     ? `<div class="result"><h3>${tab === 'errors' ? '目前没有错题' : tab === 'notes' ? '还没有写作记录' : '还没有收藏词汇'}</h3><p>${tab === 'errors' ? '听力、阅读和测验中的错题会自动出现在这里。' : tab === 'notes' ? '在写作练习中输入的短文会自动保存在这里。' : '在课程的核心词汇旁点亮星号，即可建立自己的词卡。'}</p>${link('lesson/' + db.current + '/' + (tab === 'notes' ? 'write' : tab === 'errors' ? 'quiz' : 'words'), '前往当前课程 ' + ic('arr'), 'primary')}</div>`
     : tab === 'notes'
       ? notes
           .map(
             (l) =>
               `<article>${link('lesson/' + l.id + '/write', lessonLabel(l.id) + ' · ' + l.title + ' ' + ic('pen', 16))}<p class="pre">${esc(db.notes[l.id])}</p></article>`,
           )
           .join('')
       : tab === 'errors'
         ? link('exam/errors', '错题重练 ' + ic('arr'), 'primary') +
           db.errors
             .map((c) => {
               const q = question(c);
               return `<article><p>${lessonLabel(c.split('-')[0])} · ${q.title}</p><b>${q.values[0]}</b><details><summary>查看答案</summary>${q.values[1]}　${q.values.at(-1)}</details></article>`;
             })
             .join('')
         : '<div class="wordlist">' + items.map(wordRow).join('') + '</div>'
 }</div>`
  );
}
function cards() {
  if (!cardRun) cardRun = shuffled(due().length ? due() : reviewWords());
  const item = cardRun[0];
  return `<div class="single">${head('词卡复习', '先回忆读音与意思，再翻开答案。', link('review', '退出复习', 'light'))}
 <div class="box result flash">${
   item
     ? `<p>${lessonLabel(item.id)} · 本轮剩余 ${cardRun.length} 个</p><h1 lang="ja">${item.w}</h1>${sound(item.w)}
 <div id="flip">${btn('reveal', '翻开答案', 'primary')}</div><div id="answerCard" hidden><h2 lang="ja">${item.r}</h2><p>${item.z}</p>${btn('known:0', '还不熟', 'light')} ${btn('known:1', '记住了', 'primary')}</div>`
     : '<h2>本轮复习完成</h2>' + link('review', '返回复习本', 'primary')
 }</div></div>`;
}
function known(ok) {
  let w = cardRun.shift(),
    c = db.cards[w.key] || { level: 0 };
  c.level = ok ? Math.min(c.level + 1, 5) : 0;
  c.due = day([0, 1, 3, 7, 14, 30][c.level]);
  db.cards[w.key] = c;
  if (!ok) cardRun.push(w);
  else activity('card-' + w.key, false);
  save();
  render();
}
function about() {
  return `<div class="single">${head('从五十音到 N1', '按分册循序学习，也可以先做综合测验，再按错题回到课件。')}
 <div class="box sheet">${books.map(b=>`<article><h3><em>${b.level}</em>　${b.name} <small>已完成 ${bookDone(b)} / ${b.end - b.start + 1} 课</small></h3><p>${b.goal}</p>${link('catalog/'+b.id, '进入课程 '+ic('arr'), 'light small')}</article>`).join('')}
 <h3>课程说明</h3><p>按《新版中日交流标准日本语》第二版六册课序和主题编排的原创精讲。共 104 课，每课 12 个核心词条，另有 12 个补充或单元复习词条。课程没有收录教材原文或原版音频。</p>
 <p>级别用于安排学习顺序，练习成绩仅反映本站表现。备考区提供分级词卡、真人原声、长篇精读与分段计时模考。完成训练不等于达到考试合格标准。</p><div class="actions">${link('jlpt','进入 JLPT 备考','primary')}${link('credits','资料与授权','light')}</div>
 <p>情景对话和口语跟读由 VOICEVOX 分角色合成。其他课件和词卡使用 Open JTalk 与 HTS Voice “Mei” 合成发音，语调可能与真人不同。备考区另有真人精听和文学朗读。录音和写作采用自主对照，不自动判分。进度保存在当前浏览器，可从头像菜单导出。</p>
 <a class="muted" href="https://github.com/oumaekumi/jphub">GitHub · oumaekumi/jphub ${ic('right')}</a></div></div>`;
}
function search() {
  if (!libraryReady) return;
  if (recorder || micWaiting) stopRec(false);
  modal(
    '搜索课程和词汇',
    '<input id="query" type="search" autocomplete="off" placeholder="输入中文、日语、假名或课号" aria-label="搜索"><div id="hits"></div>',
  );
  const input = $('#query');
  input.focus();
  input.oninput = () => {
    const q = input.value.trim().toLowerCase(),
      match = (s) => s.toLowerCase().includes(q);
    const ls = lessons.filter(
      (l) => Number(q) === l.id || Number(q) === l.no || match([bookOf(l.id).name, l.title, l.goal, l.jp, ...l.grammar.flat()].join(' ')),
    );
    const ws = words.filter(w => (w.id <= 24 || Number(w.key.split('-')[1]) < 12) && match(w.w + w.r + w.z));
    $('#hits').innerHTML = q
      ? ls
          .map((l) =>
            link(
              'lesson/' + l.id + '/' + (l.grammar.flat().some(match) ? 'grammar' : 'words'),
              lessonLabel(l.id) + ' · ' + l.title + ic('right'),
              'hitRow',
            ),
          )
          .join('') +
          ws
            .map((w) =>
              link(
                'lesson/' + w.id + '/words',
                esc(w.w + '　' + w.r + ' · ' + w.z) + '<small>' + lessonLabel(w.id) + '</small>',
                'hitRow',
              ),
            )
            .join('') || '<p>未找到匹配内容，试试更短的关键词。</p>'
      : '<p>快速访问</p>' +
        link('kana', '五十音图' + ic('right'), 'hitRow') +
        link('catalog', '全部 ' + lessons.length + ' 课' + ic('right'), 'hitRow') +
        link('review', '复习本' + ic('right'), 'hitRow');
  };
  input.oninput();
}
function profile() {
  if (recorder || micWaiting) stopRec(false);
  const previous = progressStore.previous();
  modal(
    '我的学习',
    `<p>连续学习 ${streak()} 天，已经完成 ${doneCount()} 课。本周记录如下。</p><div class="week">${week()}</div>
 <label class="line">每日目标<select id="goal">${[1, 3, 5, 8].map((x) => `<option value="${x}" ${db.goal === x ? 'selected' : ''}>${x} 项</option>`).join('')}</select></label>
 <label class="line">朗读语速<select id="rate">${[0.7, 0.85, 1, 1.15].map((x) => `<option value="${x}" ${db.speed === x ? 'selected' : ''}>${x}×</option>`).join('')}</select></label>
 <p>完成一个课内环节、一次测验或记住一张词卡各计一项。每天同一项只计一次。</p><h3>进度备份</h3><p>学习记录仅保存在此浏览器。切换设备或网址前，请导出备份。导入会替换本机记录，并保留最近一次导入前的存档。备份含短文，请妥善保管。</p>
 <p id="backupMsg" role="status"></p><div class="actions">${previous ? btn('restore', '恢复上次记录', 'light') : ''}${btn('export', '导出记录', 'light')}${btn('import', '导入记录', 'light')}</div><input hidden id="load" type="file" accept=".json"> `,
  );
  $('#goal').onchange = (e) => {
    db.goal = Number(e.target.value);
    save();
    if (location.hash === '#home' || !location.hash) {
      $('#app').innerHTML = home();
      updateRing();
    }
  };
  $('#rate').onchange = (e) => {
    db.speed = Number(e.target.value);
    save();
    const b = $('[data-a="speed"]');
    if (b) b.innerHTML = ic('sound') + ' ' + db.speed + '×';
  };
  $('#load').onchange = async (e) => {
    const input = e.target,
      f = input.files[0];
    if (!f) return;
    const notice = $('#backupMsg');
    try {
      if (f.size > progressStore.limit) {
        notice.textContent = '备份超过 3 MB，未导入。';
        return;
      }
      const data = progressStore.decode(await f.text());
      if (input.isConnected) importProgress(data);
    } catch {
      notice.textContent = '备份内容或版本无效。当前记录未更改。';
    } finally {
      input.value = '';
    }
  };
  const restore = $('[data-a="restore"]');
  if (restore) restore.onclick = () => importProgress(previous.data, true);
}
function go(route) {
  if (location.hash === '#' + route) render();
  else location.hash = route;
}
function updateRing() {
  const ring = $('.ring');
  if (ring) ring.style.setProperty('--portion', Number(ring.dataset.portion) + '%');
}
function render() {
  if (typeof Study !== 'undefined') Study.cleanup();
  if (!libraryReady) {
    $('#app').innerHTML = '<section class="box sheet"><h1>课程文件未完整加载</h1><p>本机记录未改动。请检查网络或重新解压离线包，再重试。</p>' + btn('reload', '重新加载', 'primary') + '</section>';
    return;
  }
  silence();
  stopRec();
  $('#dialog').close();
  lessonNow = null;
  partNow = null;
  choice = null;
  exam = null;
  pass = false;
  let [page, a, b] = (location.hash.slice(1) || 'home').split('/');
  if (page === 'review' && !['words', 'errors', 'notes'].includes(a)) a = 'words';
  if (page === 'practice' && !skills.some((x) => x[2] === a)) a = undefined;
  if (page !== 'cards') cardRun = null;
  if (page !== 'home') unitShown = -1;
  let view;
  if (page === 'lesson' && lessons[Number(a) - 1] && phases.includes(b))
    view = lessonPage(lessons[Number(a) - 1], b);
  else if (page === 'jlpt' || page === 'credits')
    view = typeof Study === 'undefined' ? '<h1>备考组件未加载，请刷新后重试</h1>' :
      page === 'credits' ? Study.credits() : Study.view(a,b);
  else if (page === 'catalog') view = catalog(resolveBook(a));
  else if (page === 'practice') view = practice(a, resolveBook(b));
  else if (page === 'review') view = review(a);
  else if (page === 'cards') view = cards();
  else if (page === 'kana') view = kana();
  else if (page === 'about') view = about();
  else if (page === 'exam' && examIds.has(a)) view = buildExam(a);
  else {
    page = 'home';
    view = home();
  }
  header(page, page === 'catalog' ? resolveBook(a) : page === 'practice' ? resolveBook(b) :
    page === 'lesson' ? bookOf(lessonNow.id) : null);
  $('#app').innerHTML = view;
  storageNotice();
  updateRing();
  if (exam) nextQuestion();
  if (lessonNow && ['read', 'listen', 'quiz'].includes(partNow))
    showQ(question(lessonNow.id + '-' + partNow));
  if (partNow === 'write') {
    updateTiles();
    $('#note').oninput = (e) => {
      db.notes[lessonNow.id] = e.target.value;
      $('#wordCount').textContent = [...e.target.value.trim()].length + ' 字';
      save();
    };
  }
  initPad();
  if (page==='lesson' && partNow==='talk' && typeof Scene !== 'undefined') Scene.mount();
  if (page === 'jlpt' && typeof Study !== 'undefined') Study.mount();
  document.title = ($('#app h1')?.textContent || '日语自习室') + ' · JPHub';
  window.scrollTo(0, 0);
  $('#app').focus({ preventScroll: true });
  $('.phases .selected')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  window.scrollTo(0, 0);
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('button,a');
  if (!el) return;
  if (el.tagName === 'A') {
    if (el.hash && el.hash === location.hash) {
      e.preventDefault();
      render();
    }
    return;
  }
  if ((micWaiting || recorder) && !el.classList.contains('rec')) stopRec(false);
  if (el.dataset.say) {
    play(el.dataset.say, el, null, db.speed, el.dataset.voice);
    return;
  }
  const [a, v] = (el.dataset.a || '').split(':'),
    i = Number(v);
  switch (a) {
    case 'profile':
    case 'speed':
      profile();
      break;
    case 'search':
      search();
      break;
    case 'close':
      $('#dialog').close();
      break;
    case 'books':
      bookMenu();
      break;
    case 'unit':
      unitShown = i;
      $('#app').innerHTML = home();
      updateRing();
      break;
    case 'star':
      db.stars = db.stars.includes(v) ? db.stars.filter((x) => x !== v) : [...db.stars, v];
      save();
      if (location.hash.startsWith('#review')) render();
      else {
        el.outerHTML = star(v);
        toast(db.stars.includes(v) ? '已加入复习本' : '已取消收藏');
      }
      break;
    case 'advance':
      advance();
      break;
    case 'allTalk':
      speakAll(el);
      break;
    case 'rec':
      record(i, el);
      break;
    case 'put':
      placed.push(i);
      updateTiles();
      break;
    case 'undo':
      placed = placed.filter((x) => x !== i);
      updateTiles();
      break;
    case 'clearTiles':
      placed = [];
      updateTiles();
      break;
    case 'checkTiles':
      checkTiles();
      break;
    case 'wipe':
      $('canvas').getContext('2d').clearRect(0, 0, 640, 640);
      break;
    case 'slow':
    case 'listen':
      play(choice.q.context, el, null, a === 'slow' ? 0.7 : db.speed);
      break;
    case 'answer':
      answer(i);
      break;
    case 'retry':
      pass = false;
      showQ(choice.q);
      break;
    case 'nextQ':
      silence();
      exam.index++;
      nextQuestion();
      window.scrollTo(0, 0);
      break;
    case 'again':
      render();
      break;
    case 'set':
      kanaset = i;
      render();
      break;
    case 'script':
      kata = !kata;
      render();
      break;
    case 'reveal':
      $('#flip').hidden = true;
      $('#answerCard').hidden = false;
      break;
    case 'known':
      known(i);
      break;
    case 'import':
      $('#load').click();
      break;
    case 'export':
      downloadRecord(JSON.stringify(db));
      break;
    case 'original':
      downloadRecord(progressStore.damaged, true);
      break;
    case 'resave':
      if (save()) toast('进度已保存');
      break;
    case 'reload':
      location.reload();
      break;
  }
});
document.addEventListener('keydown', (e) => {
  if (
    (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key === 'k')) &&
    !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) &&
    !$('#dialog').open
  ) {
    e.preventDefault();
    search();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    silence();
    if (recorder || micWaiting) stopRec(false);
  } else checkExternal();
});
window.addEventListener('hashchange', render);
window.addEventListener('pagehide', () => {
  silence();
  stopRec();
});
render();
