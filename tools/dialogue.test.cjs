'use strict';
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const {lessons}=require('../library.js');
const [cast,index]=vm.runInNewContext(fs.readFileSync('scenes.js','utf8')+'\n'+fs.readFileSync('audio.js','utf8')+'\n;[DialogueCast,audioMap]',{
 document:{addEventListener(){}}, location:{hash:''}
});
const expected=new Set(),totals={};
for(const l of lessons){
 const [a,b]=l.book>=3||[7,14,16,25,34,41,47,48].includes(l.id)?['kei','yui']:['hana','ren'];
 assert.equal(l.talk.length,4);
 l.talk.forEach(([text],i)=>{
  const name=cast.voice(l.id,i); assert.equal(name,i%2?b:a);
  const key=index[text][0]; assert.match(key,/^[0-9a-f]{12}$/);
  const file=name+'-'+key+'.mp3';
  expected.add(file);
  const bytes=fs.readFileSync('assets/dialogue/'+file);
  assert(bytes.length>2100&&bytes.length<200000 && (bytes[0]===255 || bytes.toString('ascii',0,3)==='ID3'),file);
  totals[name]=(totals[name]||0)+1;
 });
}
assert.deepEqual(new Set(fs.readdirSync('assets/dialogue')),expected);
assert.deepEqual(totals,{hana:80,ren:80,kei:128,yui:128});
for (const pair of ['campus','office']) for(const width of [326,510]){
 const bytes=fs.readFileSync('assets/actors/'+pair+'-'+width+'.webp');
 assert.equal(bytes.toString('ascii',8,12),'WEBP');
 assert(bytes.length<(width===326?56000:106000));
}
console.log('Four dialogue voices verified', totals);
