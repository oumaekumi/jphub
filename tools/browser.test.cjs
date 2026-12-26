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
      !/^(index\.html|(app|audio|course|library|progress)\.js|style\.css|assets\/(coast\.webp|skills\.webp|mark\.svg|audio\/[0-9a-f]{12}\.mp3))$/.test(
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
        mp3: 'audio/mpeg',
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
