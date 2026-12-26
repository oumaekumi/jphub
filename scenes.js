'use strict';
// The left speaker changes from a student to a male colleague in office scenes.
// Keep the portrait, speech sample, role-play hint and repeat buttons on one mapping.
const DialogueCast=(()=>{
 const campus=['hana','ren'],office=['kei','yui'];
 const pair=id=>id>48||[7,14,16,25,34,41,47,48].includes(id)?office:campus;
 const voice=(id,i)=>pair(id)[i%2];
 const atlas=id=>{
  const hi=window.matchMedia('(min-width:721px) and (min-resolution:1.5dppx), (min-width:480px) and (min-resolution:2.5dppx)').matches;
  return 'assets/actors/'+(pair(id)===office?'office':'campus')+(hi?'-510':'-326')+'.webp';
 };
 const loaded=new Map();
 function warm(id,priority='high'){
  const src=atlas(id);
  if(!loaded.has(src)){
   const img=new Image();
   img.fetchPriority=priority;
   img.onerror=()=>loaded.delete(src);
   loaded.set(src,img);img.src=src;
  }else if(priority==='high')loaded.get(src).fetchPriority='high';
  return src;
 }
 const direct=location.hash.match(/^#lesson\/(\d{1,3})\/talk$/);
 if(direct&&Number(direct[1])>=1&&Number(direct[1])<=104)warm(Number(direct[1]));
 return {voice,warm};
})();
// Each row is tied to a stable course id. Backgrounds reuse hand-drawn SVG scenery.
const Scene = (() => {
 const places={class:'教室',street:'街角',home:'客厅',rail:'车站',cafe:'餐厅',hill:'山间',park:'公园',shop:'店铺',books:'图书室',office:'办公室',sport:'运动场',sea:'水边',night:'夜晚街头',art:'文化会馆'};
 const settings=[
  ["class","留学生","りゅうがくせい","留学生"],
  ["class","手帳","てちょう","记事本"],
  ["street","駅","えき","车站"],
  ["home","部屋","へや","房间"],
  ["home","起きる","おきる","起床"],
  ["rail","電車","でんしゃ","电车"],
  ["cafe","食堂","しょくどう","食堂"],
  ["class","手紙","てがみ","信"],
  ["hill","温泉","おんせん","温泉"],
  ["street","町","まち","城镇"],
  ["cafe","料理","りょうり","料理"],
  ["park","秋","あき","秋天"],
  ["rail","切符","きっぷ","车票"],
  ["shop","郵便局","ゆうびんきょく","邮局"],
  ["books","図書館","としょかん","图书馆"],
  ["office","社員","しゃいん","职员"],
  ["park","散歩","さんぽ","散步"],
  ["home","窓","まど","窗户"],
  ["home","旅券","りょけん","护照"],
  ["home","趣味","しゅみ","兴趣"],
  ["hill","京都","きょうと","京都"],
  ["cafe","明日","あした","明天"],
  ["home","休み","やすみ","休息日"],
  ["rail","空港","くうこう","机场"],
  ["office","資料","しりょう","资料"],
  ["hill","天気予報","てんきよほう","天气预报"],
  ["street","横断歩道","おうだんほどう","人行横道"],
  ["home","引っ越し","ひっこし","搬家"],
  ["sport","監督","かんとく","教练"],
  ["sea","島","しま","岛"],
  ["rail","券売機","けんばいき","售票机"],
  ["sport","練習","れんしゅう","练习"],
  ["night","停電","ていでん","停电"],
  ["office","名簿","めいぼ","名单"],
  ["park","小雨","こさめ","小雨"],
  ["rail","遅刻","ちこく","迟到"],
  ["sport","学生証","がくせいしょう","学生证"],
  ["books","新聞","しんぶん","报纸"],
  ["books","眼鏡","めがね","眼镜"],
  ["street","出発","しゅっぱつ","出发"],
  ["office","部長","ぶちょう","部长"],
  ["home","消す","けす","关掉"],
  ["home","選ぶ","えらぶ","选择"],
  ["home","玄関","げんかん","门厅"],
  ["street","駅前","えきまえ","车站前"],
  ["night","光","ひかり","光"],
  ["office","お客様","おきゃくさま","来宾"],
  ["home","訪問","ほうもん","拜访"],
  ["rail","再会","さいかい","重逢"],
  ["cafe","挨拶","あいさつ","寒暄"],
  ["office","受付","うけつけ","接待处"],
  ["office","本社","ほんしゃ","总公司"],
  ["shop","外来語","がいらいご","外来语"],
  ["cafe","箸","はし","筷子"],
  ["office","件名","けんめい","邮件主题"],
  ["shop","試食","ししょく","试吃"],
  ["rail","荷物","にもつ","行李"],
  ["hill","旅館","りょかん","日式旅馆"],
  ["books","原作","げんさく","原作"],
  ["sea","思い出","おもいで","回忆"],
  ["class","講演","こうえん","演讲"],
  ["office","実習","じっしゅう","实习"],
  ["cafe","個室","こしつ","包间"],
  ["park","結婚式","けっこんしき","婚礼"],
  ["office","記事","きじ","报道"],
  ["office","見積もり","みつもり","报价"],
  ["shop","産地","さんち","产地"],
  ["sport","見学","けんがく","观摩"],
  ["cafe","お茶","おちゃ","茶"],
  ["night","夜景","やけい","夜景"],
  ["sea","川沿い","かわぞい","沿河"],
  ["street","撮影","さつえい","拍摄"],
  ["cafe","寿司","すし","寿司"],
  ["park","食器","しょっき","餐具"],
  ["park","開花","かいか","开花"],
  ["office","運搬","うんぱん","搬运"],
  ["cafe","香り","かおり","香味"],
  ["office","回答者","かいとうしゃ","问卷答复者"],
  ["cafe","昇進","しょうしん","晋升"],
  ["hill","観察","かんさつ","观察"],
  ["cafe","港町","みなとまち","港口小镇"],
  ["home","習慣","しゅうかん","习俗"],
  ["shop","生地","きじ","面料"],
  ["shop","売上","うりあげ","销售额"],
  ["art","題名","だいめい","标题"],
  ["art","拍手","はくしゅ","掌声"],
  ["sport","後輩","こうはい","后辈"],
  ["art","公演","こうえん","演出"],
  ["sea","記憶","きおく","记忆"],
  ["hill","木材","もくざい","木材"],
  ["street","燃費","ねんぴ","燃油经济性"],
  ["office","取引先","とりひきさき","交易伙伴"],
  ["park","登録","とうろく","登记"],
  ["office","異議","いぎ","异议"],
  ["home","家事","かじ","家务"],
  ["office","職歴","しょくれき","工作经历"],
  ["books","推薦","すいせん","推荐"],
  ["class","質問","しつもん","提问"],
  ["class","根拠","こんきょ","依据"],
  ["street","広場","ひろば","广场"],
  ["books","辞典","じてん","词典"],
  ["hill","景観","けいかん","景观"],
  ["office","通訳","つうやく","口译"],
  ["class","寄付","きふ","捐赠"]
 ];
 const times=(n,cb)=>Array.from({length:n},(_,i)=>cb(i)).join('');
 function backdrop(type,id){
  const dark=type==='night';
  const box=(x,y,w,h,f,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
  const dot=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const path=(d,f)=>`<path d="${d}" fill="${f}"/>`;
  const stroke=(d,f,w=3)=>`<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round"/>`;
  const row=(x,y,w,h,n,dx,color)=>times(n,i=>box(x+i*dx,y,w,h,color,2));
  const glass=box(0,0,900,330,'url(#sky)')+dot(712,51,29,dark?'#fff8d0':'#fff2b7')+
    (dark?times(32,i=>dot((i*137)%900,(i*41)%106,i%2+1,'#fff6ca')):
    times(4,i=>`<g opacity=".85" transform="translate(${i*249-23} ${49+i%2*26})">${dot(20,0,16,'white')+dot(45,-11,24,'white')+dot(73,0,17,'white')+box(-5,0,113,15,'white',7)}</g>`));
  const hills=path('M0 191L90 125 150 154 265 76 361 163 488 114 528 139 650 68 745 132 783 116 900 170V300H0Z','#8ebbb3')+path('M0 214L0 160 146 192 250 157 360 203 625 122 765 177 900 129V300Z','#5a9e93');
  function tree(x,y,rose=false){
   return `<g transform="translate(${x} ${y})">${path('M-9 100 L-6 29 -42 -3 -37 -9 0 17 33 -17 39 -12 6 24 9 100Z','#89604a')+times(13,j=>dot(Math.sin(2.4*j)*45,Math.cos(j*2.4)*31-7,23+j%13,rose?['#ed9c92','#f4b1a0','#fbd4bc'][j%3]:['#82b87e','#609f83','#b3cf83'][j%3]))}</g>`;
  }
  const city=times(13,i=>{
   const h=58+(i*47+id*15)%118,x=i*74-10;
   return box(x,235-h,72,h,dark?['#37405e','#554d69','#3b5678'][i%3]:['#efdbc5','#cddedc','#eed4bb','#eeb591'][i%4])+
    box(x-1,230-h,74,7,dark?'#243752':'#9c8c78')+
    times(Math.floor(h/29),j=>row(x+7,247-h+j*26,13,14,3,21,dark?(j%2?'#f6c283':'#ffdfa1'):'#789aab'));
  });
  const skyline=glass+city+box(0,235,900,91,dark?'#405169':'#a3b3b0')+box(0,237,900,7,'#fff6dc')+row(0,272,73,6,10,103,'#fff5d2');
  const clock=(x,y)=>dot(x,y,26,'#835f44')+dot(x,y,22,'#fff9e6')+stroke(`M${x-12} ${y-8}l12 8 2 -14`,'#354952',3)+dot(x,y,3,'#e97d5a');
  const plant=(x,y)=>`<g transform="translate(${x} ${y})">${times(7,i=>`<ellipse cx="0" cy="-27" rx="10" ry="31" fill="${i%2?'#4b9276':'#79ac75'}" transform="rotate(${i*24-72})"/>`)+path('M-24 2H24L17 46H-17Z','#dc8964')+box(-28,-2,56,10,'#f0b17a',4)}</g>`;
  const room=skyline+times(7,i=>box(i*153-10,0,11,224,'#fcf2d6'))+box(0,99,900,7,'#fdf5e3')+box(0,222,900,110,'#fde2bd')+box(0,214,900,10,'#bb8864')+
   times(4,i=>path('M'+(i*240)+' 0h80l-135 214h-80Z','#ffffff33'));
  const table=box(0,268,900,62,'#b98464')+box(0,268,900,10,'#f1c289')+times(12,i=>box(12+i*78,292+i%3*10,47+i%3*8,2,'#a27653'));
  const shelf=times(4,j=>times(45,i=>{
   const height=36+(i*13+j*17)%23;
   return box(i*21,73+j*70-height,19,height,['#9bb5ab','#aa574c','#e5bb81','#557981','#ede0bd'][(i*j+i+id)%5],2)+box(i*21,78+j*70-height,19,4,'#ffffff99');
  })+box(0,73+j*70,900,11,'#b68a60'));
  const rail=glass+hills+box(0,114,900,144,'#f2ecdc')+box(0,190,900,21,'#47958d')+row(-53,132,95,50,9,119,'#50819b')+
   times(3,i=>box(90+i*357,121,83,129,'#bebdb7',6)+row(97+i*357,133,31,55,2,38,'#476775')+box(130+i*357,123,3,126,'#777'))+
   box(0,253,900,72,'#928d83')+box(0,262,900,14,'#efc15d')+box(0,0,900,23,'#5f6064')+box(0,21,900,7,'#e8cda5')+row(41,21,20,235,4,268,'#807765')+clock(746,58);
  let bg=room;
  switch(type){
   case 'class':bg=room+box(182,0,561,247,'#f7dcad')+box(209,28,502,181,'#945f43')+box(217,35,486,162,'#396f65')+box(206,199,516,10,'#d88f5b')+box(258,191,34,6,'white')+box(605,184,46,12,'#ddb552')+clock(661,72)+table+plant(47,223);break;
   case 'office':bg=room+table+box(364,181,174,107,'#465f70',9)+dot(450,229,11,'#dbe6d9')+box(346,282,208,9,'#9babae',4)+plant(828,227);break;
   case 'home':bg=room+box(192,0,540,228,'#f8d9ae')+clock(656,54)+box(149,185,627,110,'#86b2a1',38)+box(280,201,108,80,'#f2b275',18)+box(550,205,100,80,'#f8e6cd',22)+plant(47,198)+table;break;
   case 'cafe':bg=room+box(0,0,900,28,'#94603e')+times(4,i=>{const x=i*246+78;return box(x-2,0,4,70,'#795335')+dot(x,74,19,'#ffed9a')+path('M'+(x-40)+' 73q40 -86 80 0Z','#b75439')})+table+times(2,i=>box(310+212*i,239,46,39,'#fff6df',9)+box(300+212*i,276,66,5,'#e6e1c5',2))+plant(455,236);break;
   case 'books':bg=box(0,0,900,330,'#715543')+shelf+row(28,0,10,290,5,206,'#cb9c75')+table;break;
   case 'shop':bg=room+box(0,59,900,208,'#675146')+row(-5,0,80,86,12,80,'#d46549')+row(-5,0,80,86,6,160,'#fff0d3')+times(17,i=>box(i*57,120,39,88,['#efbd7a','#c1d9d0','#f6e5c8'][i%3],5)+box(i*57,141,39,23,'#fff8e6'))+box(0,206,900,16,'#c78956')+table;break;
   case 'art':bg=box(0,0,900,330,'#efd9bd')+times(3,i=>box(80+i*286,34,173,176,'#855b46')+box(88+i*286,42,157,160,'#fffaed')+box(103+i*286,58,127,124,'#709db2')+dot(160+i*286,131,35,['#ffda7b','#f6efe1','#e87a5f'][i]))+box(0,255,900,75,'#ad8163');break;
   case 'rail':bg=rail;break;
   case 'street':case 'night':bg=skyline+tree(728,137)+tree(74,133)+stroke('M0 36Q372 115 900 23M0 12Q537 128 900 8','#4e6670',2)+box(778,0,10,240,'#657374');break;
   case 'hill':case 'sea':case 'park':case 'sport':{
    bg=glass+hills+box(0,198,900,120,'#b2c980');
    if(type==='sea')bg+=box(0,175,900,155,'#53abba')+times(54,i=>box((43*i)%899,187+i*19%133,36+i%26,3,'#c9ece1'))+path('M588 206h100l-17 17h-62Z','#b55d4a')+path('M642 130v70h-47Z','#fff3da');
    else if(type==='sport')bg+=box(0,236,900,90,'#d4906d')+box(0,250,900,6,'#fff3d8')+box(0,286,900,6,'#fff3d8')+stroke('M558 221v-73h135v73','#fff',6);
    else bg+=path('M382 188h37L620 322H200Z','#efd7ae')+times(7,i=>tree(i*154-10,98+i%2*19,type==='park'&&id!==12))+times(42,i=>dot(i*167%887,221+i*19%96,3,i%2?'#f9b4a6':'#fff5d5'));
    break;
   }
  }
  return `<svg class="stageView" viewBox="0 0 900 310" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sky" x2="0%" y2="100%"><stop stop-color="${dark?'#262f61':'#83caea'}"/><stop offset="1" stop-color="${dark?'#d0857e':'#fef9d8'}"/></linearGradient></defs>${bg}<rect width="900" height="310" fill="#ffedd5" opacity=".09"/></svg>`;
 }
 let lesson,pair,role,first,miss,correct,options,showChinese;
 const ctrl=(a,t,kind='light small',title='')=>btn('scene:'+a,t,kind,title);
 const label=i=>i%2?'B':'A';
 function reset(r){
  role=r;pair=0;first=0;miss=false;correct=false;options=null;showChinese=false;
 }
 function view(l){
  lesson=l;reset(-1);
  return '<div id="scene">'+paint()+'</div>';
 }
 function characters(){
  const src=DialogueCast.warm(lesson.id);
  return [0,1].map(i=>`<div aria-hidden="true" data-actor="${DialogueCast.voice(lesson.id,i)}" class="actor actor${i}"><div><img alt="" src="${src}" fetchpriority="high"><img class="lips" alt="" src="${src}"></div><strong>${label(i)}</strong></div>`).join('');
 }
 function bubble(i,hide){
  const [ja,zh]=lesson.talk[i],side=i%2;
  if(hide)return `<div class="bubble pending bubble${side}"><small>${label(i)} · 轮到你了</small><span>${esc(zh)}</span></div>`;
  return ctrl('say-'+i,`<small>${label(i)} ${ic('sound',17)}</small><span lang="ja">${esc(ja)}</span>${showChinese?'<span class="bubbleCN">'+esc(zh)+'</span>':''}`,'bubble bubble'+side,'播放 '+label(i)+' 的台词　'+ja);
 }
 function choices(i){
  const right=lesson.talk[i];
  if(!options){
   const other=lessons.filter(l=>l.book===lesson.book&&l.id!==lesson.id).map(l=>l.talk[i])
    .filter(([ja,zh])=>!lesson.talk.some(([a,b])=>a===ja||b===zh));
   const pick=shuffled(other).sort((a,b)=>Math.abs(a[0].length-right[0].length)-Math.abs(b[0].length-right[0].length));
   const x=pick[0],y=pick.find(r=>r[0]!==x[0]&&r[1]!==x[1]);
   options=shuffled([x,y,right]);
  }
  return `<div class="rolePick"><h3>根据气泡里的中文，选出你要说的台词</h3>
   <div class="options">${options.map(([ja],n)=>ctrl('pick-'+n,'<b>'+(n+1)+'</b><span lang="ja">'+esc(ja)+'</span>','option')).join('')}</div>
   <p id="sceneFeedback" aria-live="polite"></p>${ctrl('hint','听目标句提示 '+ic('sound',15),'muted')}</div>`;
 }
 function paint(){
  const [loc,word,kana,zh]=settings[lesson.id-1];
  const n=pair*2,playing=role!==-1,ask=playing&&!correct,at=n+role;
  const modes=['看对话','扮演 A','扮演 B'].map((t,i)=>ctrl('mode-'+i,t,role===i-1?'active':'')).join('');
  const header=`<div class="sceneTools"><div class="sceneModes">${modes}</div><span>${places[loc]}　·　第 ${pair+1} / 2 幕</span></div>`;
  const art=`<div class="anime" role="group" aria-label="${places[loc]} · ${esc(lesson.title)}">${backdrop(loc,lesson.id)}
    ${characters()}<div class="balloons">${bubble(n,ask&&role===0)}${ask&&role===0?'<div class="waiting">B 正在等你开口…</div>':bubble(n+1,ask&&role===1)}</div></div>`;
  const tip=`<details class="focusTerm"><summary>场景词　<b lang="ja">${word}</b></summary><p lang="ja">${kana}　<span lang="zh">${zh}</span></p></details>`;
  let lower;
  if(!playing){
   lower=`<div class="line sceneFoot"><div>${ctrl('all',ic('play',14,true)+' 连续播放','primary small scenePlay')}${ctrl('translation',showChinese?'收起译文':'显示译文')}</div>
   <div>${ctrl('prev',ic('back',16),'light small','上一幕')}${ctrl('next','下一幕 '+ic('arr',16))}</div></div>
   <div class="line sceneTip"><span>点击气泡逐句听，选择角色练习接话。</span>${tip}</div>
   <details class="fullLines"><summary>完整对话与假名提示</summary>${dialogue(lesson)}</details>`;
  }else if(ask){
   lower=choices(at)+tip;
  }else{
   lower=`<div class="line sceneDone"><b>${ic('check',18)} 接话正确</b>${pair===1?'两幕完成 · 首次答对 '+first+' / 2':'第 1 幕完成'}</div>
    <div class="line takeScene"><span>跟读角色 ${label(role)} 的台词，录音仅在本页回放。</span>${btn('rec:8',ic('mic',18),'rec','录音跟读')}</div><div class="take" id="take8"></div>
    <div class="line sceneFoot">${ctrl('translation',showChinese?'收起译文':'显示译文')}${pair===1?ctrl('mode-'+(2-role),'换个角色再练','primary small'):ctrl('next','进入下一幕 '+ic('arr',15),'primary small')}</div>`;
  }
  return header+art+lower+voiceCredit(lesson);
 }
 function draw(){
  const host=$('#scene');
  if(!host)return;
  silence();stopRec();
  host.innerHTML=paint();
  const prev=$('[data-a="scene:prev"]'),next=$('[data-a="scene:next"]');
  if(prev)prev.disabled=pair===0;
  if(next)next.disabled=pair===1;
 }
 function speak(i,all=false){
  const host=$('#scene');
  if(!host||!lesson.talk[i])return;
  const target=$('[data-a="scene:say-'+i+'"]')||$('[data-a="scene:hint"]');
  if(!target)return;
  if(all)host.classList.add('auto');
  play(lesson.talk[i][0],target,()=>{
    if(!all||!host.isConnected)return;
    if(i===3){host.classList.remove('auto');return}
    if(i===1){pair=1;draw()}
    speak(i+1,true);
  },db.speed,DialogueCast.voice(lesson.id,i));
 }
 function turn(j){
  pair=j;miss=false;correct=false;options=null;draw();
  if(role===1)speak(j*2);
 }
 function handle(value,button){
  if(!$('#scene'))return;
  const [act,index]=value.split('-'),n=Number(index);
  const host=$('#scene'),auto=host.classList.contains('auto')&&$('.bubble.voicing');
  if(act==='translation'){
   showChinese=!showChinese;
   for(const bubble of $$('#scene button.bubble')){
    const i=Number(bubble.dataset.a.split('-')[1]);
    bubble.querySelector('.bubbleCN')?.remove();
    if(showChinese)bubble.insertAdjacentHTML('beforeend','<span class="bubbleCN">'+esc(lesson.talk[i][1])+'</span>');
   }
   button.textContent=showChinese?'收起译文':'显示译文';return;
  }
  host.classList.remove('auto');
  if(act==='mode'){reset(n-1);turn(0)}
  if(act==='say')speak(n);
  if(act==='all'){
    if(auto){silence();return}
    pair=0;draw();speak(0,true);
  }
  if(act==='prev'||act==='next')turn(act==='prev'?0:1);
  if(act==='hint'){miss=true;speak(pair*2+role)}
  if(act==='pick'){
    const option=options[n],i=pair*2+role;
    if(option!==lesson.talk[i]){
     miss=true;button.classList.add('tryAgain');button.disabled=true;
     $('#sceneFeedback').textContent='这句的意思是「'+option[1]+'」。再试一次。';
     return;
    }
    first+=Number(!miss);correct=true;
    if(pair===1){
      mark(lesson.id,'talk');
      renderRoleComplete();
    }
    draw();speak(i);
  }
 }
 function renderRoleComplete(){
  const sidebar=$('.study .phases');
  if(!sidebar)return;
  const count=finished(lesson.id).length;
  sidebar.querySelector('b').textContent='本课进度　'+count+' / 8';
  sidebar.querySelector('.bar rect')?.setAttribute('width',count*12.5+'%');
  const here=sidebar.querySelector('.selected');
  if(here&&!here.querySelector('svg'))here.insertAdjacentHTML('beforeend',ic('check',16));
 }
 function mount(){
  if(!$('#scene'))return;
  const prev=$('[data-a="scene:prev"]');if(prev)prev.disabled=true;
 }
 document.addEventListener('click',e=>{
   const b=e.target.closest('button[data-a^="scene:"]');if(b)handle(b.dataset.a.slice(6),b);
 });
 return {view,mount};
})();
