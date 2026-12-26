'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const path = require('node:path');

process.chdir(path.join(__dirname, '..'));
function run(...args) {
  execFileSync(process.execPath, args, { stdio: 'inherit' });
}

const html = fs.readFileSync('index.html', 'utf8');
const sources = [...html.matchAll(/<script\s+defer\s+src="([^"?]+)/g)].map((m) => m[1]);
assert.deepEqual(sources, ['scenes.js', 'course.js', 'library.js', 'audio.js', 'progress.js', 'study.js', 'assets/official/index.js', 'history.js', 'app.js']);
assert.equal((html.match(/<script\b/gi) || []).length, sources.length);
const policy = html.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i)?.[1];
assert(policy && html.indexOf(policy) < html.indexOf('<script'));
const directives = policy.split(';').map((s) => s.trim());
for (const d of [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "media-src 'self' blob:",
  "form-action 'none'",
  "base-uri 'none'",
  "object-src 'none'",
])
  assert(directives.includes(d), 'Missing policy directive ' + d);
assert(!policy.includes('unsafe-'));
for (const f of ['style.css', 'study.css','practice.css',...['campus','office'].flatMap(pair=>[326,510].map(size=>'assets/actors/'+pair+'-'+size+'.webp')), 'assets/mark.svg', 'assets/coast.webp', 'assets/skills.webp'])
  assert(fs.statSync(f).size > 0, 'Missing asset ' + f);
for (const file of sources) run('--check', file);

if (fs.existsSync('.git')) {
  const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0');
  for (const f of files)
    assert(
      !/(^|\/)(\.work\/|\.env($|\.)|JPHub-.*\.(json|txt)$)|\.(webm|m4a|zip|pem|pfx)$/i.test(f),
      'Private or temporary file in Git index: ' + f,
    );
  const tracked = new Set(files);
  for (const f of [
    'index.html',
    'style.css',
    'study.css',
    'practice.css',
    ...['campus','office'].flatMap(pair=>[326,510].map(size=>'assets/actors/'+pair+'-'+size+'.webp')),
    ...fs.readdirSync('assets/dialogue').map(name=>'assets/dialogue/'+name),
    ...fs.readdirSync('assets/official').map(name=>'assets/official/'+name),
    ...fs.readdirSync('assets/prep',{recursive:true,withFileTypes:true})
      .filter(f=>f.isFile()).map(f=>path.relative('.',path.join(f.parentPath,f.name)).split(path.sep).join('/')),
    ...sources,
    'assets/mark.svg',
    'assets/coast.webp',
    'assets/skills.webp',
    ...fs
      .readdirSync('assets/audio')
      .filter((f) => f.endsWith('.mp3'))
      .map((f) => 'assets/audio/' + f),
  ])
    assert(tracked.has(f), 'Untracked runtime asset ' + f);
}
run('tools/validate.cjs');
run('tools/dialogue.test.cjs');
run('tools/prep.test.cjs');
run('tools/official.test.cjs');
run('--test', 'tools/progress.test.cjs');
if (process.argv.includes('--browser')) run('--test', 'tools/browser.test.cjs');
console.log('JPHub checks passed.');
