'use strict';
// A response sheet for the 2012 and 2018 JLPT Official Practice Workbooks.
// Original printed numbers restart in the lower-level grammar and listening papers.
const HistoryPractice=(()=>{
 const codes=['V','G','R','L','script'], names=['文字・語彙','文法','読解','聴解','听力原文'];
 const labels=['词汇','语法','读解','听力'];
 const bounds=[null,[110,60],[105,50],[30,70,40],[30,60,35],[25,50,30]];
 const firstPage={
  '2012-N1':[[3,4,5,6],[1,3,5],[1,5,11,13,15,19],[3,7,12,13,14]],
  '2018-N1':[[3,4,5,6],[1,3,5],[1,5,11,13,15,19],[3,7,12,13,14]],
  '2012-N2':[[3,4,5,6,7,8],[1,3,6],[1,7,13,15,17],[3,7,12,13,14]],
  '2018-N2':[[3,4,5,6,7,8],[1,3,5],[1,9,15,17,19],[3,7,12,13,14]],
  '2012-N3':[[3,4,5,6,7],[3,5,8],[1,5,9,11],[3,7,11,12,15]],
  '2018-N3':[[3,4,5,6,7],[3,6,8],[1,5,9,11],[3,8,12,13,16]],
  '2012-N4':[[3,5,6,8,10],[3,6,8],[1,5,7],[3,8,13,17]],
  '2018-N4':[[3,5,6,8,10],[3,6,8],[1,5,7],[3,9,14,18]],
  '2012-N5':[[3,5,7,9],[3,6,8],[1,5,7],[3,8,12,16]],
  '2018-N5':[[3,5,7,9],[3,6,8],[1,5,7],[3,8,12,16]]
 };
 const source='出典　日本語能力試験公式ウェブサイト(https://www.jlpt.jp/)';
 const sourceHTML='<a href="https://www.jlpt.jp/samples/sampleindex.html" target="_blank" rel="noopener noreferrer">'+source+'</a>';
 const btnP=(name,label,cls='light small')=>btn('paper:'+name,label,cls);
 const route=(n,y='')=>'jlpt/N'+n+'/p'+(y?'/'+y:'');
 const ext=(url,title,cls='light small')=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer" class="'+cls+'">'+title+' ↗</a>';
 let level,year,id,data,items,parts,rec,page=0,interval,objectUrl='',zoomed=false;
 function meta(id){
  const n=Number(id.at(-1)),{groups}=officialBooks[id],rows=[];
  let num=1,section=1;
  groups.forEach((group,k)=>{
   if((k===1&&n>=3)||k===3){num=1;section=1}
   group.forEach((key,g)=>{
    const pair=k===3&&g===4&&n<=2;
    const three=k===3&&(n<=2?g===3:n===3?g>=3:g>=2);
    [...key].forEach((ans,j)=>{
     const title=k!==3?String(num++):pair&&j>=2?'3 ('+(j-1)+')':String(j+1);
     const external=(n<=2&&k===2&&g<group.length-1)||(n===1&&k===1&&g===2);
     rows.push({k,g,section,j,title,ans:Number(ans),count:three?3:4,external,start:firstPage[id][k][g]});
    });
    section++;
   });
  });
  const splits=n<=2?[[0,1,2],[3]]:[[0],[1,2],[3]];
  return {items:rows,parts:splits.map((ks,i)=>({ks,min:bounds[n][i],name:ks.map(k=>labels[k]).join('与'),start:rows.findIndex(q=>ks.includes(q.k)),end:rows.findLastIndex(q=>ks.includes(q.k))+1}))};
 }
 function list(n){
  return `<div class="studyHead"><h2>N${n} 官方真题</h2><p>两辑均选自 2010 年改版后实际考过的题目。年份为出版年，每辑约一回考试的题量。请先备好听力音源，官网维护期间部分链接可能暂时失效。</p></div>
  <div class="deckGrid">${[2018,2012].map(y=>{
   const code=y+'-N'+n,{items:qs,parts:ps}=meta(code),r=db.official?.[code];
   const score=r&&r.answers.filter((a,i)=>a===qs[i].ans).length;
   return `<article class="box sheet realCard"><small>JLPT　/　${y} 年出版</small><h2>官方问题集 · 第${y===2018?'二':'一'}辑</h2>
    <p>${qs.length} 题　·　${ps.map(p=>p.min).join(' + ')} 分钟</p>
    <div class="realCounts">${labels.map((l,i)=>'<span>'+l+' <b>'+qs.filter(q=>q.k===i).length+'</b></span>').join('')}</div>
    <p>${r?(r.done?'上次答对 '+score+' / '+qs.length+' 题':(r.timed?'限时卷':'自由练习')+' · 已答 '+r.answers.filter(Boolean).length+' 题'):'未开始 · 答案自动保存在本机'}</p>
    <div class="actions">${link(route(n,y),r?(r.done?'查看复盘':'继续作答'):'打开试卷 '+ic('arr',16),'primary')}</div></article>`;
  }).join('')}</div>
  <div class="box sheet realHelp"><b>原卷使用说明</b>
  <p>保留原册的题号、假名和图表。N1 部分语法及 N1、N2 部分读解请从题旁打开官方 PDF。听力附官网链接，可选择本地音频播放，交卷后可查听力文字稿。本站未上传官方音轨。</p>
  <p>按原册分段时长练习，和现行考试可能不同。交卷显示原始答对题数，不换算官方分数。每卷保留最近一次答卷。原版材料仅按免费教学条件使用。</p>
  <p class="refLine">${sourceHTML} · ${link('credits','使用说明')}</p></div>`;
 }
 function pdf(k,p=1){
  return 'https://www.jlpt.jp/samples/sample'+year+'/pdf/N'+level+codes[k]+'.pdf#page='+p;
 }
 function intro(){
  return `<div class="studyHead">${link(route(level),'← 返回官方真题','muted')}<h2>N${level} · ${year} 年出版　官方问题集</h2><p>共 ${items.length} 题。可先打开各科原件检查网络与听力音源。</p></div>
  <div class="box sheet"><div class="paperParts">${parts.map(p=>'<div><b>'+p.name+'</b><p>'+(p.end-p.start)+' 题　'+p.min+' 分钟</p></div>').join('')}</div>
  <div class="actions realLinks">${names.slice(0,4).map((name,i)=>ext(pdf(i),'官方 '+name)).join('')}${ext(pdfByName('sheet'),'官方答题纸')}</div>
  <p>自由练习可切换科目和修改答案。限时模式按原册分段，离开页面继续计时，每段提交后锁定。两种模式都可刷新续答，交卷后才能查看正答。</p>
  <p>官网维护可能影响听力及部分高级题，请在计时前备好录音或原卷。若缺少音源，可先用自由练习完成笔试。</p>
  <div class="actions">${btnP('startTimed','分段限时','light')}${btnP('startFree','自由练习 '+ic('arr',16),'primary')}</div><p class="refLine">${sourceHTML}</p></div>`;
 }
 function pdfByName(name){return 'https://www.jlpt.jp/samples/sample'+year+'/pdf/N'+level+name+'.pdf'}
 function view(n){
  if(typeof officialBooks==='undefined')return '<p>官方题库未完整加载，请刷新或检查离线包。</p>';
  const y=location.hash.split('/')[3];
  if(!['2012','2018'].includes(y))return list(n);
  level=n;year=Number(y);id=year+'-N'+level;data=officialBooks[id];({items,parts}=meta(id));rec=db.official?.[id];zoomed=false;
  if(!rec)return intro();
  if(rec.timed&&!rec.done&&!rec.until){
   const p=parts[rec.part];
   return `<section class="box sheet"><h2>第 ${rec.part} 部分已交卷</h2><p>下一部分为${p.name}，共 ${p.end-p.start} 题，${p.min} 分钟。可先休息。${p.ks[0]===3?'请确认听力音源已准备好。':''}</p>
    <div class="actions">${link(route(n),'返回题库','light')}${btnP('resume','开始下一部分','primary')}</div></section>`;
  }
  const q=items[rec.index];page=q.start;
  return `<div id="originalTest">
  <div class="line originalHead">${link(route(level),'← 官方真题','muted')}<b>N${level} · ${year} 年版</b>${rec.done?'<b>已交卷</b>':rec.timed?'<strong id="paperClock">--:--</strong>':'<span>自由练习</span>'}</div>
  ${rec.done?scoreBoard():''}
  <div id="paperTabs"></div>
  <div class="originalGrid"><div class="paperLeft"><div id="officialAudio"></div><div id="facsimile"></div>
  <p class="refLine">${sourceHTML}</p></div><div class="box paperSide" id="realCard"></div></div></div>`;
 }
 function scoreBoard(){
  const count=(k=-1)=>items.filter((q,i)=>(k===-1||q.k===k)&&q.ans===rec.answers[i]).length;
  return `<div class="box scoreBand"><b>答对 ${count()} / ${items.length}</b><div>${labels.map((l,k)=>l+' '+count(k)+' / '+items.filter(q=>q.k===k).length).join('　')}</div><p>未答计入总数，成绩仅供复盘。 ${ext(pdfByName('answer'),'官方正答表','muted')}　${ext(pdf(4),'官方听力原文','muted')}</p></div>`;
 }
 const allowed=k=>rec.done||!rec.timed||parts[rec.part].ks.includes(k);
 function tabs(){
  const q=items[rec.index];
  $('#paperTabs').innerHTML=names.slice(0,4).map((v,k)=>allowed(k)?btnP('part-'+k,labels[k],q.k===k?'hot':''):'').join('')+'<span>問題 '+q.section+'　·　'+q.title+'</span>';
 }
 function readPage(k,p){
  return `<img src="assets/official/${id}${codes[k]}-${p}.webp" width="1120" alt="${year} 年版 N${level} ${names[k]} 官方试卷 PDF 第 ${p} 页">`;
 }
 function sheet(){
  const q=items[rec.index],pages=data.pages[q.k],at=pages.indexOf(page);
  const title='官方 '+names[q.k]+' PDF';
  if(q.external||at<0){
   $('#facsimile').innerHTML=`<div class="box sheet"><h3>本大题请打开官网原卷</h3><p>此部分含第三方作品。请在新标签页查看「問題 ${q.section}」，从 PDF 第 ${q.start} 页附近查找，回到本站填答。若官网维护，可先练习其他大题。</p>${ext(pdf(q.k,q.start),title,'primary')}</div>`;return;
  }
  $('#facsimile').innerHTML=`<div class="paperBar">${at>0?btnP('prev','上一页'):'<span></span>'}<small>PDF 第 ${page} 页</small>${at<pages.length-1?btnP('next','下一页'):'<span></span>'}${btnP('zoom',zoomed?'适应宽度':'放大')}${ext(pdf(q.k,page),title,'muted')}<small>大题可能跨页，请翻页查找题号。</small></div>
   <div class="paperViewport${zoomed?' zoomed':''}" tabindex="0" aria-label="原版卷面，可滚动查看">${readPage(q.k,page)}</div>`;
  $('#facsimile img').onerror=()=>toast('原页加载失败，请打开官方 PDF');
 }
 function dropAudio(){
  const el=$('#userTrack');if(el){el.pause();el.removeAttribute('src');el.load()}
  if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=''}
 }
 function audioTools(){
  const q=items[rec.index],host=$('#officialAudio');
  if(q.k!==3){dropAudio();host.replaceChildren();return}
  if(!$('#userTrack')){
   host.innerHTML=`<div class="box audioTools"><div id="officialTrack"></div><p>官网维护时可选取自备音频，仅在本机播放。切换大题时请核对音轨。</p>
   <input type="file" id="chooseTrack" aria-label="选择本地听力音频" accept="audio/*"><audio controls hidden id="userTrack"></audio>
   ${rec.done?'<details><summary>展开官方听力原文</summary>'+data.pages[4].map(p=>readPage(4,p).replace('<img ','<img loading="lazy" ')).join('')+'</details>':''}</div>`;
   $('#chooseTrack').onchange=e=>{
    const f=e.target.files?.[0];if(!f)return;dropAudio();
    if(!f.type.startsWith('audio/')){toast('请选择音频文件');return}
    const el=$('#userTrack');objectUrl=URL.createObjectURL(f);el.src=objectUrl;el.hidden=false;
    el.onerror=()=>toast('本机浏览器无法播放此音频');
   };
  }
  $('#officialTrack').innerHTML=ext('https://www.jlpt.jp/samples/sample'+year+'/mp3/N'+level+'Q'+q.section+'.mp3','官网音频 · 問題 '+q.section);
 }
 function card(){
  const i=rec.index,q=items[i],val=rec.answers[i],answered=rec.answers.filter(Boolean).length;
  const rows=data.groups[q.k].map((a,g)=>{
    const group=items.filter(r=>r.k===q.k&&r.g===g);
    const buttons=group.map(r=>{
      const j=items.indexOf(r),v=rec.answers[j],flag=rec.flags.includes(j);
      const css=[i===j?'here':'',flag?'flagged':'',rec.done?(v===r.ans?'filled':'miss'):v?'filled':''].join(' ');
      return btnP('jump-'+j,r.title,css);
    }).join('');
    return '<div><small>問題 '+group[0].section+'</small><div class="answerSheet">'+buttons+'</div></div>';
  }).join('');
  const navigate=(j,title)=>items[j]&&allowed(items[j].k)?btnP('jump-'+j,title):'<span></span>';
  const options=Array.from({length:q.count},(_,j)=>{
    const a=j+1;
    if(rec.done)return '<b class="'+(q.ans===a?'good':val===a?'bad':'')+'">'+a+'</b>';
    return btnP('pick-'+a,String(a),val===a?'hot':'');
  }).join('');
  $('#realCard').innerHTML=`
   <div class="line"><b>問題 ${q.section}　·　${q.title}</b><small>已答 ${answered}/${items.length}</small></div>
   <div class="realPicks">${options}</div>
   <div class="line">${rec.done?'<b class="'+(val===q.ans?'yes':'no')+'">你的答案 '+(val||'未答')+'　正答 '+q.ans+'</b>'+btnP('wrong','下一错题','muted'):btnP('flag',rec.flags.includes(i)?'取消标记':'标记回看','muted')+btnP('empty','清除选择','muted')}</div>
   <div class="line moveReal">${navigate(i-1,'上一题')}${navigate(i+1,'下一题 →')}</div>
   <details class="realMatrix" ${window.innerWidth>720||$('#realCard details')?.open?'open':''}><summary>答题卡 · ${labels[q.k]}</summary>${rows}</details>
   <div class="actions">${rec.done?btnP('reset','重做本卷'):btnP('reset','放弃本卷','muted')+btnP('finish',rec.timed&&rec.part<parts.length-1?'提交本部分':'交卷','primary small')}</div>`;
 }
 function select(i){
  const q=items[i];if(!q||!allowed(q.k))return;
  const old=items[rec.index];rec.index=i;save();tabs();card();
  if(old.k!==q.k||old.g!==q.g){
   page=q.start;sheet();audioTools();
   if(window.innerWidth<=720)$('#paperTabs').scrollIntoView({block:'start'});
  }
 }
 function finish(expired=false){
  if(rec.done)return;
  const p=parts[rec.part];
  const left=(rec.timed?rec.answers.slice(p.start,p.end):rec.answers).filter(v=>!v).length;
  if(!expired&&!confirm('还有 '+left+' 题未作答。提交后无法修改，确定提交吗？'))return;
  if(rec.timed&&rec.part<parts.length-1){
   rec.part++;rec.index=parts[rec.part].start;rec.until=0;
  }else{
   rec.done=true;rec.until=0;rec.index=items.findIndex((q,i)=>q.ans!==rec.answers[i]);
   if(rec.index<0)rec.index=0;
   activity('study-'+level+'-m',false);
  }
  save();render();if(expired)toast('本部分已到时并自动提交');
 }
 function tick(){
  const el=$('#paperClock');
  if(!el||!rec?.until)return;
  const s=Math.ceil((rec.until-Date.now())/1000);
  el.textContent=num(Math.floor(Math.max(0,s)/60))+':'+num(Math.max(0,s)%60);
  if(s<=0)finish(true);
 }
 function mount(){
  if(!$('#originalTest'))return;
  tabs();sheet();audioTools();card();
  if($('#paperClock')){interval=setInterval(tick,500);tick()}
 }
 function cleanup(){clearInterval(interval);dropAudio()}
 function run(command){
  const [action,arg]=command.split('-'),i=Number(arg);
  if(rec?.until&&Date.now()>=rec.until)return finish(true);
  if(action==='startFree'||action==='startTimed'){
   const timed=action==='startTimed';db.official??={};
   db.official[id]={index:0,answers:items.map(()=>0),flags:[],part:0,timed,until:timed?Date.now()+parts[0].min*60000:0,done:false};
   save();render();return;
  }
  if(action==='reset'){
   if(confirm('清除此卷答题记录并回到开始页？其他试卷不受影响。')){delete db.official[id];save();render()}
   return;
  }
  if(action==='resume'){rec.until=Date.now()+parts[rec.part].min*60000;save();render();return}
  if(action==='finish')return finish();
  if(action==='part')return select(items.findIndex(q=>q.k===i));
  if(action==='jump')return select(i);
  if(action==='wrong'){
    for(let k=1;k<=items.length;k++){
     const j=(rec.index+k)%items.length;
     if(rec.answers[j]!==items[j].ans)return select(j);
    }
    return toast('本卷全部答对');
  }
  if(action==='prev'||action==='next'||action==='zoom'){
   if(action==='zoom')zoomed=!zoomed;
   else {const pages=data.pages[items[rec.index].k];page=pages[pages.indexOf(page)+(action==='prev'?-1:1)]}
   sheet();return;
  }
  if(rec.done)return;
  if(action==='pick'||action==='empty')rec.answers[rec.index]=i||0;
  if(action==='flag')rec.flags=rec.flags.includes(rec.index)?rec.flags.filter(k=>k!==rec.index):rec.flags.concat(rec.index);
  save();card();
 }
 document.addEventListener('click',e=>{const b=e.target.closest('[data-a^="paper:"]');if(b)run(b.dataset.a.slice(6))});
 window.addEventListener('pagehide',cleanup);
 window.addEventListener('pageshow',e=>{if(e.persisted&&$('#originalTest'))render()});
 return {view,mount,cleanup,meta};
})();
