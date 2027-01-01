'use strict';

// Local answers and practice records never enter the online conversation.
const canAskTutor=location.origin==='https://classroom.aiactuary.cn'&&
  typeof fetch==='function'&&typeof AbortController==='function';
let tutorRequest=null, tutorReady=false, tutorNotice='';

function chatView() {
  const c=card(topic);
  const heading='<div class="topline"><span class="over">'+esc(c.title)+'</span>'+evidence(c)+'</div>'+
    '<h1>互动导学</h1><div class="row guide-modes">'+
    btn('查知识卡',"switchMode('tutor')",'btn '+(mode==='tutor'?'primary':''))+
    btn('换我来讲',"switchMode('coach')",'btn '+(mode==='coach'?'primary':''))+
    (canAskTutor?btn('问 DeepSeek',"switchMode('deepseek')",'btn '+(mode==='deepseek'?'primary':'')):'')+
    btn('清空对话',"switchMode(mode)",'ref')+'</div>';
  if(mode==='deepseek'&&canAskTutor)return heading+tutorView(c);
  const entries = chatLog.map(m => {
    const refs=m.ids?.map(id=>evidence(card(id))).join('　')||'';
    const foot=refs?'<div class="evidence">'+esc(m.label)+'　'+refs+'</div>':'';
    return '<div class="bubble '+(m.role==='user'?'user':'')+'">'+fmt(m.text)+foot+'</div>';
  });
  const initial=mode==='tutor'?'想从哪里开始？你可以输入一个概念，或选择下方的学习方式。':c.ask;
  const controls=['概念与公式','看推导','给个例子','常见错误','考考我','看参考答案'];
  if(lifeCourse&&['udd','cfm','balducci'].includes(c.id)) controls.unshift('比较三种假设');
  return heading+
    '<p class="sub" style="margin:12px 0">本地导学根据关键词查找本章的知识卡。自由回答可与参考思路对照，系统只给选择题打分。</p>'+
    '<div class="chat stack" id="thread" role="log">'+
    (entries.join('')||'<div class="bubble">'+fmt(initial)+'</div>')+'</div>'+
    '<form class="composer" id="guideForm"><input type="text" id="ask" aria-label="输入概念或你的解释" placeholder="'+
    (guided?'用自己的话说说看…':'试试输入「'+short[0]+'」')+'" required autocomplete="off" maxlength="500">'+
    '<button class="btn primary">发送 ↑</button></form><div class="actions">'+
    controls.map(t=>btn(t,"submitQuestion('"+t+"')",'chip')).join('')+
    btn('练一道题','start([topic])','chip')+'</div>';
}
function teachBack(){topic=active;switchMode('coach')}
function switchMode(m){
  if(m==='deepseek'&&!canAskTutor)return;
  stopTutor();
  mode=m;chatLog=[];guided=m==='coach';
  if(mode==='deepseek'&&!tutorReady)return requestTutor();
  render('chat')
}
function submitQuestion(value){
  if(mode==='deepseek')return;
  const q=value.trim();
  if(!q)return;
  const compare=lifeCourse&&card('udd')&&/三种|分数年龄比较/.test(q);
  const key=/^(概念与公式|看推导|给个例子|常见错误|考考我|看参考答案)$/;
  const response=guided&&!key.test(q)&&!compare;
  const hits=response||key.test(q)?[]:rank(q);
  const terms=compare?['udd','cfm','balducci'].map(card):hits.slice(0,3);
  const c=terms[0]||card(topic);
  topic=c.id;
  let body='',ids=[c.id];
  guided=false;
  if(compare||(/比较|区别/.test(q)&&terms.length>1)){
    ids=terms.map(x=>x.id);
    body=terms.map(x=>x.title+'\n'+(compare?x.example:x.idea)).join('\n\n');
  }else if(response||/参考答案|看答案|揭晓/.test(q)){
    body=c.ask+'\n\n**参考思路**\n'+c.answer+'\n\n**再检查一下**\n'+c.pitfall;
  }else if(/考考我|出题|练习/.test(q)){
    guided=true;body=c.ask;
  }else if(/易错|常见错误|误区|提示/.test(q))body=c.pitfall;
  else if(/例子|举例|算例|例题/.test(q))body=c.example;
  else if(/为什么|证明|推导|怎么来/.test(q))body=c.proof;
  else if(terms.length||/公式|定义|概念/.test(q))body=c.title+'\n'+c.idea+'\n$$'+c.formula+'$$';
  else {body='暂时匹配不到本章知识点。试试「'+short[0]+'」，或用下方按钮继续学习当前概念。';ids=[]}
  chatLog.push({role:'user',text:q},{role:'assistant',text:body,ids:ids.length?ids:null,label:'知识卡'});
  chatLog=chatLog.slice(-24);
  render('chat',false);
  el('ask').focus({preventScroll:true});
}
function tutorAnswer(s){
  // The same escaping and untrusted KaTeX settings as the knowledge cards.
  try{
    const text=s.replace(/\\\[([\s\S]+?)\\\]/g,(_,m)=>'$$'+m+'$$')
                .replace(/\\\((.+?)\\\)/g,(_,m)=>'$'+m+'$');
    const html=fmt(text.replace(/\$\$[\s\S]*?\$\$|\$[^$\n]+\$/g,math=>{
      // KaTeX treats doubled command prefixes as line breaks. Preserve real rows.
      if(!/\\begin\s*\{|\\(?:aligned|matrix|cases)\b/.test(math)){
        math=math.replace(/(?<!\\)\\\\(?=(?:ddot|dot|beta|alpha|delta|mu|sigma|frac|dfrac|sqrt|sum|int|bar|overline|mathrm|operatorname|text)(?![A-Za-z]))/g,'\\');
      }
      return math.replace(/([$\s=+({,-]|\{\})_(\d+\.\d+)(?=\s*[pq]_)/g,'$1_{$2}');
    }));
    return html.includes('class="katex-error"')?
      '<p class="sub" role="status">部分公式未能排版，请核对标出的公式原文。</p>'+html:html;
  }catch{return esc(s).replace(/\n/g,'<br>')}
}
function tutorLabel(m){
  if(m.review==='restricted')return '超出本卡讲解范围 · 未调用模型';
  if(m.review==='fallback')return m.calculation?'程序已核算 · 课程讲解':'AI 讲解未采用 · 课程资料';
  const source=m.calculation?(m.calculation.explained?'程序已核算 · DeepSeek 讲解':'程序已核算 · 暂无讲解'):'DeepSeek · 未经程序核算';
  return source+(m.review==='corrected'?' · 已修正并复审':m.review==='passed'?' · 已审查':'');
}
function tutorView(c){
  const q=tutorRequest?.question;
  const prompts=chatLog.length?['这一步为什么成立？','换一组数字试试','给我一道变式题']:
    ['用生活中的例子解释','一步步推导这个公式','出道题，先别给答案'];
  const entries=chatLog.map(m=>m.role==='user'?
    '<div class="bubble user">'+esc(m.text)+'</div>':
    '<div class="bubble"><strong class="tutor-label">'+
    tutorLabel(m)+
    '</strong>'+tutorAnswer(m.text)+
    '<div class="evidence">对照知识卡　'+evidence(c)+'</div></div>').join('');
  const intro='<div class="bubble"><strong class="tutor-label">本节提问</strong>'+
    fmt(c.ask)+'<p class="sub">可以先说说你的思路，也可以请助教换个例子。</p></div>';
  const busy=tutorRequest?'<div role="status" class="sub">'+
    (q?'正在生成并独立审查讲解，必要时会修正一次…':'正在检查助教服务…')+'</div>':'';
  const error=tutorNotice?'<div role="alert" class="note">'+esc(tutorNotice)+'　'+
    btn('回到本地导学',"switchMode('tutor')",'ref')+'</div>':'';
  const controls=tutorRequest?btn('取消等待','cancelTutor()','btn'):
    !tutorReady?btn('重新连接','requestTutor()','btn'):
    '<form class="composer" id="tutorForm"><textarea rows="2" id="ask" maxlength="500" required '+
    'aria-label="向 DeepSeek 提问" aria-describedby="tutorInfo" autocomplete="off" placeholder="'+
    (chatLog.length?'继续追问…':'输入问题或解题思路，最多 500 字')+'"></textarea>'+
    '<button class="btn primary">发送提问 ↑</button></form><div class="actions">'+
    prompts.map(t=>btn(t,'draftQuestion(this.textContent)','chip')).join('')+'</div>';
  return '<p class="sub tutor-info" id="tutorInfo">仅讲解本卡及直接关联内容。部分跨章问题附课程推导，审查未通过时保留课程资料。请写明条件和数值。支持的题型由程序计算、验算并给出'+(lifeCourse?'精算':'课程')+'结论。DeepSeek 分别生成和审查讲解，会收到问题、最近两轮对话、知识卡及适用的计算过程与结论。请核对参数，勿填写个人信息。</p>'+
    '<div class="chat stack tutor-thread" id="thread" role="log">'+(entries||intro)+
    (q?'<div class="bubble user">'+esc(q)+'</div>':'')+busy+'</div>'+error+controls;
}
function draftQuestion(text){
  const input=el('ask');
  if(input.value.trim())input.value=(input.value+' '+text).slice(0,500);
  else input.value=text;
  input.focus();
}
function stopTutor(){
  tutorRequest?.controller.abort();
  tutorRequest=null;tutorNotice='';
}
function cancelTutor(){
  const q=tutorRequest?.question;
  stopTutor();
  render('chat',false);
  if(q)el('ask').value=q;
}
async function requestTutor(question=''){
  if(!canAskTutor||mode!=='deepseek'||tutorRequest)return;
  question=question.trim();
  if(question&&(!tutorReady||question.length>500))return;
  const req={controller:new AbortController(),question};
  tutorRequest=req;tutorNotice='';
  const timer=setTimeout(()=>req.controller.abort(),question?100000:6000);
  const options={signal:req.controller.signal,credentials:'omit',mode:'same-origin',referrerPolicy:'same-origin',redirect:'error',cache:'no-store'};
  if(question){
    const history=chatLog.slice(-4).map(({role,text})=>({
      role,content:[...text].slice(0,role==='user'?500:1000).join('')
    }));
    options.method='POST';
    options.headers={'Content-Type':'application/json'};
    options.body=JSON.stringify({topic,question,history,...(lifeCourse?{}:{course:courses[0].id})});
  }
  render('chat',false);
  try{
    const response=await fetch(question?'/api/classroom/ask':'/api/classroom/status',options);
    const data=await response.json();
    if(tutorRequest!==req)return;
    if(!response.ok){
      if(response.status===429)tutorNotice='本次提问已达使用上限，请稍后再试。';
      else if(response.status===422)tutorNotice='计算与验算不一致，未给出结果。请核对题目条件。';
      else if(response.status===400)tutorNotice='请缩短问题或换种说法后重试。';
      else throw new Error();
    }else if(!question){
      tutorReady=data.enabled===true;
      if(!tutorReady)tutorNotice='AI 助教尚未开放，仍可查阅知识卡和练习。';
    }else{
      if(typeof data.answer!=='string'||!data.answer.trim()||data.answer.length>6000)throw new Error();
      chatLog.push({role:'user',text:question},{role:'assistant',text:data.answer,calculation:data.calculation,review:data.review?.status});
      chatLog=chatLog.slice(-24);
    }
  }catch{
    if(tutorRequest!==req)return;
    tutorNotice=req.controller.signal.aborted?'等待超时，请稍后再试。':'暂时无法连接 AI 助教，请稍后重试。';
  }finally{
    clearTimeout(timer);
    if(tutorRequest===req){
      tutorRequest=null;
      render('chat',false);
      if(tutorNotice&&question)el('ask').value=question;
    }
  }
}
document.addEventListener('submit',event=>{
  if(event.target.id==='guideForm'){
    event.preventDefault();
    submitQuestion(el('ask').value);
  }else if(event.target.id==='tutorForm'){
    event.preventDefault();
    const q=el('ask').value.trim();
    if(q)return requestTutor(q);
  }
});


const readingEndpoint='/api/classroom/reading';
let reading;
function stopReading(){
  reading?.request?.abort();
  reading=null;
}
function readingLink(url,label){
  try{
    const source=new URL(url);
    if(!['https:','http:'].includes(source.protocol)||source.username||source.password)return '';
    return '<a class="ref" href="'+esc(source.href)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>';
  }catch{return ''}
}
function readingView(){
  stopReading();
  reading={documents:[], selected:new Set(), history:[], page:0, sort:'course', open:false, enabled:false};
  const chapters=course.chapters.map(ch=>'<option value="'+ch.number+'" '+(ch===chapter?'selected':'')+'>第 '+ch.number+' 章 · '+esc(ch.title)+'</option>');
  return `<section id="readingRoom">
  <div class="reading-layout">
    <div class="reading-library">
      <div class="topline"><div><span class="over">寿险精算</span><h1>课后阅读室</h1></div>
        <button type="button" class="btn" id="readingToggle" aria-controls="readingChat" aria-expanded="false">打开 AI 对话</button></div>
      <div class="bank-filter">
      <input type="search" id="readingSearch" aria-label="搜索资料" placeholder="搜索标题、摘要或关键词">
      <select id="readingChapter" aria-label="筛选章节"><option value="">全部章节</option>${chapters.join('')}</select>
      <select id="readingSource" aria-label="筛选来源"><option value="">全部来源</option></select>
      <select id="readingCategory" aria-label="筛选分类"><option value="">全部分类</option></select>
      <select id="readingSort" aria-label="排序"><option value="course">按章节与阅读顺序</option><option value="title">按标题排序</option><option value="latest">资料日期由近到远</option></select>
    </div>
    <div id="readingStatus" class="reading-status sub" role="status">正在加载资料…</div>
    <div id="readingRows"></div><div id="readingPager" class="topline"></div></div>
    <section id="readingChat" class="panel reading-chat" aria-labelledby="readingChatTitle" hidden>
      <div class="topline"><h2 id="readingChatTitle">AI 阅读助手</h2><button class="btn" type="button" id="readingClose">关闭</button></div>
      <details class="reading-privacy sub"><summary>DeepSeek 使用说明</summary><p>检索到的片段、问题和最近两轮对话会发送给 DeepSeek，请勿填写个人信息。</p></details>
      <div class="reading-mode sub"><strong>寿险精算知识库</strong><span>Agentic 自动检索 · 专家模式</span></div>
      <div id="readingScope" class="reading-scope sub"></div>
      <div id="readingThread" role="log" aria-label="阅读对话"></div>
      <div class="sub" id="readingNotice" role="status"></div>
      <form id="readingForm" class="composer">
        <textarea id="readingQuestion" required rows="2" maxlength="500" aria-label="阅读问题" placeholder="向寿险精算知识库提问"></textarea>
        <button type="submit" class="btn primary" id="readingSend">发送</button>
      </form>
    </section>
  </div></section>`;
}
function readingFiltered(documents,query,chapterNumber,source,category,sort){
  const needle=query.trim().toLowerCase();
  const matches=documents.filter(d=>(!chapterNumber||d.chapters.includes(Number(chapterNumber)))&&
    (!source||d.source===source)&&(!category||d.tags.includes(category))&&
    (!needle||[d.title,d.english,d.summary,d.source,d.guide,...d.keywords,...d.concepts].join(' ').toLowerCase().includes(needle)));
  if(sort==='title')matches.sort((a,b)=>a.title.localeCompare(b.title,'zh'));
  else if(sort==='latest')matches.sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  else {
    const levels=['首读','直连','拓展'];
    const byId=new Map(documents.map(d=>[d.id,d]));
    const level=d=>Math.max(0,levels.indexOf(d.level)+1)||4;
    const group=d=>byId.get(d.group)||d;
    matches.sort((a,b)=>a.chapter-b.chapter||level(group(a))-level(group(b))||
      group(a).id-group(b).id||Number(!!a.answer)-Number(!!b.answer)||a.id-b.id);
  }
  return matches;
}
const readingCategories={Life:'寿险',Pricing:'定价',Reserving:'准备金',Exam:'考试', 'Education / Events':'教育与活动',
  'Data & Analytics':'数据分析','Mortality & Longevity':'死亡率与长寿','Risk & Capital':'风险与资本',
  'Regulation & Standards':'监管与准则','Investment / ALM':'投资与资产负债管理'};
function readingRows(){
  const items=readingFiltered(reading.documents,el('readingSearch').value,el('readingChapter').value,
    el('readingSource').value,el('readingCategory').value,el('readingSort').value);
  const size=10, start=reading.page*size;
  el('readingStatus').textContent=items.length+' 份资料 · 已选 '+reading.selected.size+'/3';
  el('readingRows').innerHTML=items.length?`<div class="reading-list">
    <div class="reading-row reading-heading"><span></span><span>资料</span><span>来源</span><span>资料日期</span><span>操作</span></div>
    ${items.slice(start,start+size).map(d=>`<article class="reading-row">
      <input type="checkbox" aria-label="选择 ${esc(d.title)}" data-reading-id="${d.id}" ${reading.selected.has(d.id)?'checked':''}>
      <div class="reading-description">
        <details><summary>${esc(d.title)}</summary>
        ${d.english?`<p class="sub">${esc(d.english)}</p>`:''}
        ${d.position?`<p class="sub">阅读位置　${esc(d.position)}</p>`:''}
        ${d.guide?`<p>${esc(d.guide)}</p>`:''}</details>
        <div class="reading-tags">${d.chapters.map(n=>'<span>第 '+n+' 章</span>').join('')}
        <span>${esc(readingCategories[d.category]||d.category)}</span><span>${esc(d.kind)}${d.answer?' · 解答':''}</span></div>
        ${d.keywords.length?`<p class="sub reading-keywords"><b>关键词</b>　${esc(d.keywords.join('、'))}</p>`:''}
        <p class="sub reading-summary">${esc(d.summary)}</p>
      </div>
      <span class="sub reading-source">${esc(d.source)}</span>
      <span class="sub reading-date">${esc(d.date||'未标注')}</span>
      <div class="reading-actions">
        ${readingLink(d.url,'原文 ↗')}
        <button type="button" class="btn reading-explain" data-reading-explain="${d.id}" ${reading.enabled?'':'disabled'}>AI 解释</button>
      </div>
    </article>`).join('')}</div>`:'<p class="note">没有匹配的资料，可调整筛选条件。</p>';
  el('readingPager').innerHTML=items.length>size?`<button type="button" class="btn" id="readingPrev" ${start?'':'disabled'}>上一页</button>
    <span class="sub">${start+1}–${Math.min(start+size,items.length)} / ${items.length}</span>
    <button type="button" class="btn" id="readingNext" ${start+size<items.length?'':'disabled'}>下一页</button>`:'';
}
const readingMethods={titles:'标题',summaries:'摘要',sections:'章节',relations:'关系',
  formulas:'公式',tables:'表格',calculation_terms:'计算术语'};
function readingTrace(meta){
  if(!Array.isArray(meta?.tool_trace))return '';
  const names={search_titles:'标题',search_summaries:'摘要',search_sections:'章节',
    trace_relations:'关系',search_formula_cards:'公式',search_structured_tables:'表格',search_calculation_terms:'计算术语'};
  const steps=meta.tool_trace;
  const notice=meta.synthesis_source==='deterministic_fallback'?'<p class="sub">仅显示检索证据，未生成专家解读。</p>':'';
  return notice+'<details class="reading-trace sub"><summary>检索记录 · '+steps.length+' 项工具 · '+
    Number(meta.evidence_count)+' 条证据</summary><div>'+steps.map(step=>
      '<span>'+esc(names[step.tool_name]||step.tool_name)+' '+(step.status==='ok'?Number(step.result_count):'失败')+'</span>'
    ).join('')+'</div></details>';
}
function readingIndicator(ref){
  if(!ref.retrieval_method)return '';
  return '<div class="sub">'+esc(readingMethods[ref.retrieval_method]||'资料')+'检索'+
    (Number.isFinite(ref.keyword_relevance_100)?' · 关键词相关度 '+Math.round(ref.keyword_relevance_100)+'%':'')+'</div>';
}
function readingPanel(){
  const ready=reading.enabled&&!reading.request;
  el('readingChat').hidden=!reading.open;
  el('readingToggle').setAttribute('aria-expanded',String(reading.open));
  el('readingToggle').textContent=reading.open?'收起 AI 对话':'打开 AI 对话';
  const documents=reading.documents.filter(d=>reading.selected.has(d.id));
  el('readingScope').innerHTML=documents.length?`<div class="reading-scope-label">限定已选资料 ${documents.length}/3
    <button class="ref" type="button" data-reading-clear>恢复全库</button></div>
    ${documents.map(d=>`<div class="reading-selected"><span title="${esc(d.title)}">${esc(d.title)}</span>
      <button type="button" class="ref" aria-label="移除 ${esc(d.title)}" data-reading-remove="${d.id}">移除</button></div>`).join('')}`:
    '默认检索整个知识库。可勾选 1–3 份资料限定范围。';
  el('readingSend').disabled=!ready;
  el('readingQuestion').disabled=!ready;
  el('readingQuestion').placeholder=documents.length?'围绕所选资料提问':'向寿险精算知识库提问';
  el('readingNotice').textContent=reading.error||(reading.request?'正在自动检索资料并生成回答…':reading.enabled?'':'AI 对话暂未启用。');
  const thread=el('readingThread');
  if(reading.renderedHistory===reading.history)return;
  reading.renderedHistory=reading.history;
  thread.innerHTML=reading.history.map(turn=>`<div class="bubble ${turn.role==='user'?'user':''}">${tutorAnswer(turn.content)}${readingTrace(turn.metadata)}
    ${(turn.references||[]).map(ref=>`<details class="reading-reference"><summary>${esc(ref.label)}　${esc(ref.title)}</summary>
      ${readingIndicator(ref)}<blockquote>${esc(ref.excerpt)}</blockquote>${readingLink(ref.url,'查阅出处 ↗')}</details>`).join('')}</div>`).join('');
  thread.scrollTop=thread.scrollHeight;
}
function selectReading(id,only){
  const next=only?new Set([id]):new Set(reading.selected);
  if(!only){
    if(next.has(id))next.delete(id);
    else if(next.size<3)next.add(id);
    else {
      reading.error='最多同时选择三份资料。';
      el('readingStatus').textContent=el('readingStatus').textContent.replace(/ · 最多同时选择三份资料。$/,'')+' · '+reading.error;
      readingPanel();return false;
    }
  }
  setReadingSelection(next);
  return true;
}
function setReadingSelection(next){
  if(next.size!==reading.selected.size||[...next].some(item=>!reading.selected.has(item))){
    reading.request?.abort();
    reading.request=null;
    reading.selected=next;
    reading.history=[];
    el('readingQuestion').value='';
  }
  reading.error='';
  for(const input of el('readingRows').querySelectorAll('input[data-reading-id]'))
    input.checked=next.has(Number(input.dataset.readingId));
  el('readingStatus').textContent=el('readingStatus').textContent.replace(/已选 \d\/3.*$/,'已选 '+next.size+'/3');
  readingPanel();
}
async function requestReading(question){
  if(!reading.enabled||reading.request||!question.trim())return;
  const controller=new AbortController();
  reading.request=controller;
  reading.error='';
  readingPanel();
  const history=reading.history.slice(-4).map(({role,content})=>({role,content:content.slice(0,role==='user'?500:3000)}));
  const selection=[...reading.selected];
  const timer=setTimeout(()=>controller.abort(),75000);
  try{
    const res=await fetch(readingEndpoint,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({ids:selection,question:question.trim(),history}),signal:controller.signal});
    const data=await res.json();
    if(reading?.request!==controller)return;
    if(!res.ok){
      reading.error=typeof data.error==='string'?data.error:'无法完成提问，请稍后重试。';
      return;
    }
    if(typeof data.answer!=='string'||!data.answer.trim()||!Array.isArray(data.references))throw new Error();
    const references=data.references.filter(ref=>selection.length?selection.includes(ref.id):reading.documents.some(d=>d.id===ref.id));
    reading.history.push({role:'user',content:question},{role:'assistant',content:data.answer,references,metadata:data.metadata});
    reading.history=reading.history.slice(-24);
    el('readingQuestion').value='';
  }catch{
    if(reading?.request===controller)reading.error=controller.signal.aborted?'等待超时，请稍后重试。':'暂时无法连接 AI 阅读助手。';
  }finally{
    clearTimeout(timer);
    if(reading?.request===controller){
      reading.request=null;
      readingPanel();
      if(reading.open)el('readingQuestion').focus();
    }
  }
}
async function mountReading(){
  const current=reading;
  const show=open=>{
    reading.open=open;readingPanel();
    if(open)el('readingClose').focus();
    else el('readingToggle').focus();
  };
  el('readingToggle').onclick=()=>show(!reading.open);
  el('readingClose').onclick=()=>show(false);
  el('readingScope').onclick=event=>{
    const {readingRemove,readingClear}=event.target.dataset;
    if(readingRemove)selectReading(Number(readingRemove),false);
    else if(readingClear!==undefined)setReadingSelection(new Set());
    else return;
    (el('readingScope').querySelector('button')||el('readingClose')).focus();
  };
  el('readingForm').onsubmit=event=>{event.preventDefault();return requestReading(el('readingQuestion').value)};
  el('readingRows').onchange=event=>{
    const box=event.target;
    if(box.dataset.readingId&&!selectReading(Number(box.dataset.readingId),false))box.checked=false;
  };
  el('readingRows').onclick=event=>{
    const id=Number(event.target.dataset.readingExplain);
    if(!id)return;
    selectReading(id,true);
    show(true);
    el('readingQuestion').value='请解释这份资料的要点，以及它和本课知识点的关系。';
    el('readingQuestion').focus();
  };
  for(const id of ['readingSearch','readingChapter','readingSource','readingCategory','readingSort'])
    el(id).oninput=()=>{reading.page=0;readingRows()};
  el('readingPager').onclick=event=>{
    if(!['readingPrev','readingNext'].includes(event.target.id))return;
    const forward=event.target.id==='readingNext';
    reading.page+=forward?1:-1;
    readingRows();
    (el(event.target.id).disabled?el(forward?'readingPrev':'readingNext'):el(event.target.id)).focus();
  };
  readingPanel();
  try{
    const res=await fetch(readingEndpoint);
    const data=await res.json();
    if(reading!==current)return;
    if(!res.ok||!Array.isArray(data.documents))throw new Error();
    reading.documents=data.documents;
    reading.enabled=data.enabled===true;
    for(const [name,key] of [['Source','source'],['Category','tags']]){
      const select=el('reading'+name);
      const values=[...new Set(reading.documents.flatMap(d=>d[key]))].sort();
      for(const value of values)select.add(new Option(name==='Category'?readingCategories[value]||value:value,value));
    }
    readingRows();readingPanel();
  }catch{
    if(reading===current)el('readingStatus').textContent='资料库暂不可用，请刷新后重试。';
  }
}

window.addEventListener('hashchange',openRoute);
openRoute();
