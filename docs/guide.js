'use strict';

// Only the curated explanations below are used. Text stays in the current tab.
function chatView() {
  const c=card(topic);
  const entries = chatLog.map(m => {
    const refs=m.ids?.map(id=>evidence(card(id))).join('　')||'';
    const foot=refs?'<div class="evidence">'+esc(m.label)+'　'+refs+'</div>':'';
    return '<div class="bubble '+(m.role==='user'?'user':'')+'">'+fmt(m.text)+foot+'</div>';
  });
  const initial=mode==='tutor'?'想从哪里开始？你可以输入一个概念，或选择下方的学习方式。':c.ask;
  const controls=['概念与公式','看推导','给个例子','常见错误','考考我','看参考答案'];
  if(['udd','cfm','balducci'].includes(c.id)) controls.unshift('比较三种假设');
  return '<div class="topline"><span class="over">'+esc(c.title)+'</span>'+evidence(c)+'</div>'+
    '<h1>互动导学</h1><div class="row">'+
    btn('查知识卡',"switchMode('tutor')",'btn '+(mode==='tutor'?'primary':''))+
    btn('换我来讲',"switchMode('coach')",'btn '+(mode==='coach'?'primary':''))+
    btn('清空对话',"switchMode(mode)",'ref')+'</div>'+
    '<p class="sub" style="margin:12px 0">根据关键词查找本章的知识卡。自由回答可与参考思路对照，系统只给选择题打分。</p>'+
    '<div class="chat stack" id="thread" role="log">'+
    (entries.join('')||'<div class="bubble">'+fmt(initial)+'</div>')+'</div>'+
    '<form class="composer" id="guideForm"><input type="text" id="ask" aria-label="输入概念或你的解释" placeholder="'+
    (guided?'用自己的话说说看…':'试试输入「死亡力」或「m_x」')+'" required autocomplete="off" maxlength="500">'+
    '<button class="btn primary">发送 ↑</button></form><div class="actions">'+
    controls.map(t=>btn(t,"submitQuestion('"+t+"')",'chip')).join('')+
    btn('练一道题','start([topic])','chip')+'</div>';
}
function teachBack(){topic=active;switchMode('coach')}
function switchMode(m){mode=m;chatLog=[];guided=m==='coach';render('chat')}
function submitQuestion(value){
  const q=value.trim();
  if(!q)return;
  const compare=/三种|分数年龄比较/.test(q);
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
  else {body='暂时匹配不到本章知识点。试试「生存函数」「延期死亡概率」「中心死亡率」，或用下方按钮继续学习当前概念。';ids=[]}
  chatLog.push({role:'user',text:q},{role:'assistant',text:body,ids:ids.length?ids:null,label:'知识卡'});
  chatLog=chatLog.slice(-24);
  render('chat',false);
  el('ask').focus({preventScroll:true});
}
document.addEventListener('submit',event=>{
  if(event.target.id!=='guideForm')return;
  event.preventDefault();
  submitQuestion(el('ask').value);
});

// Hash links make each concept shareable, including on a project subpath.
function openRoute(){
  const [tabName,id]=location.hash.slice(1).split('/');
  const view=Object.prototype.hasOwnProperty.call(names,tabName)?tabName:'study';
  if(card(id)&&active!==id){
    active=id;topic=id;state.last=id;save();
    chatLog=[];mode='tutor';guided=false;selected=new Set([id]);handout='';
  }
  render(view)
}
window.addEventListener('hashchange',openRoute);
openRoute();
