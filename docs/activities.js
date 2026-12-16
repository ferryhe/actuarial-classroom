let paperSeed=1;
function download(text,file){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
function setSelection(kind){
 selected=new Set(kind==='all'?all:kind==='weak'?all.filter(id=>record(id).last&&!record(id).streak):[active]);handout='';render('lesson',false)
}
function checkboxes(){
 return '<div class="grid">'+topics.map(c=>'<label class="check"><input type="checkbox" value="'+c.id+'" '+(selected.has(c.id)?'checked':'')+' onchange="this.checked?selected.add(this.value):selected.delete(this.value);handout=\'\';el(\'output\').innerHTML=\'\'">'+c.title+'</label>').join('')+'</div>'
}
function lessonView(){
 return '<div class="topline"><span class="over">备课与自学</span></div><h1>生成讲义</h1><div class="stack"><div class="panel noprint"><div class="row">'+btn('当前知识点',"setSelection('one')",'chip')+btn('需要再练',"setSelection('weak')",'chip')+btn('全章',"setSelection('all')",'chip')+'</div><div class="line"></div>'+checkboxes()+'<div class="line"></div><div class="row"><select id="audience" aria-label="讲义版本" onchange="teacher=this.value===&quot;teacher&quot;;handout=&quot;&quot;;el(&quot;output&quot;).innerHTML=&quot;&quot;"><option value="student">学生版 · 留题不附解</option><option value="teacher" '+(teacher?'selected':'')+'>教师版 · 含答案与易错点</option></select><label class="check">试卷号 <input aria-label="试卷号" id="paperSeed" type="number" min="1" max="99999" value="'+paperSeed+'" style="width:90px;padding:7px;border:1px solid #cbd9d3;border-radius:7px" onchange="handout=&quot;&quot;;el(&quot;output&quot;).innerHTML=&quot;&quot;"></label>'+btn('生成讲义','makeLesson()','btn primary')+'</div><p class="sub" style="margin-top:12px">相同主题和试卷号对应同一套题。改动试卷号可换题。</p></div><div id="output">'+showLesson()+'</div></div>'
}
function showLesson(){
 if(!handout)return '';
 const parts=handout.split('\n\n').map(s=>{
 if(s.startsWith('# '))return '<h2>'+fmt(s.slice(2))+'</h2>';
 if(s.startsWith('## '))return '<div class="line"></div><h2>'+fmt(s.slice(3))+'</h2>';
 return '<div style="margin:10px 0">'+fmt(s)+'</div>'
 });
 return '<div class="panel article"><div class="tools" style="margin-bottom:16px">'+btn('下载 Markdown',"download(handout,chapter.title+'-'+(teacher?'教师版':'学生版')+'.md')",'btn primary')+btn('打印 / PDF','window.print()')+'</div>'+parts.join('')+'</div>'
}
function makeLesson(){
 const ids=all.filter(i=>selected.has(i)),out=el('output');handout='';
 if(!ids.length){out.textContent='请先选择知识点。';return}
 teacher=el('audience').value==='teacher';
 paperSeed=Number(el('paperSeed').value);
 if(!Number.isInteger(paperSeed)||paperSeed<1||paperSeed>99999){out.textContent='请填写 1 至 99999 的整数试卷号。';return}
 let rows=['# '+chapter.title+' · '+(teacher?'教师版':'学生版'),'试卷号 '+paperSeed+'　·　'+course.title+'课堂 · 数字均为教学示例。'];
 const n=paperSeed*all.length;
 ids.forEach((id,i)=>{
   const c=card(id),q=question(id,n+all.indexOf(id));
   rows.push('## '+(i+1)+'　'+c.title,c.idea,'$$'+c.formula+'$$',c.proof,'**例题**　'+c.example,'**用自己的话解释**　'+c.ask,'**练习**　'+q.prompt+'\n'+q.options.map((x,j)=>'ABCD'[j]+'. '+x).join('  \n'));
   if(teacher)rows.push('**讨论要点**　'+c.answer,'**易错点**　'+c.pitfall,'**答案 '+('ABCD'[q.correct])+'**　'+q.explain)
 });
 handout=rows.join('\n\n');out.innerHTML=showLesson();out.scrollIntoView({behavior:'smooth',block:'nearest'})
}
function recommended(){
 return [...all].sort((a,b)=>{
  const score=i=>!record(i).last?1:!record(i).streak?0:due(i)?2:3;
  return score(a)-score(b)||((record(a).last?.time||0)-(record(b).last?.time||0))
 })
}
function start(ids){
 if(!ids.length)return;
 queue=ids.slice();idx=0;done=[];newProblem();render('quiz')
}
function newProblem(){
 let id=queue[idx];seed=record(id).a.length;exam=question(id,seed);hinted=false;picked=null;
}
function answer(j){
 if(picked!==null||!exam)return;
 picked=j;const id=queue[idx],r={id,seed,ok:j===exam.correct,hint:hinted,choice:j,time:Date.now()};
 done.push(r);state.attempts.push(r);save();render('quiz',false)
}
function advance(){idx++;if(idx<queue.length)newProblem();else exam=null;render('quiz')}
function quizView(c){
 let html='<div class="topline"><span class="over">自我检查</span><span class="sub">答题记录只保存在此浏览器</span></div><h1>随堂测验</h1>';
 if(!exam){
  const errors=[...new Set(done.filter(x=>!x.ok||x.hint).map(r=>r.id))];
  if(done.length)html+='<section class="panel"><h2>本轮独立答对 '+done.filter(r=>r.ok&&!r.hint).length+' / '+done.length+' 题</h2><p>使用提示 '+done.filter(r=>r.hint).length+' 次，答错 '+done.filter(r=>!r.ok).length+' 题。</p><div class="actions">'+(errors.length?btn('错题和提示题换数再练',"start("+JSON.stringify(errors).replace(/"/g,"'")+")",'btn primary'):btn('查看学习记录',"render('review')"))+'</div></section>';
  return html+'<div class="panel"><h2>选一组练习</h2><p>同一知识点可反复更换参数或考点。自适应测验优先安排答错和借助提示的题目，随后检查新知识和到期复习内容。</p><div class="actions">'+btn('自适应 5 题','start(recommended().slice(0,5))','btn primary')+btn('全章 '+all.length+' 题','start(all)')+btn('只练当前知识点','start([active])')+btn('章节题库',"render('bank')")+'</div><div class="line"></div><div class="tools">'+topics.map(x=>btn(x.title,"start(['"+x.id+"'])",'chip')).join('')+'</div></div>'
 }
 let id=queue[idx],cc=card(id),q=exam,graded=picked!==null,ok=picked===q.correct;
 html+='<div class="panel"><div class="topline"><span class="over">'+(idx+1)+' / '+queue.length+'　'+cc.title+'</span>'+btn('结束本轮','exam=null;render()','ref')+'</div><div class="lead">'+fmt(q.prompt)+'</div><div class="options">'+q.options.map((x,j)=>'<button class="answer '+(graded?(j===q.correct?'good':j===picked?'bad':''):'')+'" onclick="answer('+j+')" '+(graded?'disabled':'')+'><span class="letter">'+'ABCD'[j]+'</span><span>'+fmt(x)+'</span></button>').join('')+'</div>';
 if(!graded)return html+(hinted?'<div class="note">'+fmt(q.hint)+'</div>':btn('给我一步提示','hinted=true;render(tab,false)','ref'))+'</div>';
 return html+'<h3 class="'+(ok?'green':'warn')+'">'+(ok?hinted?'在提示下答对':'答对了':'再想一步，正确选项是 '+('ABCD'[q.correct]))+'</h3><p>'+fmt(q.explain)+'</p>'+(ok?'':'<div class="note">'+fmt(cc.pitfall)+'</div>')+'<div class="actions">'+btn(idx+1<queue.length?'下一题 →':'查看小结','advance()','btn primary')+btn('复述解题思路','discuss()')+evidence(cc)+'</div></div>'
}
function discuss(){
 const id=queue[idx];topic=id;mode='coach';guided=true;
 chatLog=[{role:'user',text:exam.prompt+'\n我选了 '+exam.options[picked]},{role:'assistant',text:exam.explain+'\n试着复述解法，再回答这个问题。\n'+card(id).ask,ids:[id],label:'练习解析'}];
 render('chat')
}
function reviewView(){
 const attempts=state.attempts,weak=all.filter(i=>record(i).last&&due(i));
 return '<div class="topline"><span class="over">复习计划</span></div><h1>学习记录</h1><div class="stack"><div class="panel"><h2>累计作答 '+attempts.length+' 次，独立答对 '+attempts.filter(x=>x.ok&&!x.hint).length+' 次</h2><p>答错或看提示后立即安排变式题。连续独立答对后，按 1、3、7、14 天安排复习。未作答的知识点单独显示。</p><div class="actions">'+(weak.length?btn('复习 '+weak.length+' 项',"start(all.filter(i=>record(i).last&&due(i)))",'btn primary'):btn('做一次诊断','start(recommended().slice(0,5))','btn primary'))+btn('导出记录',"download(JSON.stringify(state,null,2),chapter.title+'-学习记录.json')")+'</div></div><div class="panel" style="overflow:auto"><table class="results"><thead><tr><th>知识点</th><th>独立答对 / 次数</th><th>建议复习</th></tr></thead><tbody>'+
 topics.map((c,i)=>{let r=record(c.id);return '<tr><td>'+btn(short[i],go(c.id),'ref')+'</td><td>'+r.a.filter(x=>x.ok&&!x.hint).length+' / '+r.a.length+'</td><td>'+(!r.last?'尚未练习':due(c.id)?btn('立即练习',"start(['"+c.id+"'])",'chip'):new Date(r.last.time+[0,1,3,7,14][Math.min(r.streak,4)]*86400000).toLocaleDateString())+'</td></tr>'}).join('')+'</tbody></table></div><p class="sub">'+(persist?'仅此浏览器和当前地址保存作答记录。清理网站数据会移除记录。':'当前浏览器禁用存储，请在离开前导出。')+'</p></div>'
}
