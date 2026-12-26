'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {lessons, books} = require('../library.js');
const src='assets/prep/';
const data=vm.runInNewContext(['prepBank','prepSounds','prepStrokes','prepNative','reading','listening','papers']
  .map(f=>fs.readFileSync(src+f+'.js','utf8')).join('\n')+
  '\n;({prepBank,prepSounds,prepStrokes,prepNative,prepRead,prepZh,makePaper})',{lessons});
const {prepBank:b,prepSounds,prepStrokes,prepNative,prepRead,prepZh,makePaper}=data;
const audio = new Set();
function check(f){
  if(!audio.has(f))assert(fs.statSync(src+f).size>512, f);
  audio.add(f);
}
console.log(books.map(b=>b.level),b.w.length,b.k.length,b.g.length,prepRead.length,prepRead.reduce((n,r)=>n+r[5].length,0));
assert.equal(b.w.length,11479);
assert.equal(b.k.length,2383);
assert.equal(b.g.length,526);
assert.equal(b.g.length,prepZh.length);
assert.equal(prepNative.clips.length,125);
assert.equal(prepNative.books.length,4);
assert.equal(prepRead.length,15);
const hira=t=>t.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
for(const [lv,w,reading,zh] of b.w){
  assert(lv>=1&&lv<=5&&w&&reading&&zh,w);
  const r=prepSounds[hira(reading)];
  assert(r&&r[1]>=0&&r[2]>r[1],w+' '+reading);
  check('words/'+r[0]+'.mp3');
}
for(const [,ch] of b.k)assert(prepStrokes[ch]?.length,ch);
for(const [i,r] of prepNative.clips.entries()){
  assert(r[2]&&r[3]&&r[4],String(i));
  check('native/'+i+(i>=100?'.flac':'.mp3'));
}
for(const [i,[name,link,,lines]] of prepNative.books.entries()){
  console.log(name,link,lines.length,lines.at(-1)[1]);
  assert(link.startsWith('https://')&&lines.length>10);
  check('native/book'+i+'.mp3');
}
assert(prepZh.every(v=>v?.trim()));
const seenReading=new Set(prepRead.map(r=>r[4].join('')));
let total=0,human=0;
for(const lv of [5,4,3,2,1]){
  assert.equal(prepNative.clips.filter(r=>r[0]===lv).length,25);
  assert.equal(prepRead.filter(r=>r[0]===lv).length,3);
  const {parts,qs}=makePaper(lv);
  assert.equal(qs.length,[0,100,105,102,85,67][lv]);
  assert.equal(qs.filter(q=>q.group===3).length,[0,30,30,28,28,24][lv]);
  total+=qs.length;
  console.log('N'+lv,qs.length,parts.map(p=>p.min),b.w.filter(r=>r[0]===lv).length,b.k.filter(r=>r[0]===lv).length,b.g.filter(r=>r[0]===lv).length);
  assert.equal(parts.reduce((n,p)=>n+p.min,0),[0,165,155,140,115,90][lv]);
  assert.equal(parts.at(-1).end,qs.length);
  assert.equal(JSON.stringify(qs),JSON.stringify(makePaper(lv).qs));
  for(const [i,q] of qs.entries()){
    const desc=lv+' #'+i+' '+JSON.stringify(q);
    assert(q.ask&&q.note&&q.opts[q.ans]&&q.opts.every(o=>typeof o==='string'&&o.trim()),desc);
    assert.equal(new Set(q.opts).size,q.opts.length,desc);
    assert.equal(q.opts.length,q.immediate?3:4,desc);
    if(q.group===2)assert(!seenReading.has(q.text.replaceAll('\n','')),desc);
    if(q.group===3){
      if(q.native>=0){assert.equal(prepNative.clips[q.native][2],q.text);human++}
      else check('mock/'+lv+'-'+q.j+'.mp3');
      if(q.immediate)for(const j of q.order)check('mock/'+lv+'-'+q.j+'-'+j+'.mp3');
    }
  }
}
// Loading a complete progress file should round-trip, while forged card keys must fail validation.
const {createProgress}=require('../progress.js');
const adapter=createProgress({lessons,phases:['words','grammar','talk','listen','speak','read','write','quiz'],storage:()=>({getItem:()=>null})});
const progress=adapter.load();
const cards={};
for (const t of ['w','k','g'])b[t].forEach((_,i)=>{cards[t+i]=[1,'2026-12-20']});
progress.study={level:1,cards,done:['a1-124','r1-14'],scores:{},active:null};
progress.days['2026-12-20']=['study-1-w','study-2-a','study-3-m'];
assert.equal(Object.keys(adapter.decode(JSON.stringify(progress)).study.cards).length,14388);
progress.study.cards.k2383=[2,'2026-12-20'];
assert.throws(()=>adapter.decode(JSON.stringify(progress)));
assert.equal(total,459);
assert.equal(human,24);
console.log(total,'mock items,',human,'human prompts,',audio.size,'media files.');
