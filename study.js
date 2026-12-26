'use strict';
// Route-specific data stays off the course startup path. Only fixed local resources can be loaded.
const Study = (() => {
 const modules = ['prepBank','prepStrokes','prepSounds','prepNative','reading','listening','papers'];
 const loaded = new Map();
 let ready=false, level=5, tab='', query='', filter='all', pageNo=0, key='';
 let player=null, timer=0, strokes=0, run=0, transient=null, currentCard=null;
 const names={start:'学习总览',w:'词汇',k:'汉字',g:'语法',a:'真人精听',r:'分级阅读',m:'模拟考试',p:'官方真题'};
 const kinds={w:'词条',k:'汉字',g:'语法点'};
 const state=()=>db.study??={level:5,cards:{},done:[],scores:{},active:null};
 const route=(mode,lv=level)=>'jlpt/N'+lv+'/'+mode;
 const url=(mode,t,cls='',lv=level)=>link(route(mode,lv),t,cls);
 const show = (a,t,c='light small',title='')=>btn('prep:'+a,t,c,title);
 const saved=()=>{state().level=level;save()};
 const practiced=(t,n=level)=>activity('study-'+n+'-'+t,false);
 const markDone=(s)=>{const done=state().done;if(!done.includes(s))done.push(s);practiced(s[0]);saved()};
 function loadData(){
  return Promise.all(modules.map(m=>{
   if(!loaded.has(m)) loaded.set(m,new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.onload=resolve;
    script.onerror=()=>{loaded.delete(m);script.remove();reject(new Error(m))};
    script.src='assets/prep/'+m+'.js?v=3';document.head.append(script);
   }));
   return loaded.get(m);
  }));
 }
 const loading='<section class="box sheet"><h1>JLPT 备考</h1><p role="status">正在打开本地题库…</p></section>';
 function view(a,b){
  if(!ready){
   const here=location.hash;
   loadData().then(()=>{
    ready=typeof prepBank!=='undefined' && typeof prepSounds!=='undefined' && typeof prepNative!=='undefined' && typeof prepStrokes!=='undefined' && typeof prepRead!=='undefined' && typeof makePaper==='function' && typeof mockListening!=='undefined';
    if(!ready||typeof prepZh==='undefined')throw Error('incomplete');
    if(location.hash===here)render();
   }).catch(()=>{if(location.hash===here)$('#app').innerHTML='<section class="box sheet"><h1>备考资料未完整加载</h1><p>请检查网络或解压全部文件后重试。原课程与存档不受影响。</p>'+btn('reload','重试','primary')+'</section>'});
   return loading;
  }
  const previous=level, last=tab;
  level=/^N[1-5]$/.test(a)?Number(a[1]):state().level;
  tab=Object.hasOwn(names,b) ? b : 'start';
  if(previous!==level||last!==tab){filter='all';query='';pageNo=0;transient=null}
  if(level!==state().level)saved();
  const running=state().active;
  const exam=tab==='m' && running && running.level===level;
  if(exam) return examination();
  const tabs=Object.entries(names).map(([id,n])=>url(id,n,id===tab?'hot':'')).join('');
  return `<section class="prep">
  <div class="line prepTop"><h1>JLPT 备考</h1><div class="levelSet" aria-label="选择学习级别">${[5,4,3,2,1].map(n=>url(tab,'N'+n,n===level?'hot':'',n)).join('')}</div></div>
  <div class="studyTabs">${tabs}</div>
  ${running?'<div class="returnExam">N'+running.level+' 模考仍在进行 '+url('m','回到试卷 '+ic('arr',16),'',running.level)+'</div>':''}
  <div id="workspace">${tab==='start'?overview():kinds[tab]?library():tab==='a'?nativeList():tab==='r'?reads():tab==='p'?(typeof HistoryPractice==='undefined'?'<p>请刷新后重新加载题库。</p>':HistoryPractice.view(level)):mockIntro()}</div>
  <p class="refLine">级别为学习参考。词库与语法取自 OpenJLPT，笔顺来自 KanjiVG，录音有独立许可。 ${link('credits','查看来源与授权 '+ic('right',14))}</p></section>`;
 }
 const collect=t=>prepBank[t].map((x,i)=>[i,x]).filter(([,x])=>x[0]===level);
 const termStatus=id=>state().cards[id];
 const due=id=>termStatus(id)?.[1]<=day();
 const finishedItem=(s)=>state().done.includes(s);
 const prefix=(t,n)=>t+level+'-'+n;
 const progressText=(t)=>{
  const list=collect(t);
  return [list.length,list.filter(([i])=>termStatus(t+i)).length,list.filter(([i])=>due(t+i)).length];
 };
 const display=(id)=>prepBank[id[0]][+id.slice(1)];
 const iconFor={w:'book',k:'pen',g:'mark',r:'book',a:'sound',m:'target'};
 function overview(){
  const bk=books.filter(b=>b.level==='N'+level);
  const next=lessons.find(l=>bk.some(b=>b.id===l.book)&&!completed(l.id));
  const count=t=>state().done.filter(id=>id.startsWith(t+level+'-')).length;
  const row=(id,num,sub,side='')=>url(id,`<div class="prepIcon">${ic(iconFor[id],23)}</div><div><b>${names[id]}</b><p>${sub}</p></div><span>${num}${side} ${ic('right',15)}</span>`,'box deckRow');
  return `<section class="prepLead"><div><small>JLPT　/　N${level}</small><h2>${bk.map(b=>b.goal).join(' · ')}</h2><p>先完成课件，再练词卡、听写与阅读。每天每级每个备考模块计入一次学习目标。</p></div>${next ? link('lesson/'+next.id+'/'+nextPart(next.id), '学课件 · '+next.title+ic('arr',16),'primary'):link('catalog/'+bk[0].id,'复习课件','primary')}</section>
   <div class="deckGrid">${['w','k','g'].map(t=>{const [total,seen,d]=progressText(t);return row(t,total,'学习过 '+seen+' · 今天待复习 '+d)}).join('')}
   ${row('a','25 段','完成 '+count('a')+' 段听写 · 另有 4 段名著朗读')}${row('r','3 篇','已精读 '+count('r')+' 篇 · 主旨与细节 · 逐题解析')}${row('m','1 套',state().scores[level]?'已有成绩 · 可复盘':'分段计时 · 交卷后统一查看解析')}</div>${officialLink()}`;
 }
 function officialLink(){
  return url('p',ic('book',24)+'<b>官方真题 · N'+level+'</b><span>2012、2018 两辑　·　原版卷面与答题卡</span>'+ic('right',17),'prepBanner oldPapers');
 }
 function library(){
  const [n,seen,d]=progressText(tab);
  const sub=tab==='w'?'含 '+collect('w').filter(([i])=>i<prepBank.core).length+' 条分级主表词汇，其余为按所含汉字估级的拓展词。':tab==='k'?'选择一个字，查看音训读、关联词和笔顺，或在练习板上临摹。':'选择句型查看接续、例句和用法备注。';
  return `<div class="line studyHead"><div><h2>N${level} ${names[tab]}库 · ${n}</h2><p>${sub}</p></div><div class="actions">${show('review','待复习 '+d,'light')}${show('learn','开始学习 '+ic('arr',16),'primary')}</div></div>
   <div class="findBar"><input type="search" autocomplete="off" id="prepSearch" aria-label="搜索本级内容" value="${esc(query)}" placeholder="搜索日文、假名、中文或英文"><select id="prepFilter" aria-label="筛选内容">${[['all','全部'],['new','未学'],['due','到期复习'],['seen','已学 '+seen],...(tab==='w'?[['core','分级主表'],['add','拓展词']]:[])].map(([v,t])=>'<option value="'+v+'" '+(v===filter?'selected':'')+'>'+t+'</option>').join('')}</select></div><div id="libraryResults">${results()}</div>`;
 }
 const hira=t=>t.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
 function filtered(){
  const q=hira(query).trim();
  return collect(tab).filter(([i,r])=>{
   const id=tab+i, v=termStatus(id);
   if((filter==='due'&&!due(id))||(filter==='new'&&v)||(filter==='seen'&&!v)||(filter==='core'&&i>=prepBank.core)||(filter==='add'&&i<prepBank.core))return false;
   if(!q)return true;
   return hira([...(tab==='w'?r.slice(1,5):r.slice(1)),tab==='g'?prepZh[i]:''].flat(3).join(' ')).includes(q);
  });
 }
 function results(){
  const a=filtered(),size=tab==='k'?36:24,pages=Math.ceil(a.length/size);
  pageNo=Math.max(0,Math.min(pageNo,pages-1));
  if(!a.length)return '<p class="box empty">本级没有匹配内容。可以更换级别、筛选条件或关键词。</p>';
  const buttons=a.slice(pageNo*size,(pageNo+1)*size).map(([i,r])=>{
   const id=tab+i;
   const tag=due(id)?'到期':termStatus(id)?'已学':tab==='w'&&i>=prepBank.core?'拓展':'';
   const front=tab==='k'?`<strong lang="ja">${r[1]}</strong><small>${r[2]} 画 ${tag}</small>`:
    `<div><b lang="ja">${esc(r[1])}</b>${tab==='w'?'<small lang="ja">'+esc(r[2])+'</small>':''}</div><span>${esc(tab==='g'?prepZh[i]:r[3])}</span>${tag?'<small>'+tag+'</small>':''}`;
   return show('card-'+id,front,'deckItem');
  }).join('');
  return `<div class="pager"><span>${a.length} 条　${pageNo+1} / ${pages}</span><div>${pageNo?show('prev','上一页'):''}${pageNo+1<pages?show('more','下一页'):''}</div></div><div class="deckItems deck${tab}">${buttons}</div>`+
    (pages>1?'<div class="actions center">'+(pageNo?show('prev','上一页'):'')+(pageNo+1<pages?show('more','下一页'):'')+'</div>':'');
 }
 function ruby(s){
  return esc(s).replace(/\{([^{}|]+)\|([^{}|]+)\}/g,'<ruby>$1<rt>$2</rt></ruby>');
 }
 function wordAudio(r){
  return prepSounds[hira(r[2])]?show('pronounce',ic('sound',19),'sound','听合成发音'):'';
 }
 function formation(s){
  const labels={'Verb-stem':'动词ます形去ます','Verb (dictionary form)':'动词原形','Verb (plain form)':'动词简体形','Verb (casual)':'动词简体形',
   'Verb (ない-form)':'动词ない形','Verb (て-form)':'动词て形','Verb (た-form)':'动词た形','Noun':'名词','Verb':'动词',
   'い-adjective':'い形容词','な-adjective':'な形容词','Adjective':'形容词','Adverb':'副词','Plain form':'简体形','Sentence':'句子'};
  for(const [term,zh] of Object.entries(labels))s=s.replaceAll(term,zh);
  return s;
 }
 function card(id,reveal=true){
  currentCard=id;
  const t=id[0],i=+id.slice(1),r=display(id);
  const front=`<div class="studyFace"><b lang="ja">${esc(r[1])}</b>${t==='w'?wordAudio(r):''}</div>`;
  let back='';
  if(t==='w') back=`<div class="cardGloss"><b lang="ja">${esc(r[2])}</b><h3>${esc(r[3])}</h3><p>${esc(r[4])}</p>
    ${r[5]?'<p lang="ja" class="exLine">'+ruby(r[5])+'</p><a class="muted" target="_blank" rel="noopener noreferrer" href="https://tatoeba.org/ja/sentences/show/'+Number(r[6])+'">Tatoeba #'+Number(r[6])+'</a>':''}</div><div class="actions">${[...new Set([...r[1]])].map(c=>{const k=prepBank.k.findIndex(x=>x[1]===c);return k===-1?'':show('card-k'+k,'查「'+esc(c)+'」')}).join('')}</div>`;
  if(t==='g')back=`<h3>${esc(prepZh[i])}</h3><p>${esc(r[2])}</p><p>接续　${esc(formation(r[3]))}</p>${r[4].map(([ja,en])=>'<div class="exLine" lang="ja">'+ruby(ja)+'<p lang="en">'+esc(en)+'</p></div>').join('')}<p>${esc(r[5]||'')}</p>`;
  if(t==='k'){
   strokes=prepStrokes[r[1]].length;
   const matches=prepBank.w.map((v,n)=>[v,n]).filter(([v])=>v[1].includes(r[1])&&v[1]!==r[1]).slice(0,6);
   back=`<div class="kanjiInfo"><div id="strokeView">${strokeSvg(r[1])}</div><div><p>部首　${esc(r[3]||'—')}　·　${r[2]} 画</p><p>音读　${esc(r[4].join('、')||'—')}</p><p>训读　${esc(r[5].join('、')||'—')}</p><p>${esc(r[6].join(' · '))}</p></div></div>
   <div class="actions">${show('stroke0','从头写')}${show('stroke-','上一画')}${show('stroke+','下一画')}${show('strokeAll','完整字形')}</div>
   <div class="kanjiWords">${matches.map(([w,n])=>show('card-w'+n,esc(w[1])+' · '+esc(w[2])+'　'+esc(w[3].slice(0,16)),'hitRow')).join('')}</div>${pad(r[1])}`;
  }
  const rating=`<div class="actions center rating">${show('againCard','再练一次','light')}${show('knowCard','记住了 '+ic('check',16),'primary')}</div><p class="hint">按 1、3、7、14、30 天间隔复习，选「再练一次」会在今天重现。</p>`;
  modal('N'+r[0]+' · '+kinds[t]+(transient?'　还剩 '+transient.length+' 张':''),front+(reveal?back+rating:'<div class="center actions">'+show('turn','显示答案','primary')+'</div>'));
  if(t==='k'&&reveal)initPad();
 }
 function strokeSvg(c){
  const paths=prepStrokes[c];
  return `<svg viewBox="0 0 109 109" width="126" role="img" aria-label="第 ${strokes} 画"><path d="M0 54.5H109M54.5 0V109" stroke="#dccfc1" stroke-dasharray="3 4"/><g fill="none" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${paths.map((d,i)=>'<path stroke="'+(i>=strokes?'#e1dcd5':i===strokes-1?'#d84a38':'#203039')+'" d="'+esc(d)+'"/>').join('')}</g></svg><small>${strokes} / ${paths.length}</small>`;
 }
 function rate(ok){
  const c=state().cards, v=c[currentCard]?.[0]||0;
  practiced(currentCard[0],display(currentCard)[0]);
  c[currentCard]=ok?[Math.min(5,v+1),day([1,3,7,14,30,30][v])]:[0,day()];
  saved();
  if(transient){
   transient.shift();$('#dialog').scrollTop=0;
   if(transient.length){card(transient[0],false);return}
   toast('本组已完成，可以继续学习或复习');
  }
  transient=null;
  $('#dialog').close();
  if(!$('#readerLookup'))render();
 }

 const nativePath=i=>'assets/prep/native/'+i+(i>=100?'.flac':'.mp3');
 function stop(){
  run++;
  clearTimeout(timer);
  if(player){player.onended=null;player.onerror=null;player.pause();player=null}
  $$('.voicing').forEach(x=>x.classList.remove('voicing'));
 }
 function playFile(src,start=0,end=0,rate=1,done,fail){
  const a=player=new Audio(src);
  const bad=()=>{
   if(a!==player)return;
   stop();
   toast('播放中断，请检查本地音频或网络后重试');
   if(fail)fail();
  };
  const finish=()=>{
   if(a!==player)return;
   clearTimeout(timer);a.pause();player=null;
   if(done)done();
  };
  a.onerror=bad;
  a.onended=finish;
  a.playbackRate=rate;
  a.onloadedmetadata=()=>{if(a===player&&start&&a.currentTime<start-.02)a.currentTime=start};
  if(start)a.currentTime=start;
  if(end){
   const check=()=>{
    if(a!==player)return;
    if(a.currentTime>=end)return finish();
    timer=setTimeout(check,15);
   };
   check();
  }
  a.play().catch(bad);
 }
 function nativeList(){
  return `<div class="studyHead"><h2>真人原声 · N${level}</h2><p>听写 25 段${level===1?'文学节选':'生活口语'}。先听原速，再核对文本。听写只比较文字，标点与空格不计，假名与汉字写法会影响结果。</p></div>
  <div class="clipSet">${prepNative.clips.map((r,i)=>r[0]===level?show('clip-'+i,'<b>'+num(i%25+1)+'</b> '+(finishedItem(prefix('a',i))?ic('check',14):ic('play',13,true)),'clipButton'+(finishedItem(prefix('a',i))?' seen':''),'听写第 '+(i%25+1)+' 段'):'').join('')}</div>
  <div class="studyHead"><h2>文学连听 · N2–N1</h2><p>LibriVox 真人原速朗读。每段有两道片段听解题，可点句重听。自动对齐的分句位置和转写可能有偏差。</p></div>
  <div class="deckGrid">${prepNative.books.map(([name,,goal,t],i)=>show('book-'+i,'<div class="prepIcon">'+ic('sound',22)+'</div><div><b lang="ja">'+esc(name)+'</b><p>'+esc(goal)+'</p></div><span>约 '+Math.round(t.at(-1)[1]/60)+' 分钟 '+ic('right',14)+'</span>','box deckRow')).join('')}</div>`;
 }
 function openClip(i){
  const [lv,id,ja,zh,speaker,lic,sid,author]=prepNative.clips[i];
  key=i;
  const attr=sid?`<a href="https://tatoeba.org/ja/sentences/show/${Number(sid)}" target="_blank" rel="noopener noreferrer">Tatoeba #${sid}</a> · 文 ${esc(author)} · 录音 ${esc(speaker)} #${id} · ${esc(lic)}`:'LibriVox · ekzemplaro · Kokoro Speech Dataset · '+esc(id);
  modal('N'+lv+' · 原声听写 '+num(i%25+1),`<p>真人朗读 · ${esc(speaker)} · 可多次重听</p>
   <audio id="dictation" controls preload="metadata" src="${nativePath(i)}"></audio>
   <div class="actions">${show('listen1','原速重听')}${show('listen2','0.8× 慢听')}</div>
   <textarea id="dictate" maxlength="400" aria-label="日语听写" placeholder="写下听到的日语…"></textarea>
   <div class="actions">${show('verify','核对听写','primary')}${show('text','显示原文')}</div>
   <div id="dictResult" role="status"></div>
   <div id="transcript" hidden><div class="exLine"><b lang="ja">${esc(ja)}</b><p>${esc(zh)}</p></div>
   <p>不看文本跟读一遍，注意省略音和句末语调。</p>
   <div class="actions">${btn('rec:9',ic('mic',18),'rec','录音跟读')}<small>录音对比 · 最多 30 秒，仅本页回放</small></div><div id="take9" class="take"></div>${show('clipDone','完成并继续 '+ic('arr',15),'primary')}</div>
   <p class="refLine">${attr}</p>`);
 }
 function normalize(s){return hira(s).replace(/[\s\p{P}\p{Z}]/gu,'')}
 function checkDictate(){
  const expected=normalize(prepNative.clips[key][2]),typed=normalize($('#dictate').value);
  if(!typed)return toast('请先输入听写内容，或直接显示原文');
  const dist=Array.from({length:expected.length+1},(_,i)=>i);
  for(let i=1;i<=typed.length;i++){
   let prev=dist[0];dist[0]=i;
   for(let j=1;j<=expected.length;j++){
    const old=dist[j];
    dist[j]=Math.min(prev+Number(expected[j-1]!==typed[i-1]),dist[j]+1,dist[j-1]+1);
    prev=old;
   }
  }
  $('#dictResult').textContent=dist.at(-1)?'与参考写法相差约 '+dist.at(-1)+' 处。请检查同音异字、助词和长音。':'听写与参考文字一致。';
  $('#transcript').hidden=false;
 }
 const closeListening=[
  [40.55,78,[
   ['鳥が仲間より立派な住まいを欲しがったのはなぜか。','仲間から尊敬され、それにふさわしい暮らしをすべきだと思ったから','仲間に王様として住まいを選ぶように頼まれたから','今の住まいでは食べ物を探しにくくなったから','40 秒起列举力量与智慧，随后是「尊敬されている」「王様然と」。这是鸟自己的判断。'],
   ['計画を実行しようとして、何に困ったのか。','どの山が一番高いか分からなかった。','目当ての岩屋がふさがっていた。','自分が住む山の名前が分からなかった。','1 分 08 秒后的「見当がつきませんでした」表示毫无线索。']
  ]],
  [19.26,66.6,[
   ['最初に来た若い男たちの服装はどうだったか。','一人だけ洋装で、他はふだんの和服だった。','みな新年のために和服を新調していた。','一人だけが和服で、他は洋装だった。','29 秒处的「一人がフロック」和「あとのものは皆和服」形成对照。'],
   ['男たちが順に「やあ」と言った時、語り手はどうしたか。','最後に自分も同じ言葉を口にした。','白いハンケチで顔をふいた。','一人だけ何も言わずにいた。','51 秒处的「自分も一番あとで」指叙述者。拿手帕的是穿礼服的客人。']
  ]],
  [31.21,62.9,[
   ['語り手が本名を書かない最大の理由は何か。','いつもの呼び方のほうがしっくりくるから','相手の名を忘れてしまったから','世間の反応を何よりも恐れているから','40 秒处「というよりも」弱化前项，重点在后面的「自然だから」。'],
   ['頭文字を使うことをどう感じているか。','相手との間に不自然な隔たりができるように思う。','先生に対して敬意を表せると思う。','読者が相手を思い出しやすくなると思う。','58 秒处的「よそよそしい」表示见外、疏远。']
  ]],
  [26.69,68.55,[
   ['学校の二階から飛び降りた直接のきっかけは何か。','同級生にそんなことはできないとからかわれたこと','父に勇気を見せろと言われたこと','新しくできた校舎の高さを調べたかったこと','41 秒后还原同学的话。「出来まい」「弱虫」都是激将。'],
   ['父の言葉に対する返事から、主人公のどんな性格がうかがえるか。','負けず嫌いで、むやみな行動にもひるまない。','人の忠告をすぐ受け入れて行動を改める。','自分の失敗を人のせいにしがちだ。','约 1 分 02 秒，他说下次会跳给父亲看而且不伤腰，显出不服输的一面。']
  ]]
 ];
 function chapterTest(i){
  const [start,end,qs]=closeListening[i];
  return `<details class="chapterTest"><summary>片段听解 · ${stamp(Math.floor(start))} – ${stamp(Math.floor(end))} · 两题</summary>
   <p>先听片段再答题。播放时暂时隐藏字幕，原声会在片段末自动暂停。</p>
   <div class="actions">${show('excerpt','播放原声片段','primary small')}${show('captions','显示字幕','light small')}</div>
   <form id="earForm">${qs.map(([q,...items],k)=>'<fieldset><legend lang="ja">'+(k+1)+'. '+esc(q)+'</legend>'+shuffled([0,1,2]).map(n=>'<label lang="ja"><input type="radio" name="e'+k+'" value="'+n+'">'+esc(items[n])+'</label>').join('')+'<p id="ear'+k+'" hidden></p></fieldset>').join('')}
   ${show('checkEar','查看解析','light small')}</form></details>`;
 }
 function checkEar(){
  const data=new FormData($('#earForm')),qs=closeListening[key][2];
  if(qs.some((_,j)=>!data.has('e'+j)))return toast('请先完成两道题');
  qs.forEach((r,j)=>{
    const ok=data.get('e'+j)==='0',p=$('#ear'+j);
    p.className=ok?'yes':'no';p.hidden=false;
    p.textContent=(ok?'答对了。':'正确答案为「'+r[1]+'」。')+r[4];
  });
  $('.transLines').hidden=false;
  practiced('a');saved();
 }
 function longAudio(i){
  key=i;
  const [name,source,tip,lines]=prepNative.books[i];
  $('#workspace').innerHTML=`<div class="studyHead">${show('back','← 返回精听','muted')}<h2 lang="ja">${esc(name)}</h2><p>${esc(tip)}</p></div>
  <div class="box sheet"><audio controls preload="metadata" id="chapter" src="assets/prep/native/book${i}.mp3"></audio>
  <div class="actions">${show('tempo','切换慢速')}${show('loop','单句循环 · 关')}${show('track','跟随字幕 · 关')}</div>
  ${chapterTest(i)}
  <div class="transLines">${lines.map(([s,,t],j)=>show('seek-'+j,'<small>'+num(Math.floor(s/60))+':'+num(Math.floor(s%60))+'</small><span lang="ja">'+esc(t)+'</span>','hitRow')).join('')}</div>
  <p class="refLine">ekzemplaro 朗读 · <a href="${esc(source)}" target="_blank" rel="noopener noreferrer">LibriVox 原作</a> · Kokoro 时间对齐</p></div>`;
  const el=$('#chapter'),list=$$('.transLines button');
  let last=-1;
  el.ontimeupdate=()=>{
    if(el.dataset.until&&el.currentTime>=Number(el.dataset.until)){
     delete el.dataset.until;el.pause();$('.transLines').hidden=false;
    }
    const clicked=el.dataset.target!==undefined;
    if(clicked)delete el.dataset.target;
    if(!clicked&&el.dataset.loop==='1'&&last>=0&&el.currentTime>=lines[last][1]&&el.currentTime<lines[last][1]+.8){
     el.currentTime=lines[last][0];return;
    }
    const j=lines.findLastIndex(x=>x[0]<=el.currentTime+.02);
    if(j===last)return;
    list[last]?.classList.remove('now');last=j;
    list[j]?.classList.add('now');
    if(el.dataset.track==='1'&&list[j])$('.transLines').scrollTop=list[j].offsetTop-80;
  };
  window.scrollTo(0,0);
 }
 function reads(){
  return `<div class="studyHead"><h2>分级精读 · N${level}</h2><p>先通读，再定位原文依据。可在原文中选词查义。模拟卷另设独立阅读材料。</p></div>
  <div class="textList">${prepRead.map(([n,title,skill,tip,paras,qs],i)=>n===level?show('article-'+i,`<div><small>${skill}　·　${paras.join('').length} 字　·　${qs.length} 题</small><h2 lang="ja">${title}</h2><p>${tip}</p></div>${finishedItem(prefix('r',i))?ic('check',22):ic('right',20)}`,'box deckRow'):'').join('')}</div>`;
 }
 function inlineLookup(){
  const block=$('.passageLong');
  const field=$('#readerLookup');
  const box=$('#readerMatches');
  const refresh=()=>{
   const term=hira(field.value).trim().slice(0,35);
   if(!term){box.replaceChildren();return}
   const hits=[];
   for(const [i,w] of prepBank.w.entries()){
    const word=hira(w[1]),kana=hira(w[2]);
    const match=word===term||kana===term?0:word.startsWith(term)||kana.startsWith(term)?1:word.includes(term)?2:3;
    if(match<3)hits.push([match,i,w]);
   }
   box.innerHTML=hits.length?hits.sort((a,b)=>a[0]-b[0]).slice(0,6).map(([,i,w])=>show('card-w'+i,'<b lang="ja">'+esc(w[1])+'</b> '+esc(w[2])+' · '+esc(w[3].slice(0,35)),'hitRow')).join(''):'未匹配。可以尝试去掉词尾或改用原形。';
  };
  field.oninput=refresh;
  block.onpointerup=block.onkeyup=()=>{
   const selection=window.getSelection();
   if(!selection||selection.isCollapsed||!block.contains(selection.anchorNode))return;
   const word=selection.toString().trim();
   if(word.length>0&&word.length<=35){field.value=word;refresh()}
  };
 }
 function article(i){
  key=i;
  const [,title,skill,tip,paras,qs]=prepRead[i];
  $('#workspace').innerHTML=`<div class="studyHead">${show('back','← 返回阅读','muted')}<h2 lang="ja">${title}</h2><p>${skill} · ${tip}</p></div>
  <div class="readingGrid"><div class="readerColumn"><div class="readerTools"><input type="search" id="readerLookup" aria-label="读解查词" maxlength="35" placeholder="选词或输入日语查词 · 查所有级别"><div id="readerMatches" role="status"></div></div><article class="box passageLong" lang="ja">${paras.map(p=>'<p>'+esc(p)+'</p>').join('')}</article></div>
  <form id="readForm" class="box sheet">${qs.map(([q,...opts],k)=>`<fieldset><legend lang="ja">${k+1}. ${esc(q)}</legend>${shuffled([0,1,2,3]).map(v=>`<label lang="ja"><input type="radio" name="a${k}" value="${v}"> ${esc(opts[v])}</label>`).join('')}<p id="why${k}" hidden></p></fieldset>`).join('')}${show('gradeRead','提交并看解析','primary')}<p aria-live="polite" id="readResult"></p></form></div>`;
  inlineLookup();window.scrollTo(0,0);
 }
 function gradeRead(){
  const qs=prepRead[key][5], data=new FormData($('#readForm'));
  if(qs.some((q,i)=>!data.has('a'+i)))return toast('还有题目未选，请先完成本篇');
  let score=0;
  qs.forEach((q,i)=>{
   const ok=data.get('a'+i)==='0';score+=Number(ok);
   const el=$('#why'+i);el.hidden=false;el.className=ok?'yes':'no';
   el.textContent=(ok?'答对了。':'正确答案为「'+q[1]+'」。')+q[5];
  });
  $('#readResult').textContent='答对 '+score+' / '+qs.length+' 题，已在每题下显示解析。';
  markDone(prefix('r',key));
 }

 let cache={},ticker=0;
 const version=1;
 const paper=()=>cache[level]??=makePaper(level);
 const sectionNames=['文字・語彙','文法','読解','聴解'];
 function mockIntro(){
  const {qs,parts}=paper();
  const report=state().scores[level];
  const nativeCount=qs.filter(q=>q.group===3&&q.native>=0).length;
  return `${officialLink()}<div class="studyHead"><h2>N${level} 本站模拟卷</h2><p>共 ${qs.length} 题 · ${parts.reduce((a,b)=>a+b.min,0)} 分钟 · 采用分段限时，题量为本站设定。</p></div>
  <div class="box sheet"><div class="paperParts">${parts.map(({name,min,start,end},i)=>`<div><small>第 ${i+1} 部分</small><h3 lang="ja">${name}</h3><p>${end-start} 题 · ${min} 分钟</p></div>`).join('')}</div>
  <ul><li>本卷由本站编排，阅读与精读区分开出题，部分听力与听写素材重合。每级固定一卷，重考会见到相同试题。</li>
  <li>开始后按实际时间倒计时。离开或关闭页面不会暂停，答题记录在本机自动保存。每部分提交后不能回到上一部分，休息后手动开始下一部分。</li>
  <li>听力共 ${qs.filter(q=>q.group===3).length} 题，${nativeCount?nativeCount+' 题使用真人提示音，其余朗读和应答选项为合成音。':'本卷全部使用合成朗读。真人文学朗读和片段听解可在「真人精听」中练习。'}每题手动播放一次，即时应答选项只播放声音。各段可提前交卷，听力音轨总时长短于官方考试。</li>
  <li>最终按题数报告正确率，不预测官方尺度分或合格结果。新成绩替换本级上次成绩。</li></ul>
  <div class="actions">${state().active?url('m','继续 N'+state().active.level+' 模考','primary',state().active.level):show('begin','开始模考 '+ic('arr',16),'primary')}${report?show('report','上次成绩 · '+report.date,'light'):''}</div></div>`;
 }
 function begin(){
  if(state().active)return;
  const {qs,parts}=paper();
  state().active={version,level,part:0,index:0,answers:Array(qs.length).fill(-1),flags:[],heard:[],deadline:Date.now()+parts[0].min*60000};
  saved();render();
 }
 const stamp=s=>num(Math.floor(s/60))+':'+num(s%60);
 function tick(){
   clearInterval(ticker);
   const a=state().active;
   const time=$('#remaining');
   if(!time||!a?.deadline)return;
   function update(){
    if(!time.isConnected||a!==state().active){clearInterval(ticker);return}
    const secs=Math.ceil((a.deadline-Date.now())/1000);
    time.textContent=stamp(Math.max(0,secs));time.classList.toggle('no',secs<300);
    if(secs<=0)submitPart(true);
   }
   ticker=setInterval(update,500);update();
 }
 function valid(a){
  const {qs,parts}=paper(), part=parts[a.part];
  return a.version===version&&a.answers.length===qs.length&&part&&a.index>=part.start&&a.index<part.end&&a.answers.every((x,i)=>x<qs[i].opts.length);
 }
 function submitPart(expired=false){
  const a=state().active;
  if(!a||!a.deadline||!valid(a))return;
  const {parts}=paper(),p=parts[a.part],unanswered=a.answers.slice(p.start,p.end).filter(x=>x===-1).length;
  if(!expired&&!confirm('本部分还有 '+unanswered+' 题未答，提交后不能修改。确定提交吗？'))return;
  stop();clearInterval(ticker);
  a.part++;
  if(a.part<parts.length){
    a.index=parts[a.part].start;a.deadline=0;saved();render();
  }else{
    practiced('m');state().scores[level]={version,date:day(),answers:a.answers};state().active=null;saved();render();report();
  }
  if(expired)toast('本部分时间已到，已自动交卷');
 }
 function optsMarkup(q,i,a){
  return q.opts.map((x,j)=>show('answer-'+j,'<b>'+String(j+1)+'</b> '+(q.immediate?'选项 '+(j+1):esc(x)),'option'+(a.answers[i]===j?' chosen':''))).join('');
 }
 function examination(){
  const a=state().active,{parts,qs}=paper();
  if(!valid(a))return '<div class="box sheet"><h1>试卷版本不匹配</h1>'+show('abandon','结束本次模考','light')+'</div>';
  const p=parts[a.part],i=a.index,q=qs[i];
  if(!a.deadline)return `<div class="single box sheet"><h1>第 ${a.part} 部分已提交</h1><p>下一部分「${p.name}」共 ${p.end-p.start} 题，${p.min} 分钟。准备好后继续。${q.group===3?'请提前调好耳机音量。':''}</p><div class="actions">${show('nextPart','开始下一部分','primary')}${show('abandon','放弃本卷','muted')}</div></div>`;
  return `<div class="prep paper"><div class="line studyHead"><div><h1>N${level} · ${p.name}</h1><p>第 ${a.part+1} / ${parts.length} 部分　${i-p.start+1} / ${p.end-p.start} 题</p></div><strong id="remaining">--:--</strong></div>
  <div class="paperGrid"><div class="box sheet"><div class="line"><b>${q.style}</b>${show('flag',a.flags.includes(i)?'已标记':'标记回看','muted')}</div>
  ${q.group===3 ? '<div class="listen">'+(a.heard.includes(i)?'<b>本题已播放</b>':show('hear',ic('sound',18)+' 播放一次','primary'))+'<p id="audioStatus">'+(q.immediate?(q.native>=0?'真人提示 · 合成应答':'合成朗读')+'。听完问题和三个应答，选择最合适的一项。':q.native>=0?'真人原声':'合成朗读')+'</p></div>' : q.text ? '<div class="passage pre" lang="ja">'+esc(q.text)+'</div>':''}
  <h3 class="pre" lang="ja">${esc(q.ask)}</h3><div id="mockOptions" lang="ja" class="options">${optsMarkup(q,i,a)}</div>
  <div class="line bottomline">${i>p.start?show('jump-'+(i-1),'上一题','light'):'<span></span>'}${i+1<p.end?show('jump-'+(i+1),'下一题 '+ic('arr',15),'primary'):show('submit','提交本部分','primary')}</div></div>
  <aside class="box paperSide"><div class="line"><b>答题卡</b><span id="filled">${a.answers.slice(p.start,p.end).filter(x=>x!==-1).length} 已答</span></div>
  <div class="answerSheet">${qs.slice(p.start,p.end).map((_,j)=>show('jump-'+(j+p.start),String(j+1),[(j+p.start===i?'here':''),(a.answers[j+p.start]!==-1?'filled':''),(a.flags.includes(j+p.start)?'flagged':'')].join(' '))).join('')}</div>
  <p>绿色为已答，小圆点为标记。</p><div class="actions">${show('submit','提交本部分','light')}${show('abandon','放弃本卷','muted')}</div></aside></div></div>`;
 }
 function hear(q,i,a){
  if(a.heard.includes(i))return;
  stop();
  a.heard.push(i);saved();
  const b=$('[data-a="prep:hear"]');
  if(b){b.disabled=true;b.textContent='播放中…'}
  const f='assets/prep/mock/'+level+'-'+q.j;
  const files=[q.native>=0?nativePath(q.native):f+'.mp3',...(q.immediate?q.order.map(j=>f+'-'+j+'.mp3'):[])];
  const token=run;
  const loop=n=>{
    if(token!==run)return;
    if(n===files.length){
      if(b){b.textContent='本题已播放';b.disabled=true;$('#audioStatus').textContent='请选择答案'}
      return;
    }
    if(n>0&&$('#audioStatus'))$('#audioStatus').textContent='正在播放第 '+n+' 个应答';
    playFile(files[n],0,0,1,()=>{timer=setTimeout(()=>loop(n+1),n?480:720)},()=>{
     a.heard=a.heard.filter(v=>v!==i);saved();
     if(b){b.disabled=false;b.textContent='重试播放'}
    });
  };
  loop(0);
 }
 function report(){
  const result=state().scores[level],{qs}=paper();
  if(!result||result.version!==version||result.answers.length!==qs.length)return toast('没有可用的同版本成绩');
  const right=(q,i)=>result.answers[i]===q.ans;
  const total=qs.filter(right).length;
  $('#workspace').innerHTML=`<div class="studyHead">${show('back','← 返回模拟考试','muted')}<h2>答对 ${total} / ${qs.length} 题 · ${Math.round(total*100/qs.length)}%</h2><p>按题数统计，仅用于本站复盘。未答题计入总题数。</p></div>
  <div class="paperParts box sheet">${sectionNames.map((name,g)=>{
   const n=qs.filter(q=>q.group===g).length,k=qs.filter((q,i)=>q.group===g&&right(q,i)).length;
   return '<div><b>'+name+'</b><p>'+k+' / '+n+'</p>'+bar(k/n*100)+url(['w','g','r','a'][g],'对应练习 →','muted')+'</div>';
  }).join('')}</div>
  <div class="line studyHead"><h2>逐题复盘</h2>${show('wrong','只看错题','light small')}</div><div id="reviewQs">${qs.map((q,i)=>`<details class="box graded ${right(q,i)?'ok':''}"><summary>${i+1}　${q.style} · ${right(q,i)?'正确':result.answers[i]<0?'未作答':'答错'}</summary>
  <p lang="ja" class="pre">${esc(q.text)}</p>${q.group===3?show('replay-'+i,'重听本题','light small'):''}<h3 lang="ja">${esc(q.ask)}</h3>
  <p>你的答案　${esc(q.opts[result.answers[i]]??'未作答')}</p><p class="yes">正确答案　${esc(q.opts[q.ans])}</p><p>${esc(q.note)}</p></details>`).join('')}</div>`;
  window.scrollTo(0,0);
 }

 function cleanup(){
  if(typeof HistoryPractice!=='undefined')HistoryPractice.cleanup();
  clearInterval(ticker);stop();
  $$('#app audio,#dialog audio').forEach(el=>el.pause());
 }
 function mount(){
  if(!ready)return;
  if(tab==='p'&&typeof HistoryPractice!=='undefined')HistoryPractice.mount();
  tick();
  if($('#prepSearch')){
   $('#prepSearch').oninput=e=>{query=e.target.value;pageNo=0;$('#libraryResults').innerHTML=results()};
   $('#prepFilter').onchange=e=>{filter=e.target.value;pageNo=0;$('#libraryResults').innerHTML=results()};
  }
 }
 function action(command,b){
  const [act,value]=command.split('-'),i=Number(value),a=state().active;
  if(tab==='m' && a?.level===level && a.deadline && Date.now()>=a.deadline && act!=='abandon')return submitPart(true);
  if(act!=='answer' && act!=='flag' && act!=='hear' && act!=='submit')stop();
  const chapter=$('#chapter');
  switch(act){
   case 'back':render();break;
   case 'prev':case 'more':pageNo+=act==='prev'?-1:1;$('#libraryResults').innerHTML=results();$('.findBar').scrollIntoView({block:'center'});break;
   case 'learn':case 'review':{
    const available=act==='review'?collect(tab).filter(([j])=>due(tab+j)):filtered();
    transient=available.map(([j])=>tab+j).sort((x,y)=>(termStatus(x)?.[1]||'').localeCompare(termStatus(y)?.[1]||'')).slice(0,15);
    if(!transient.length)return toast(act==='review'?'目前没有到期卡片':'没有匹配的卡片');
    card(transient[0],false);break;
   }
   case 'card':transient=null;card(value);$('#dialog').scrollTop=0;break;
   case 'turn':card(currentCard);break;
   case 'knowCard':case 'againCard':rate(act==='knowCard');break;
   case 'pronounce':{
    const s=prepSounds[hira(display(currentCard)[2])];
    b.classList.add('voicing');
    playFile('assets/prep/words/'+s[0]+'.mp3',s[1],s[2],db.speed,()=>b.classList.remove('voicing'));break;
   }
   case 'stroke0':case 'stroke+':case 'stroke':case 'strokeAll':{
    const c=display(currentCard)[1],n=prepStrokes[c].length;
    strokes=act==='stroke0'?0:act==='strokeAll'?n:Math.min(n,Math.max(0,strokes+(act==='stroke+'?1:-1)));
    $('#strokeView').innerHTML=strokeSvg(c);break;
   }
   case 'clip':openClip(i);break;
   case 'listen1':case 'listen2':{
    const el=$('#dictation');el.currentTime=0;el.playbackRate=act==='listen1'?1:.8;el.play().catch(()=>toast('录音没有加载成功，请重试'));break;
   }
   case 'text':$('#transcript').hidden=false;break;
   case 'verify':checkDictate();break;
   case 'clipDone':
    stopRec();markDone(prefix('a',key));$('#dictation').pause();
    if(key%25===24){$('#dialog').close();render();toast('已完成最后一段')}
    else{$('#workspace').innerHTML=nativeList();openClip(key+1)}
    break;
   case 'book':longAudio(i);break;
   case 'excerpt':{
    const [begin,end]=closeListening[key];
    chapter.dataset.loop='0';$('[data-a="prep:loop"]').textContent='单句循环 · 关';
    chapter.dataset.until=String(end);$('.transLines').hidden=true;
    chapter.currentTime=begin;
    chapter.play().catch(()=>{$('.transLines').hidden=false;toast('片段暂时无法播放')});
    break;
   }
   case 'captions':$('.transLines').hidden=false;break;
   case 'checkEar':checkEar();break;
   case 'seek':delete chapter.dataset.until;chapter.dataset.target=String(i);chapter.currentTime=prepNative.books[key][3][i][0];chapter.play().catch(()=>toast('音频暂时不可用'));break;
   case 'tempo':chapter.playbackRate=chapter.playbackRate===1?.8:1;b.textContent=chapter.playbackRate===1?'切换慢速':'恢复原速';break;
   case 'loop':case 'track':
    if(act==='loop'){delete chapter.dataset.until;$('.transLines').hidden=false}
    chapter.dataset[act]=chapter.dataset[act]==='1'?'0':'1';
    b.textContent=(act==='loop'?'单句循环':'跟随字幕')+' · '+(chapter.dataset[act]==='1'?'开':'关');
    if(act==='loop'&&chapter.dataset.loop==='1'&&chapter.currentTime<prepNative.books[key][3][0][0])chapter.currentTime=prepNative.books[key][3][0][0];
    break;
   case 'article':article(i);break;
   case 'gradeRead':gradeRead();break;
   case 'begin':begin();break;
   case 'nextPart':a.deadline=Date.now()+paper().parts[a.part].min*60000;saved();render();break;
   case 'abandon':
    if(confirm('放弃本次模考并清除未提交的答案？历史成绩会保留。')){state().active=null;saved();render()}break;
   case 'submit':submitPart();break;
   case 'jump':{
    if(i===a.index)return;
    a.index=i;saved();render();break;
   }
   case 'answer':{
    const q=paper().qs[a.index];
    a.answers[a.index]=i;
    $('#mockOptions').innerHTML=optsMarkup(q,a.index,a);
    saved();const p=paper().parts[a.part];
    $('#filled').textContent=a.answers.slice(p.start,p.end).filter(x=>x!==-1).length+' 已答';
    $('.answerSheet .here').classList.add('filled');
    break;
   }
   case 'flag':
    a.flags=a.flags.includes(a.index)?a.flags.filter(k=>k!==a.index):a.flags.concat(a.index);
    $('.answerSheet .here').classList.toggle('flagged',a.flags.includes(a.index));b.textContent=a.flags.includes(a.index)?'已标记':'标记回看';saved();break;
   case 'hear':hear(paper().qs[a.index],a.index,a);break;
   case 'report':report();break;
   case 'wrong':b.textContent=$('#reviewQs').classList.toggle('missed')?'显示全部':'只看错题';break;
   case 'replay':{
    const q=paper().qs[i],f='assets/prep/mock/'+level+'-'+q.j;
    const files=[q.native>=0?nativePath(q.native):f+'.mp3',...(q.immediate?q.order.map(j=>f+'-'+j+'.mp3'):[])];
    const next=()=>{if(files.length)playFile(files.shift(),0,0,1,next)};next();break;
   }
  }
 }
 // Background tabs may throttle a word's stop timer. Never let the pack continue into adjacent entries.
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&player?.src.includes('/prep/words/'))stop();
 });
 document.addEventListener('play',e=>{
   if(e.target.id==='dictation'){
    if(recorder||micWaiting)stopRec(false);
    $('#take9 audio')?.pause();
   }else if(e.target.closest('#take9'))$('#dictation')?.pause();
 },true);
 document.addEventListener('click',e=>{
  if(e.target.closest('[data-a="rec:9"]'))$('#dictation')?.pause();
  const b=e.target.closest('[data-a^="prep:"]');if(!b)return;
  action(b.dataset.a.slice(5),b);
 });
 document.querySelector('#dialog').addEventListener('close',()=>{
   if(location.hash.startsWith('#jlpt')){
    if($('#dictation')){stopRec();$('#dictation').pause()}
    if(tab!=='m')stop();
   }
 });
 window.addEventListener('pagehide',cleanup);
 window.addEventListener('pageshow',e=>{if(e.persisted&&location.hash.startsWith('#jlpt'))mount()});
 const credits=()=>`<div class="single"><h1>备考资料与授权</h1><section class="box sheet">
 <h3>官方真题</h3><p>出典　<a href="https://www.jlpt.jp/samples/sampleindex.html">日本語能力試験公式ウェブサイト(https://www.jlpt.jp/)</a>。2012、2018 年两辑问题集的卷面与正答表，按<a href="https://www.jlpt.jp/e/policy.html">官网使用政策</a>用于免费日语教学。第三方文章与官方音频仅提供原站入口。原版出版年份与命题场次无对应关系。</p>
 <h3>词典与语法</h3><p>分级主表与语法来自 <a href="https://github.com/evanclan/OpenJLPT">OpenJLPT</a>，含 EDRDG 的 JMdict 和 KANJIDIC2、Jonathan Waller 分级及 Tatoeba 例句。日文例句按编号链接至原贡献页。拓展词与中文释义参考 <a href="https://github.com/lxl66566/Japanese-Chinese-thesaurus">Japanese-Chinese-thesaurus</a> 与 <a href="https://github.com/5945ggh/jamdict-cn">jamdict-cn</a>。经筛选、重排和补译的词库以 <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> 共享。分级不是官方考纲，词义和例句可能对应不同义项。</p>
 <h3>笔顺</h3><p>KanjiVG © Ulrich Apel。仅提取笔画路径，笔顺数据沿用 <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>。字典笔画数与演示分笔可能略有不同。</p>
 <h3>真人录音与合成音频</h3><p><a href="https://tatoeba.org/ja/downloads">Tatoeba</a> 的录音按条标注贡献者及 <a href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0</a> 或 <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>。含非商业限制的录音仅供非商业使用。原句按 <a href="https://creativecommons.org/licenses/by/2.0/fr/">CC BY 2.0 FR</a> 署名，本站另译中文。</p>
 <p>文学原声由 ekzemplaro 为 LibriVox 朗读，来自青空文库公有领域作品。音频与时间轴取自 <a href="https://github.com/kaiidams/Kokoro-Speech-Dataset">Kokoro Speech Dataset</a>，对齐与标注由 Katsuya Iida 制作。词汇和自编模考朗读为 Open JTalk 合成音。</p>
 <h3>漫画对话与跟读</h3><p>四名原创人物使用 <a href="https://voicevox.hiroshiba.jp/">VOICEVOX</a> 合成日语。校园组由 VOICEVOX:春日部つむぎ 和 VOICEVOX:玄野武宏 配音，职场组由 VOICEVOX:青山龍星 和 VOICEVOX:No.7 配音。本站为个人免费学习项目，另行使用录音须遵循各音库条款。</p>
 <p>本项目与 JLPT 主办方无隶属关系。考试时间参考 <a href="https://info.jees-jlpt.jp/info/2026-1jisshiannai.html">JEES 考试说明</a>。详见 <a href="https://github.com/oumaekumi/jphub/blob/main/CREDITS.md">授权与来源清单</a>。</p>${link('jlpt','返回备考','light')}</section></div>`;
 return {view,mount,cleanup,credits};
})();
