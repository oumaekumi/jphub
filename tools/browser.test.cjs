// Optional integration checks for a local checkout only. Uses fake media in
// an isolated context and a loopback server with an explicit asset allowlist.
'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs/promises');
const { chromium } = require('playwright');
const key = 'jphub-v1';
const read = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);

test('JPHub browser checks', async (t) => {
  const server = http.createServer(async (req, res) => {
    const file = req.url.split('?')[0].slice(1) || 'index.html';
    if (
      !/^(index\.html|(app|audio|course|library|progress|study|scenes|history)\.js|(style|study|practice)\.css|assets\/(coast\.webp|skills\.webp|actors\/(campus|office)-(326|510)\.webp|dialogue\/(hana|ren|kei|yui)-[0-9a-f]{12}\.mp3|official\/(index\.js|20(12|18)-N[1-5](V|G|R|L|script)-\d+\.webp)|mark\.svg|audio\/[0-9a-f]{12}\.mp3|prep\/((prepBank|prepSounds|prepNative|prepStrokes|reading|listening|papers)\.js|(words|mock|native)\/(book)?[0-9-]+\.(mp3|flac))))$/.test(
        file,
      )
    ) {
      res.writeHead(404).end();
      return;
    }
    try {
      const body = await fs.readFile(path.join(__dirname, '..', file));
      const type = {
        js: 'text/javascript',
        css: 'text/css',
        html: 'text/html',
        svg: 'image/svg+xml',
        webp: 'image/webp',
        png: 'image/png',
        mp3: 'audio/mpeg',
        flac: 'audio/flac',
      }[file.split('.').pop()];
      res.writeHead(200, { 'Content-Type': type, 'Content-Length': body.length });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({
    headless: true,
    channel: process.env.JPHUB_BROWSER || undefined,
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
  });
  t.after(() => browser.close());
  let ctx, page, errors;
  t.beforeEach(async () => {
    ctx = await browser.newContext();
    errors = [];
    ctx.setDefaultTimeout(6000);
    ctx.on('page', (p) => {
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('console', (m) => {
        if (/violates.+content security policy/i.test(m.text())) errors.push(m.text());
      });
    });
    page = await ctx.newPage();
    await page.goto(base);
    await page.locator('.hero').waitFor();
  });
  t.afterEach(async () => {
    await ctx.close();
    assert.deepEqual(errors, []);
  });
  const click = async (sel) => page.locator(sel).first().click();
  const load = async (data) => {
    page.once('dialog', (d) => d.accept());
    await page
      .locator('#load')
      .setInputFiles({
        name: 'test.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(data)),
      });
  };
  await t.test('stored notes round trip as text and imports can be undone', async () => {
    await page.goto(base + '#lesson/1/write');
    const note = '記録 <例> & "ひらがな"';
    await page.fill('#note', note);
    const before = await read(page);
    await click('.avatar');
    const download = page.waitForEvent('download');
    await click('[data-a=export]');
    const file = await download;
    assert.deepEqual(JSON.parse(await fs.readFile(await file.path(), 'utf8')), before);
    await load({ ...before, current: 2, notes: { 2: '第二課' } });
    await page.locator('dialog').waitFor({ state: 'hidden' });
    assert.equal((await read(page)).current, 2);
    await click('.avatar');
    page.once('dialog', (d) => d.accept());
    await click('[data-a=restore]');
    await page.locator('dialog').waitFor({ state: 'hidden' });
    assert.deepEqual(await read(page), before);
    await page.goto(base + '#review/notes');
    assert.equal(await page.locator('.pre').textContent(), note);
  });
  await t.test('denied writes never announce a successful import', async () => {
    await page.goto(base + '#lesson/1/write');
    await page.fill('#note', '原稿');
    const before = await read(page);
    await page.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('full', 'QuotaExceededError');
      };
    });
    await click('.avatar');
    await load({ ...before, current: 3 });
    await page.locator('#backupMsg').filter({ hasText: '未能写入' }).waitFor();
    assert.deepEqual(await read(page), before);
    assert.equal(await page.evaluate(() => db.current), 1);
    await click('[data-a=close]');
    await page.fill('#note', '草稿');
    await page.locator('#storageAlert').waitFor();
    assert.equal((await read(page)).notes['1'], '原稿');
  });
  await t.test(
    'broken data survives navigation and concurrent tabs do not overwrite the current snapshot',
    async () => {
      await page.evaluate((k) => localStorage.setItem(k, 'broken'), key);
      await page.reload();
      await page.locator('[data-a=original]').waitFor();
      await page.goto(base + '#lesson/3/words');
      await click('.star');
      assert.equal(await page.evaluate((k) => localStorage.getItem(k), key), 'broken');
      await page.evaluate((k) => localStorage.removeItem(k), key);
      await page.reload();
      const other = await ctx.newPage();
      await other.goto(base);
      await click('.star');
      await other.locator('#storageAlert').filter({ hasText: '其他标签页' }).waitFor();
      const saved = await read(page);
      await other.goto(base + '#lesson/2/write');
      await other.fill('#note', '別のタブ');
      assert.deepEqual(await read(page), saved);
    },
  );
  await t.test('audio plays and interruption stops a simulated microphone immediately', async () => {
    await click('.hero .sound');
    await page.waitForFunction(() => audio?.currentTime > 0);
    await page.goto(base + '#lesson/2/speak');
    await click('.rec');
    await page.waitForFunction(() => recorder?.state === 'recording');
    await page.evaluate(() => {
      window.testTrack = recorder.stream.getAudioTracks()[0];
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    assert.equal(await page.evaluate(() => window.testTrack.readyState), 'ended');
    assert.equal(await page.locator('.rec.red').count(), 0);
  });
  await t.test('late permission cannot start a recording after navigation', async () => {
    await page.goto(base + '#lesson/1/speak');
    await page.evaluate(() => {
      window.stopped = false;
      navigator.mediaDevices.getUserMedia = () =>
        new Promise((resolve) => {
          window.grant = () =>
            resolve({
              getTracks: () => [
                {
                  stop: () => {
                    window.stopped = true;
                  },
                },
              ],
            });
        });
    });
    await click('.rec');
    await page.goto(base + '#home');
    await page.locator('.hero').waitFor();
    assert(
      await page.evaluate(async () => {
        window.grant();
        await Promise.resolve();
        return window.stopped && !recorder;
      }),
    );
  });

  await t.test('all 104 lessons, 26 units and 6 finals stay within scope', async () => {
    await page.setViewportSize({width:375,height:812});
    const report = await page.evaluate(() => {
      const issues = [];
      const open = hash => {
        history.replaceState(null, '', '#' + hash);
        render();
        if (!document.querySelector('main h1') || document.documentElement.scrollWidth > innerWidth)
          issues.push(hash);
      };
      const checkExam = (type, first, last, size) => {
        open('exam/' + type);
        if (exam.qs.length !== size || new Set(exam.qs.map(q => q.code)).size !== size)
          issues.push('size ' + type);
        for (const q of exam.qs) {
          const id = Number(q.code.split('-')[0]);
          if (id < first || id > last || new Set(q.values.slice(1,4)).size !== 3)
            issues.push('options ' + q.code);
        }
      };
      for (const b of books) {
        for (const route of ['catalog/', 'practice/units/', 'practice/read/']) {
          open(route + b.id);
          if (document.querySelectorAll('.catalog > *').length !== b.unitIds.length)
            issues.push(route + b.id);
        }
        for (const u of b.unitIds) checkExam(String(u+1),u*4+1,u*4+4,8);
        checkExam(b.final,b.start,b.end,24);
        for (let k=0; k<24; k++) {
          answer(choice.opts.indexOf(choice.q.values[1]));
          document.querySelector('[data-a=nextQ]').click();
        }
        if (db.exams[b.final] !== 100) issues.push(b.name);
      }
      for (const l of lessons) {
        for (const phase of phases) {
          open('lesson/' + l.id + '/' + phase);
          if (phase === 'write') {
            for (const part of l.write[1].split('/'))
              [...document.querySelectorAll('#bank button')].find(b => b.textContent === part).click();
            checkTiles();
            if (!pass) issues.push('sentence ' + l.id);
          }
          if (['read','listen','quiz'].includes(phase)) {
            answer(choice.opts.findIndex(a => a !== choice.q.values[1]));
            if (pass || !db.errors.includes(l.id + '-' + phase)) issues.push('wrong ' + l.id);
            document.querySelector('[data-a=retry]').click();
            answer(choice.opts.indexOf(choice.q.values[1]));
            if (!pass || db.errors.length) issues.push('retry ' + l.id);
          }
        }
        checkExam('v' + l.id, l.id, l.id, 12);
        open('home');
      }
      progressStore.validate(JSON.parse(JSON.stringify(db)));
      return issues;
    });
    assert.deepEqual(report, []);
    await page.reload();
    assert.equal((await read(page)).exams.b6,100);
    await click('[data-a=books]');
    await click('dialog a[href="#catalog/3"]');
    await click('a[href="#lesson/49/words"]');
    await page.locator('.wordlist').first().waitFor();
    assert.match(await page.title(), /第 01 课/);
    assert.equal((await read(page)).current,49);
  });
  await t.test('a missing volume file cannot reset an advanced learner', async () => {
    await page.goto(base+'#lesson/104/write');
    await page.locator('#note').fill('記録を残す');
    const before = await read(page);
    await page.route('**/library.js*', route => route.abort());
    await page.reload();
    await page.getByText('课程文件未完整加载').waitFor();
    assert.deepEqual(await read(page),before);
    await page.unroute('**/library.js*');
    await click('[data-a=reload]');
    await page.locator('#note').waitFor();
    assert.equal(await page.locator('#note').inputValue(),'記録を残す');
  });
  await t.test('new study areas load on demand, keep old notes and save spaced reviews', async () => {
    assert.equal(await page.evaluate(()=>typeof prepBank),'undefined');
    await page.goto(base+'#lesson/1/write');
    await page.fill('#note','手紙を書く');
    await page.goto(base+'#jlpt/N5/w');
    await page.waitForSelector('.deckItem');
    await page.fill('#prepSearch','<img>');
    assert.equal(await page.locator('.deckItem').count(),0);
    await page.fill('#prepSearch','');
    await click('.deckItem');
    await click('[data-a="prep:knowCard"]');
    await page.reload();
    await page.waitForSelector('.deckItem');
    const data=await read(page);
    assert.equal(Object.keys(data.study.cards).length,1);
    assert.equal(data.notes[1],'手紙を書く');
    await page.goto(base+'#jlpt/N3/k');
    await click('.deckk button');
    await click('[data-a="prep:stroke0"]');
    await click('[data-a="prep:stroke+"]');
    assert.match(await page.textContent('#strokeView small'),/^1 \/ /);
    await click('dialog [data-a=close]');
    await page.goto(base+'#jlpt/N2/a');
    await click('.clipButton');
    await page.fill('#dictate',await page.textContent('#transcript b'));
    await click('[data-a="prep:verify"]');
    assert.match(await page.textContent('#dictResult'),/一致/);
    await click('dialog .rec');
    await page.waitForFunction(()=>recorder?.state==='recording');
    await page.evaluate(()=>{ window.testTrack = recorder.stream.getAudioTracks()[0] });
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>window.testTrack.readyState==='ended');
    await click('[data-a="prep:book-2"]');
    await click('.chapterTest summary');
    assert.equal(await page.locator('#earForm fieldset').count(),2);
    await page.evaluate(()=>document.querySelectorAll('#earForm input[value="0"]').forEach(el=>el.click()));
    await click('[data-a="prep:checkEar"]');
    assert.equal(await page.locator('#earForm .yes').count(),2);
    await page.goto(base+'#jlpt/N1/r');
    await click('.textList button');
    await page.evaluate(()=>document.querySelectorAll('#readForm input[value="0"]').forEach(el=>el.click()));
    await page.fill('#readerLookup','日本');
    await click('#readerMatches button');
    await click('[data-a="prep:knowCard"]');
    assert.equal(await page.locator('#readForm input:checked').count(),5);
    await click('[data-a="prep:gradeRead"]');
    assert((await read(page)).study.done.some(k=>k.startsWith('r1-')));
    assert.equal(await page.locator('#readForm .no').count(),0);
    assert((await read(page)).days[await page.evaluate(()=>day())].includes('study-1-r'));
  });
  await t.test('timed exam persists, expires, hides listening text and scores answers', async () => {
    await page.goto(base+'#jlpt/N5/m');
    const action=s=>click('[data-a="prep:'+s+'"]');
    await action('begin');
    await action('answer-2');
    await action('flag');
    const prev=(await read(page)).study.active;
    await page.reload();
    await page.waitForSelector('.answerSheet .here.flagged.filled');
    assert.equal((await read(page)).study.active.deadline,prev.deadline);
    await page.evaluate(()=>{db.study.active.deadline=Date.now()-1});
    await action('nextPart');
    page.once('dialog',d=>d.accept());
    await action('submit');
    await action('nextPart');
    const q=await page.evaluate(()=>makePaper(5).qs[db.study.active.index]);
    assert(!(await page.textContent('#app')).includes(q.text));
    await action('hear');
    assert.equal((await read(page)).study.active.heard.length,1);
    await action('answer-'+q.ans);
    page.once('dialog',d=>d.accept());
    await action('submit');
    await page.waitForSelector('.graded.ok');
    assert.equal(await page.locator('.graded').count(),67);
    assert.equal((await read(page)).study.active,null);
    await page.reload();
    await action('report');
    await action('wrong');
    assert.equal(await page.locator('.graded.ok:visible').count(),0);
  });
  await t.test('illustrated conversations support audio, character practice and scene changes',async()=>{
    const act=a=>click('[data-a="scene:'+a+'"]');
    await page.goto(base+'#lesson/1/talk');
    await page.waitForSelector('#scene .bubble');
    assert.equal(await page.locator('#scene .actor').count(),2);
    await act('say-0');await page.waitForFunction(()=>audio?.currentTime>0);
    assert.match(await page.evaluate(()=>audio.src),/dialogue\/hana-/);
    assert.equal(await page.locator('.actor.talking').getAttribute('data-actor'),'hana');
    await act('say-1');await page.waitForFunction(()=>audio?.currentTime>0);
    assert.match(await page.evaluate(()=>audio.src),/dialogue\/ren-/);
    await act('translation');assert.equal(await page.locator('.bubbleCN').count(),2);
    await act('mode-2');
    for(let j=0;j<2;j++){
      const line=await page.evaluate(k=>lessons[0].talk[k][0],2*j+1);
      const wrong=await page.evaluate(ja=>Array.from(document.querySelectorAll('.rolePick button.option')).findIndex(b=>b.querySelector('span').textContent!==ja),line);
      await act('pick-'+wrong);assert(await page.textContent('#sceneFeedback'));
      await page.locator('.rolePick .option').filter({hasText:line}).click();
      await page.locator('.sceneDone').waitFor();
      if(!j)await act('next');
    }
    assert((await read(page)).steps['1'].includes('talk'));
    await page.goto(base+'#lesson/104/talk');
    await page.waitForSelector('.actor[data-actor="kei"]');
    await act('say-1');await page.waitForFunction(()=>audio?.currentTime>0);
    assert.match(await page.evaluate(()=>audio.src),/dialogue\/yui-/);
    assert.equal(await page.locator('.actor.talking').getAttribute('data-actor'),'yui');
    await act('mode-1');
    assert.equal(await page.locator('.rolePick .option').count(),3);
    assert.equal(await page.locator('.bubble[lang="ja"],button.bubble').count(),0);
  });
  await t.test('role playback, fallback and speaking examples agree on the voice',async()=>{
    await page.goto(base+'#lesson/96/speak');
    await click('.sample button[data-voice="kei"]');
    await page.waitForFunction(()=>audio?.currentTime>0);
    assert.match(await page.evaluate(()=>audio.src),/dialogue\/kei-/);
    await page.route('**/dialogue/yui-*.mp3',r=>r.abort());
    await page.goto(base+'#lesson/96/talk');
    await click('[data-a="scene:say-1"]');
    await page.waitForFunction(()=>audio?.currentTime>0);
    assert.match(await page.evaluate(()=>audio.src),/assets\/audio\//);
    await click('[data-a="scene:say-1"]');
    assert.equal(await page.locator('.actor.talking').count(),0);
    await page.unroute('**/dialogue/yui-*.mp3');
  });
  await t.test('official sheets have independent progress, answer keys, page links and timed sections',async()=>{
    const act=a=>click('[data-a="paper:'+a+'"]');
    await page.goto(base+'#jlpt/N5/p/2018');await act('startFree');
    await page.waitForFunction(()=>document.querySelector('#facsimile img')?.naturalWidth>1000);
    await act('pick-1');await act('flag');await page.reload();
    await page.waitForSelector('#realCard .filled.here.flagged');
    await act('part-3');assert.equal(await page.locator('#officialAudio details').count(),0);
    page.once('dialog',d=>d.accept());await act('finish');
    await page.waitForSelector('.scoreBand');
    await act('part-3');await click('#officialAudio details summary');
    assert((await read(page)).official['2018-N5'].done);
    await page.goto(base+'#jlpt/N1/p/2012');await act('startTimed');
    await act('part-2');
    assert.match(await page.locator('#facsimile a').getAttribute('href'),/^https:\/\/www\.jlpt\.jp\/samples\/sample2012\/pdf\/N1R\.pdf/);
    await page.evaluate(()=>{db.official['2012-N1'].until=1});
    await act('resume');await page.waitForSelector('#chooseTrack');
    await page.evaluate(()=>{db.official['2012-N1'].until=1});
    await page.waitForSelector('.scoreBand');
    assert((await read(page)).official['2012-N1'].done);
  });
  await t.test('missing optional resources leave main lessons intact', async () => {
    await page.route('**/prepBank.js*', r=>r.abort());
    await page.goto(base+'#jlpt');
    await page.getByText('备考资料未完整加载').waitFor();
    await page.goto(base+'#lesson/1/write');
    await page.fill('#note','ノート');
    assert.equal((await read(page)).notes[1],'ノート');
  });
  await t.test('course and written scripts remain readable if the audio index fails', async () => {
    await page.route('**/audio.js*', (r) => r.abort());
    await page.reload();
    await page.goto(base + '#lesson/24/grammar');
    await page.locator('.sample').first().waitFor();
    await page.goto(base + '#lesson/24/listen');
    await click('[data-a=listen]');
    await click('.listen summary');
    assert(await page.locator('.listen p').isVisible());
  });
});
