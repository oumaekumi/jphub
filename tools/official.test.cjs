'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const {createProgress}=require('../progress.js'),{lessons}=require('../library.js');
const adapter=createProgress({lessons,phases:['words','grammar','talk','listen','speak','read','write','quiz'],storage:()=>({getItem:()=>null})});
const [books,meta]=vm.runInNewContext(fs.readFileSync('assets/official/index.js','utf8')+'\n'+fs.readFileSync('history.js','utf8')+'\n;[officialBooks,HistoryPractice.meta]',{
 document:{addEventListener(){}},window:{addEventListener(){}}
});
const expected=[105,106,99,97,89,107,107,102,98,91],files=new Set(['index.js']);
const db=adapter.load();db.official={};
let total=0,direct=0;
for(const [i,id] of Object.keys(books).sort().entries()){
 const {items,parts}=meta(id),b=books[id];
 assert.equal(items.length,expected[i]);
 total+=items.length;
 assert.equal(parts.at(-1).end,items.length);
 const labels=new Set();
 for(const [j,q] of items.entries()){
   const name=id+' / '+q.k+' / '+q.section+' / '+q.title;
   assert(q.ans>=1&&q.ans<=q.count,name+' answer outside options '+q.ans);
   assert(!labels.has(name),name);labels.add(name);
   if(q.external)assert(!b.pages[q.k].includes(q.start),name);
   else{direct++;assert(b.pages[q.k].includes(q.start),name+' page '+q.start)}
 }
 for(const [k,pages] of b.pages.entries())for(const number of pages){
   const file=id+['V','G','R','L','script'][k]+'-'+number+'.webp';
   const buffer=fs.readFileSync('assets/official/'+file);
   assert.equal(buffer.toString('ascii',8,12),'WEBP',file);
   assert.equal(buffer.readUInt32LE(4)+8,buffer.length);
   files.add(file);
 }
 db.official[id]={index:0,part:0,flags:[0,1],answers:Array.from(items,x=>x.ans),timed:false,until:0,done:true};
}
assert.equal(total,1001);
assert.deepEqual(new Set(fs.readdirSync('assets/official')),files);
assert.deepEqual(adapter.decode(JSON.stringify(db)),db);
db.official['2012-N5'].answers.pop();assert.throws(()=>adapter.decode(JSON.stringify(db)));
console.log(total,'real question slots,',direct,'with in-page booklets,',total-direct,'using official external PDFs,',files.size-1,'pages including transcripts');
