'use strict';
const $=s=>document.querySelector(s), el=id=>document.getElementById(id);
const names={study:'知识卡',path:'学习路线',chat:'互动导学',lesson:'生成讲义',quiz:'随堂测验',review:'学习记录'};
const all=CARDS.map(c=>c.id), card=id=>CARDS.find(c=>c.id===id);
const short=['生存函数','死亡力','寿命的矩','四种死亡力模型','余寿的条件分布','延期死亡','余寿递推','生存群','生命表与人年','中心死亡率','死亡均匀分布','常数死亡力','Balducci 假设','选择与终极表'];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eq=(s,d=false)=>(d?'<div class="eq">':'')+katex.renderToString(s.trim(),{displayMode:d,throwOnError:false,strict:'ignore',trust:false,maxExpand:400,maxSize:10})+(d?'</div>':'');
function fmt(s){
 return String(s).split(/(\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/g).map(t=>t.startsWith('$$')&&t.endsWith('$$')?eq(t.slice(2,-2),true):t.startsWith('$')&&t.endsWith('$')&&t.length>2?eq(t.slice(1,-1)):esc(t).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>')).join('');
}
const btn=(label,action,cls='btn')=>'<button class="'+cls+'" onclick="'+action+'">'+label+'</button>';
const go=(id,tab='study')=>"choose('"+id+"','"+tab+"')";
const jumps=ids=>ids.map(id=>btn(esc(card(id).title),go(id),'chip')).join(' ');
const evidence=c=>btn('查看「'+short[all.indexOf(c.id)]+'」',go(c.id),'ref');
const statskey='actuarial-classroom.life01.v1', empty=()=>({attempts:[],last:'udd'});let state=empty(),persist=true;
try{state=JSON.parse(localStorage.getItem(statskey))||empty();if(!Array.isArray(state.attempts))state=empty();
 state.attempts=state.attempts.filter(x=>x&&all.includes(x.id)&&Number.isFinite(x.time)&&typeof x.ok==='boolean')}catch{persist=false}
const save=()=>{try{localStorage.setItem(statskey,JSON.stringify(state))}catch{persist=false}};
let active=card(state.last)?state.last:'udd',tab='study';
let labQ=0.36, labT=0.5, metric=0, queue=[],idx=0,done=[],exam=null,picked=null,seed=0,hinted=false;
let selected=new Set([active]),teacher=false,handout='',chatLog=[],topic=active,mode='tutor',guided=false;
function record(id){let a=state.attempts.filter(x=>x.id===id);return {a,last:a.at(-1),streak:a.length-a.map(x=>x.ok&&!x.hint).lastIndexOf(false)-1}}
function due(id){let {last,streak}=record(id);return !last||!streak||Date.now()>=last.time+86400000*[0,1,3,7,14][Math.min(4,streak)]}
function rank(q){
 if (!q.trim())return [];
 const more={conditional:['生存概率','剩余寿命','死亡概率'],deferred:['延期','递延','延迟','延后','年后死亡'],force:['死亡强度','危险率','死亡密度','死亡率和死亡力'],rate:['中心死率','中心率'],balducci:['三种','插值比较','分数年龄假设','两种假设'],expectation:['完全余寿','递推'],table:['人年数'],udd:['均匀分布假设','均匀死亡','死亡均匀'],survival:['分布函数','密度函数']};
 q=q.trim().replace(/\$/g,'');
 return CARDS.map(c=>{
  let best=0;
  for(let k of [...c.aliases,c.title,c.id,...(more[c.id]||[])]){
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
 el('rail').innerHTML='<select class="phone" aria-label="切换知识点" onchange="choose(this.value)">'+CARDS.map((c,i)=>'<option value="'+c.id+'" '+(active===c.id?'selected':'')+'>'+(i+1)+'　'+c.title+'</option>').join('')+'</select><div><small>CHAPTER　01</small><h3>单生命生存模型</h3><div class="meter">'+all.map(id=>'<i class="'+(record(id).streak?'pass':record(id).last?'weak':'')+'"></i>').join('')+'</div><div class="muted">独立答对 '+count+' / 14 个知识点</div><input type="search" id="lookup" aria-label="搜索知识点" placeholder="搜索概念或符号，如 m_x" class="search" oninput="filterTopics(this.value)"><div id="links"></div></div>';
 filterTopics('');
}
function filterTopics(q){
 const show=q?rank(q):CARDS;
 el('links').innerHTML=show.map(c=>{let i=all.indexOf(c.id);return btn('<span>'+String(i+1).padStart(2,'0')+'</span>'+short[i]+(record(c.id).last?record(c.id).streak?'<i>✓</i>':'<i class="weak">↻</i>':''),go(c.id),'sidebtn '+(active===c.id?'on':''))}).join('')||'<p class="sub">没有匹配的卡片。请换一个关键词。</p>'
}
function choose(id,to='study'){
 if(!card(id))return;

 active=id;state.last=id;save();topic=id;guided=false;selected=new Set([id]);handout='';chatLog=[];mode='tutor';
 if(to==='quiz'){start([id]);return}
 render(to)
}
function render(to=tab,reset=true){
 if(to!=='chat'||mode!=='deepseek')stopTutor();
 tab=to;
 const hash='#'+tab+'/'+active;
 if(location.hash!==hash) history[location.hash?'pushState':'replaceState'](null,'',hash);
 document.title=(tab==='study'?card(active).title:names[tab])+' · 寿险精算课堂';
 el('tabs').innerHTML=Object.entries(names).map(([k,v])=>btn(v,"render('"+k+"')",tab===k?'on':'')).join('');
 sidebar();const c=card(active);
 el('main').innerHTML=({study:studyView,path:pathView,chat:chatView,lesson:lessonView,quiz:quizView,review:reviewView})[tab](c);
 if(tab==='study'&&el('plot'))plot();
 if(tab==='chat'){let box=el('thread');box.scrollTop=box.scrollHeight}
 if(reset)window.scrollTo(0,0);
 el('tabs').querySelector('.on')?.setAttribute('aria-current','page')
}
function studyView(c){
 let lab=['udd','balducci','cfm'].includes(c.id);
 return '<div class="topline"><span class="over">知识点　'+String(all.indexOf(c.id)+1).padStart(2,'0')+' / 14</span>'+btn('学习路线 →',"render('path')",'ref')+'</div><h1>'+c.title+'</h1><div class="stack"><p class="lead">'+fmt(c.idea)+'</p>'+
 '<div class="tools quick">'+btn('练一道题',go(c.id,'quiz'),'btn primary')+btn('看推导',"el('derivation').scrollIntoView({behavior:'smooth'})")+btn('互动导学',go(c.id,'chat'))+(lab?btn('从第一课开始',go('survival'),'ref'):'')+'</div>'+
 (lab?labView():'')+
 '<div class="panel" id="derivation"><h2>从定义到公式</h2><div class="formula">'+eq(c.formula,true)+'</div><p>'+fmt(c.proof)+'</p></div>'+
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
