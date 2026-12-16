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

window.addEventListener('hashchange',openRoute);
openRoute();
