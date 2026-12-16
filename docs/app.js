'use strict';
const $=s=>document.querySelector(s), el=id=>document.getElementById(id);
for (const course of courses) {
  for (const ch of course.chapters) {
    ch.cards = CARDS.filter(c => (c.course || 'life') === course.id && (c.chapter || 1) === ch.number);
    for (const c of ch.cards) c.next = ch.cards.filter(d => d.needs.includes(c.id)).map(d => d.id);
  }
}

const names={study:'知识卡',path:'学习路线',chat:'互动导学',lesson:'生成讲义',quiz:'随堂测验',bank:'章节题库',review:'学习记录'};
const localBook=typeof lectureBook!=='undefined';
if(localBook) names.source='原讲义';
const pad=n=>String(n).padStart(2,'0');
const prefix=localBook?'':'actuarial-classroom.';
const chapterKey=(book,ch)=>prefix+book.id+pad(ch.number)+'.v1';
const topicsKey=prefix+'last-topic';
let course,chapter,topics,all,short,statskey,state,active,tab,selected,topic;
let persist=true,queue=[],idx=0,done=[],exam=null,picked=null,seed=0,hinted=false;
let labQ=.36,labT=.5,metric=0,teacher=false,handout='',chatLog=[],mode='tutor',guided=false;
const card=id=>topics.find(c=>c.id===id);
function stored(key) {
  try{return JSON.parse(localStorage.getItem(key))}catch{persist=false;return null}
}
function progress(book,ch) {
  const obj=stored(chapterKey(book,ch));
  const valid=id=>ch.cards.some(c=>c.id===id);
  const attempts=Array.isArray(obj?.attempts)?obj.attempts.filter(x=>x&&valid(x.id)&&Number.isFinite(x.time)&&typeof x.ok==='boolean'):[];
  return {attempts,last:valid(obj?.last)?obj.last:ch.cards[0].id};
}
function save(){
  try{
    localStorage.setItem(statskey,JSON.stringify(state));
    localStorage.setItem(topicsKey,JSON.stringify(active));
  }catch{persist=false}
}
function enter(book,ch){
  course=book;chapter=ch;topics=ch.cards;all=topics.map(c=>c.id);
  short=ch.shortTitles||topics.map(c=>c.title);
  statskey=chapterKey(book,ch);state=progress(book,ch);
  active=topic=state.last;selected=new Set([active]);exam=null;done=[];queue=[];
  teacher=false;handout='';chatLog=[];guided=false;mode='tutor';paperSeed=1;
  if(localBook)loadLecture(ch);
}
function chapterOf(id) {
  for(const book of courses){
    const ch=book.chapters.find(x=>x.cards.some(c=>c.id===id));
    if(ch)return {book,ch};
  }
}
function catalog(book){
  stopTutor();tab="catalog";chapter=null;
  const library=!book;
  const last=stored(topicsKey),recent=chapterOf(last);
  const resume=recent&&(!book||recent.book===book);
  const start=resume?last:book&&progress(book,book.chapters[0]).last;
  const heading=library?'全部课程':book.title;
  const count=library?courses.length:book.chapters.length;
  const intro=library?'选择一门课程，查看章节与学习进度。':book.id==='life'?'从一个人的生存概率出发，算清一份寿险的给付、保费与准备金。':'选择章节开始学习。';
  document.title=heading+' · 精算课堂';
  el('frame').className='frame overview';
  el('tabs').innerHTML='';
  el('rail').innerHTML='';
  el('back').href=library?'#course/'+courses[0].id:'#courses';
  el('back').textContent=library?'返回课程目录':'全部课程';
  const tiles=(library?courses:book.chapters).map((item,i)=>{
    const ch=library?null:item;
    const p=ch&&progress(book,ch);
    const done=new Set();
    for(const x of p?.attempts||[]){
      if(x.ok&&!x.hint)done.add(x.id);else done.delete(x.id);
    }
    const id=ch?'#study/'+p.last:'#course/'+item.id;
    const current=resume&&recent.ch===ch;
    const label=ch?'第 '+pad(ch.number)+' 章':'课程 '+pad(i+1);
    const title=item.title;
    const size=ch?ch.cards.length:item.chapters.length;
    const info=ch?ch.about:item.chapters.map(x=>x.title).slice(0,3).join('、')+'…';
    const status=ch?(p.attempts.length?'独立答对 '+done.size+' / '+size:size+' 个知识点'):size+' 个章节';
    return `<a class="chapter-tile${current?' recent':''}" href="${id}">
     <div class="tile-label"><span>${label}</span>${current?'<span>上次学习</span>':''}</div>
     <h2>${title}</h2><p>${info}</p>
     <div class="tile-foot"><span>${status}</span>${ch?'<progress aria-label="独立答对" max="'+size+'" value="'+done.size+'"></progress>':''}<span class="arrow">↗</span></div></a>`;
  }).join('');
  const total=library?'':book.chapters.reduce((n,x)=>n+x.cards.length,0);
  el('main').innerHTML=`<section class="course-head"><div class="course-intro">
    <span class="eyebrow">${library?'课程目录':count+' 个章节　 /　 '+total+' 个知识点'}</span>
    <h1>${heading}</h1><p>${intro}</p>
    ${start?'<a class="btn primary" href="#study/'+start+'">'+(resume?'继续学习 · '+CARDS.find(x=>x.id===last).title:'开始学习')+'　→</a>':''}
    </div>
    <svg viewBox="0 0 410 210" fill="none" aria-hidden="true">
      <defs><linearGradient id="wash" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#69b59b" stop-opacity=".38"/><stop offset="1" stop-color="#69b59b" stop-opacity=".04"/></linearGradient></defs>
      <g stroke="#bcdace" stroke-width="1"><path d="M37 33H382M37 80H382M37 127H382M37 174H382M37 22V174M123 22V174M209 22V174M295 22V174M381 22V174" stroke-dasharray="3 5"/></g>
      <path d="M37 33C115 33 169 39 209 56S265 83 285 115S345 171 381 174H37Z" fill="url(#wash)"/>
      <path d="M37 33C115 33 169 39 209 56S265 83 285 115S345 171 381 174" stroke="#08705c" stroke-width="3"/>
      <path d="M37 174H381M37 174V22" stroke="#72a396"/>
      <path d="M209 174V56" stroke="#b46b22" stroke-width="1.5" stroke-dasharray="4 4"/>
      <circle cx="209" cy="56" r="6" fill="#d98b35" stroke="white" stroke-width="2"/>
      <g fill="#376f63" font-family="Georgia,serif" font-size="15"><text x="18" y="39">1</text><text x="18" y="179">0</text><text x="203" y="196">x</text><text x="265" y="53" font-style="italic">S(x)</text></g>
    </svg></section><div class="catalog-title"><h2>${library?'选择课程':'章节目录'}</h2><span>${library?'': '可按任意顺序学习'}</span></div>
    <div class="chapter-grid">${tiles}</div>`;
  window.scrollTo(0,0);
}
function openRoute(){
  const [view,id]=location.hash.slice(1).split('/');
  if(view==='courses')return catalog(null);
  if(view==='course')return catalog(courses.find(x=>x.id===id)||courses[0]);
  const found=chapterOf(id);
  if(!found||!Object.hasOwn(names,view))return catalog(courses[0]);
  if(found.ch!==chapter)enter(found.book,found.ch);
  if(active!==id)choose(id,view,true);
  else {save();render(view)}
}

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eq=(s,d=false)=>(d?'<div class="eq">':'')+katex.renderToString(s.trim(),{displayMode:d,throwOnError:false,strict:'ignore',trust:false,maxExpand:400,maxSize:10})+(d?'</div>':'');
function fmt(s){
 return String(s).split(/(\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/g).map(t=>t.startsWith('$$')&&t.endsWith('$$')?eq(t.slice(2,-2),true):t.startsWith('$')&&t.endsWith('$')&&t.length>2?eq(t.slice(1,-1)):esc(t).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>')).join('');
}
const btn=(label,action,cls='btn')=>'<button class="'+cls+'" onclick="'+action+'">'+label+'</button>';
const go=(id,tab='study')=>"choose('"+id+"','"+tab+"')";
const jumps=ids=>ids.map(id=>btn(esc(card(id).title),go(id),'chip')).join(' ');
const evidence=c=>localBook?sourceLink(c):btn('查看「'+short[all.indexOf(c.id)]+'」',go(c.id),'ref');
function record(id){let a=state.attempts.filter(x=>x.id===id);return {a,last:a.at(-1),streak:a.length-a.map(x=>x.ok&&!x.hint).lastIndexOf(false)-1}}
function due(id){let {last,streak}=record(id);return !last||!streak||Date.now()>=last.time+86400000*[0,1,3,7,14][Math.min(4,streak)]}
function rank(q){
 if (!q.trim())return [];
 const more=chapter.searchTerms||{};
 q=q.trim().replace(/\$/g,'');
 return topics.map(c=>{
  let best=0;
  for(let k of [...c.aliases,c.title,c.id,ONTOLOGY.concepts[c.id].english,...(ONTOLOGY.concepts[c.id].terms||[]),...(more[c.id]||[])]){
   let math=/[_(){}\\]/.test(k),a=math?q:q.toLowerCase(),b=math?k:k.toLowerCase();
   if(a===b)best=Math.max(best,80+b.length);
   else if(a.includes(b))best=Math.max(best,10+b.length+(math?3:0));
   else if(a.length>=2&&b.includes(a))best=Math.max(best,3);
  }
  return {c,best}
 }).filter(r=>r.best>0).sort((a,b)=>b.best-a.best).map(r=>r.c)
}
function sidebar(){
 let count=all.filter(i=>record(i).streak>0).length;
 el('rail').innerHTML='<small class="phone">第 '+pad(chapter.number)+' 章 · '+chapter.title+'</small><select class="phone" aria-label="切换知识点" onchange="choose(this.value)">'+topics.map((c,i)=>'<option value="'+c.id+'" '+(active===c.id?'selected':'')+'>'+(i+1)+'　'+c.title+'</option>').join('')+'</select><div><small>CHAPTER　'+pad(chapter.number)+'</small><h3>'+chapter.title+'</h3><div class="meter">'+all.map(id=>'<i class="'+(record(id).streak?'pass':record(id).last?'weak':'')+'"></i>').join('')+'</div><div class="muted">独立答对 '+count+' / '+all.length+' 个知识点</div><input type="search" id="lookup" aria-label="搜索知识点" placeholder="搜索本章概念或符号" class="search" oninput="filterTopics(this.value)"><div id="links"></div></div>';
 filterTopics('');
}
function filterTopics(q){
 const show=q?rank(q):topics;
 el('links').innerHTML=show.map(c=>{let i=all.indexOf(c.id);return btn('<span>'+String(i+1).padStart(2,'0')+'</span>'+short[i]+(record(c.id).last?record(c.id).streak?'<i>✓</i>':'<i class="weak">↻</i>':''),go(c.id),'sidebtn '+(active===c.id?'on':''))}).join('')||'<p class="sub">没有匹配的卡片。请换一个关键词。</p>'
}
function choose(id,to='study',fromRoute=false){
 if(!card(id))return;

 active=id;state.last=id;save();topic=id;guided=false;selected=new Set([id]);handout='';chatLog=[];mode='tutor';
 if(localBook)setSource(id);
 if(to==='quiz'&&!fromRoute){start([id]);return}
 render(to)
}
function render(to=tab,reset=true){
 if(!localBook&&(to!=='chat'||mode!=='deepseek'))stopTutor();
 tab=to;
 el('frame').className='frame';
 el('back').href='#course/'+course.id;
 el('back').textContent='← 章节目录';
 const hash='#'+tab+'/'+active;
 if(location.hash!==hash) history[location.hash?'pushState':'replaceState'](null,'',hash);
 document.title=(tab==='study'?card(active).title:names[tab])+' · '+chapter.title+' · '+course.title;
 el('tabs').innerHTML=Object.entries(names).map(([k,v])=>btn(v,"render('"+k+"')",tab===k?'on':'')).join('');
 sidebar();const c=card(active);
 el('main').innerHTML=({study:studyView,path:pathView,chat:chatView,lesson:lessonView,quiz:quizView,bank:bankView,review:reviewView,source:localBook?sourceView:null})[tab](c);
 if(tab==='study'&&['udd','balducci','cfm'].includes(c.id))plot();
 if(tab==='chat'){let box=el('thread');box.scrollTop=box.scrollHeight}
 if(reset)window.scrollTo(0,0);
 el('tabs').querySelector('.on')?.setAttribute('aria-current','page')
}
function bankView(){
 const items=BANK.filter(q=>all.includes(q.topic));
 const options=topics.filter(c=>items.some(q=>q.topic===c.id))
   .map(c=>'<option value="'+esc(c.id)+'">'+esc(c.title)+'</option>').join('');
 return '<div class="topline"><span class="over">第 '+pad(chapter.number)+' 章　/　'+items.length+' 道思考题</span>'+
   btn('随堂测验 →',"render('quiz')",'ref')+'</div><h1>章节题库</h1>'+
   '<div class="panel bank-filter"><input type="search" id="bankSearch" aria-label="查题号或关键词" placeholder="题号或关键词" oninput="filterBank()">'+
   '<select id="bankTopic" aria-label="筛选知识点" onchange="filterBank()"><option value="">全部知识点</option>'+options+'</select>'+
   '<select id="bankLevel" aria-label="筛选难度" onchange="filterBank()"><option value="">全部难度</option><option>基础</option><option>进阶</option><option>挑战</option></select></div>'+
   '<div class="stack" id="bankList" aria-live="polite">'+bankRows(items)+'</div>'
}
function filterBank(){
 const find=el('bankSearch').value.trim().toLowerCase(),id=el('bankTopic').value,level=el('bankLevel').value;
 el('bankList').innerHTML=bankRows(BANK.filter(q=>all.includes(q.topic)&&(!id||id===q.topic)&&
   (!level||level===q.level)&&[q.id,q.question,q.kind,card(q.topic).title].join(' ').toLowerCase().includes(find)))
}
function bankRows(items){
 const online=!localBook&&canAskTutor;
 return items.map(q=>'<article class="panel bank-item"><div class="topline"><span class="over">'+esc(q.id)+'　'+esc(card(q.topic).title)+
   '</span><span class="sub">'+esc(q.kind)+' · '+esc(q.level)+'</span></div><p>'+fmt(q.question)+'</p><div class="actions">'+
   (online||localBook?btn(online?'带入 DeepSeek':'带入对话',"prepareQuestion('"+q.id+"')",'btn primary'):'')+
   btn('练同一知识点',go(q.topic,'quiz'))+btn('查看知识卡',go(q.topic),'ref')+'</div></article>').join('')||
   '<p class="note">本章没有匹配的题目。试试其他题号、难度或知识点。</p>'
}
async function prepareQuestion(id){
 const q=BANK.find(item=>item.id===id);
 if(!q||!card(q.topic)||(!localBook&&!canAskTutor))return;
 choose(q.topic,'chat');
 if(!localBook)await switchMode('deepseek');
 if(tab!=='chat'||topic!==q.topic||(!localBook&&(!tutorReady||mode!=='deepseek')))return;
 const input=el('ask');
 if(input&&!input.value){input.value=q.question;input.focus()}
}

function conceptDetails(c){
 const {concepts,variables,units}=ONTOLOGY;
 const info=concepts[c.id],calc=info.calculator;
 const derivations=ONTOLOGY.derivations.flatMap(({pair,steps})=>{
  const id=pair.find(key=>key!==c.id);
  if(!pair.includes(c.id)||!info.related.includes(id))return [];
  const other=CARDS.find(d=>d.id===id);
  return ['<details class="bridge"><summary>联系「'+esc(other.title)+'」推导</summary><ol>'+
   steps.map(step=>'<li>'+fmt(step)+'</li>').join('')+'</ol></details>'];
 });
 const links=info.related.map(id=>{
  const other=CARDS.find(d=>d.id===id);
  return '<a class="chip" href="#study/'+id+'">第 '+(other.chapter||1)+' 章 · '+esc(other.title)+'</a>';
 });
 return '<details class="panel" id="concept"><summary>符号、单位与适用条件</summary>'+
  '<p class="sub">'+esc(info.english)+' · '+esc(units[info.unit])+'</p>'+
  '<p><b>适用条件　</b>'+esc(info.condition)+'</p><p><b>时点　</b>'+esc(info.timeline)+'</p>'+
  '<p><b>边界　</b>'+esc(info.boundary)+'</p>'+
  (calc?'<p><b>程序核算　</b>结果以'+esc(units[calc.unit])+'表示'+(calc.years?'，支持 '+calc.years.join(' 至 ')+' 年期':'')+'。</p>':'')+
  '<dl>'+info.variables.map(id=>{
    const v=variables[id];
    return '<dt>'+eq(v.symbol)+'　'+esc(v.name)+' · '+esc(units[v.unit])+'</dt><dd class="sub">'+esc(v.domain)+'</dd>';
  }).join('')+'</dl><div class="actions"><b class="sub">跨章关联</b>'+links.join(' ')+'</div>'+derivations.join('')+'</details>';
}
function studyView(c){
 let lab=['udd','balducci','cfm'].includes(c.id);
 return '<div class="topline"><span class="over">知识点　'+String(all.indexOf(c.id)+1).padStart(2,'0')+' / '+all.length+'</span>'+btn('学习路线 →',"render('path')",'ref')+'</div><h1>'+c.title+'</h1><div class="stack"><p class="lead">'+fmt(c.idea)+'</p>'+
 '<div class="tools quick">'+btn('练一道题',go(c.id,'quiz'),'btn primary')+btn('看推导',"el('derivation').scrollIntoView({behavior:'smooth'})")+btn('互动导学',go(c.id,'chat'))+(localBook?sourceLink(c):'')+(lab?btn('从第一课开始',go('survival'),'ref'):'')+'</div>'+
 (lab?labView():c.id===all[0]&&course.id==='life'?chapterLab(chapter.number):'')+
 '<div class="panel" id="derivation"><h2>从定义到公式</h2><div class="formula">'+eq(c.formula,true)+'</div><p>'+fmt(c.proof)+'</p></div>'+conceptDetails(c)+
 '<div class="pair"><div class="panel"><h2>算一遍</h2>'+fmt(c.example)+'</div><div class="panel"><h2>容易混淆的地方</h2>'+fmt(c.pitfall)+'</div></div>'+
 '<div class="panel"><h2>换你来讲</h2>'+fmt(c.ask)+'<div class="actions">'+btn('我来回答','teachBack()','btn primary')+'</div><details style="margin-top:12px"><summary>核对思路</summary><p>'+fmt(c.answer)+'</p></details></div>'+
 '<div class="panel"><h2>概念关系</h2><div class="row"><b class="sub">先修</b>'+(jumps(c.needs)||'本章起点')+'</div><div class="actions"><b class="sub">后续</b>'+(jumps(c.next)||'已到这条学习路径的末端')+'</div></div>'+stepper(c)

}
function stepper(c){
 const i=all.indexOf(c.id);
 return '<div class="topline"><div>'+(i?btn('← '+short[i-1],go(all[i-1])):'')+'</div>'+
 (i<all.length-1?btn('下一课 · '+short[i+1]+' →',go(all[i+1]),'btn primary'):btn('开始全章测验','start(all)','btn primary'))+'</div></div>';
}
function labView(){return '<section class="lab"><div class="topline labtop"><h2>同一张生命表，年内走势一样吗？</h2><div class="seg">'+btn('生存概率','metric=0;plot()',metric?'':'on')+btn('死亡力','metric=1;plot()',metric?'on':'')+'</div></div><div class="labgrid"><div><div id="plot"></div><div id="legend" class="legend"></div></div><div class="control"><label for="q">年度死亡概率 <strong id="qVal"></strong></label><input id="q" type="range" min="1" max="80" value="'+Math.round(labQ*100)+'" oninput="labQ=this.value/100;plot()"><label for="t">已过时间 <strong id="tVal"></strong></label><input id="t" type="range" min="0" max="100" value="'+Math.round(labT*100)+'" oninput="labT=this.value/100;plot()"><div class="topline" style="margin:0"><button class="ref" onclick="labQ=.36;labT=.5;el(\'t\').value=50;el(\'q\').value=36;plot()">恢复算例</button><span class="sub">拖动滑块试试</span></div></div></div><div class="labfoot" id="finding"></div></section>'}
function curves(q,t,mu){const p=1-q;return mu?[q/(1-t*q),-Math.log(p),q/(p+t*q)]:[1-t*q,p**t,p/(p+t*q)]}
function plot(){
 const q=labQ,t=labT,lo=metric?0:1-q*1.06,hi=metric?q/(1-q)*1.06:1+q*.04;
 const col=['#087563','#3a62ba','#c45e26'],labels=['UDD','常数死亡力','Balducci'];
 const X=v=>50+420*v,Y=v=>20+178*(hi-v)/(hi-lo);
 el('qVal').textContent=Math.round(q*100)+'%';el('tVal').textContent=t.toFixed(2)+' 年';
 document.querySelectorAll('.seg button').forEach((b,i)=>b.classList.toggle('on',i===metric));
 let svg='<svg viewBox="0 0 500 242" role="img" aria-label="三种分数年龄模型在一年内的'+(metric?'死亡力':'生存概率')+'曲线">';
 for(let i=0;i<=4;i++){let v=metric?q/(1-q)*i/4:1-q*i/4;
 svg+='<path d="M50 '+Y(v)+'H470" stroke="#d8e5e1" stroke-dasharray="3 4"/><text text-anchor="end" x="44" y="'+(Y(v)+4)+'" fill="#526d6b">'+v.toFixed(q<.05?3:2)+'</text><text x="'+X(i/4)+'" y="222" text-anchor="middle" fill="#526d6b">'+['0','0.25','0.5','0.75','1 年'][i]+'</text>'}
 svg+='<path d="M'+X(t)+' 14V201" stroke="#536560" stroke-dasharray="4 4"/>';
 let vs=curves(q,t,metric);
 for(let k=0;k<3;k++){let pts=[];for(let i=0;i<=100;i++)pts.push(X(i/100)+','+Y(curves(q,i/100,metric)[k]));
 svg+='<polyline points="'+pts.join(' ')+'" stroke="'+col[k]+'" fill="none" stroke-width="2.8" stroke-dasharray="'+['none','8 3','3 3'][k]+'"/><circle cx="'+X(t)+'" cy="'+Y(vs[k])+'" r="5.2" stroke="white" stroke-width="2" fill="'+col[k]+'"/>'}
 el('plot').innerHTML=svg+'</svg>';
 el('legend').innerHTML=labels.map((l,i)=>'<button style="color:'+col[i]+'" onclick="'+go(['udd','cfm','balducci'][i])+'">'+l+'<b>'+vs[i].toFixed(5)+'</b></button>').join('');
 el('finding').textContent=metric?'年内，UDD 的死亡力递增，常数死亡力保持不变，Balducci 的死亡力递减。单位为每年，右端点按左极限显示。':t===0||t===1?'在整数年龄处，三个模型都要匹配生命表。把时间移到年中再比较。':'此时 UDD 与 Balducci 的生存概率相差 '+((vs[0]-vs[2])*100).toFixed(3)+' 个百分点。试着调低年度死亡概率，观察差距如何变化。'
}

const labs = {
  4: ['保额相同，谁能领到这笔钱？','一年期，保险金额 1,000 元，年有效利率 5%，均在年末给付。','年度死亡率',1,50,10,'%', ['死亡给付现值','生存给付现值','两全给付现值'],
    x=>[10*x,1000-10*x,1000].map(y=>y/1.05),'死亡与生存两条路径互斥且覆盖所有情况。两全险的现值为什么保持不变？'],
  5: ['第一笔提前一年，差多少？','每次给付 100 元，年生存概率恒为 95%，年有效利率 5%。仅生存时领取。','给付年限',1,30,10,' 年',['期初年金现值','期末年金现值','两者之差'],
    n=>{const r=.95/1.05,a=100*(1-r**n)/(1-r);return [a,r*a,a*(1-r)]},'中间各次给付重合。两组现值之差恰好等于首笔减去末笔的精算现值。'],
  8: ['缩短缴费期，年保费怎样变？','给付精算现值固定为 3,000 元。年初生存时缴费，逐年生存概率 98%，年有效利率 4%。','最长缴费期',1,30,10,' 年',['缴费年金因子','年净保费','保费期望现值'],
    n=>{const r=.98/1.04,a=(1-r**n)/(1-r);return [a,3000/a,3000]},'把缴费期调到一年，观察年净保费与趸缴保费的关系。'],
  9: ['每收一笔保费，要扣多少费用？','年净保费 200 元，每期另有固定费用 20 元，比例费用以毛保费为基数。','比例费用率',0,40,10,'%',['年毛保费','比例费用','扣费后净额'],
    x=>{const g=220/(1-x/100);return [g,g*x/100,200]},'毛保费扣掉比例费用和固定费用，必须恰好留下 200 元。'],
  10: ['死亡率如何改变年末分摊？','期初准备金 300 元，当期缴费 50 元，年利率 4%，死亡年末付 1,000 元。','年度死亡率',1,30,5,'%',['年末可用资金','预期赔款','生存者人均准备金'],
    x=>[364,10*x,(364-10*x)/(1-x/100)],'从年末资金扣除预期赔款后，余额只在生存保单间分摊。'],
  11: ['新旧保费差能解释多少准备金？','剩余缴费年金因子为 8，原合同每年缴 50 元。改变同等剩余保障的新合同年保费。','新合同年保费',50,120,75,' 元',['未来给付现值','原保费现值','净准备金'],
    x=>[8*x,400,8*(x-50)],'当新、旧保费相同，未来保费恰好覆盖给付。试着找到这个位置。'],
  12: ['准备金是在增加还是减少？','当前准备金 200 元，死亡给付 1,000 元，利息力 3%，每年连续收取 18 元。下列单位均为元/年。','当前死亡力',0,6,1,'% / 年',['利息与保费','死亡风险成本','瞬时变化率'],
    x=>[24,8*x,24-8*x],'当死亡风险成本等于利息与保费之和，准备金的瞬时变化率为零。']
};
function readings(x) {
  const [,,,,,,,labels,values]=labs[chapter.number];
  return values(x).map((y,i)=>'<span>'+labels[i]+'<b>'+y.toFixed(2)+'</b></span>').join('');
}
function chapterLab(n){
  if(!labs[n])return '';
  const [title,intro,label,min,max,x,unit,,,note]=labs[n];
  return `<section class="panel workbench"><h2>${title}</h2><p class="sub">${intro}</p>
  <div class="control"><label for="inputLab">${label}<strong id="labValue">${x}${unit}</strong></label>
  <input id="inputLab" type="range" min="${min}" max="${max}" value="${x}" oninput="el('labValue').textContent=this.value+labs[chapter.number][6];el('resultsLab').innerHTML=readings(+this.value)"></div>
  <div class="readouts" id="resultsLab" aria-live="polite">${readings(x)}</div><p class="sub">${note}</p></section>`;
}
