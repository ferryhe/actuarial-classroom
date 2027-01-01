'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'../docs');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const katex=require('../docs/vendor/katex.min.js');
const index=read('index.html');
for(const [,url] of index.matchAll(/(?:href|src)="(\.\/[^"]+)"/g))assert(fs.existsSync(path.join(root,url)),url);
for(const [,file] of read('vendor/katex.min.css').matchAll(/url\((fonts\/[^)]+)\)/g))assert(fs.existsSync(path.join(root,'vendor',file)),file);
const elems=new Map();
const element=id=>{
  if(!elems.has(id))elems.set(id,{innerHTML:'',value:'',querySelector:()=>null,scrollIntoView(){},focus(){}});
  return elems.get(id)
};
const location={hash:''},navigate=(_,unused,h)=>{location.hash=h};
const env=vm.createContext({katex,location,history:{replaceState:navigate,pushState:navigate},
  document:{getElementById:element,addEventListener(){},querySelectorAll:()=>[]},
  window:{addEventListener(){},scrollTo(){}},localStorage:{getItem:()=>null,setItem(){}}});
const run=(s)=>vm.runInContext(s,env);
for(const m of index.matchAll(/<script defer src="\.\/([^"]+)"/g)){
  if(m[1].startsWith('vendor/'))continue;
  const src=read(m[1]);
  assert(!/(?:SCANS|PAGES|page-previews|data:image\/webp|XMLHttpRequest|\.pdf\b|\.pages\b)/i.test(src),m[1]);
  if(m[1]==='guide.js'){
    assert.deepEqual([...src.matchAll(/\bfetch\s*\(([^;\n]*)/g)].map(m=>m[1].trimEnd()),[
      "question?'/api/classroom/ask':'/api/classroom/status',options)",
      'readingEndpoint,{method:\'POST\',headers:{\'Content-Type\':\'application/json\'},',
      'readingEndpoint)'
    ]);
    assert(src.includes("const readingEndpoint='/api/classroom/reading'"));
    assert(src.includes("fetch(question?'/api/classroom/ask':'/api/classroom/status',options)"));
  }else assert(!/(?:fetch\s*\(|\/ask\b|\/status\b)/i.test(src),m[1]);
  vm.runInContext(src,env,{filename:m[1]})
}
if(run('CATALOG.length')>1){
  assert.equal((element('main').innerHTML.match(/class="chapter-tile/g)||[]).length,run('CATALOG.length'));
  location.hash='#course/life';run('openRoute()');
}
assert.equal((element('main').innerHTML.match(/class="chapter-tile/g)||[]).length,8);
const bank=run('BANK');
assert.equal(bank.length,56);
assert.equal(new Set(bank.map(q=>q.id)).size,bank.length);
for(const item of bank){
  assert.deepEqual(Object.keys(item).sort(),['id','kind','level','question','topic']);
  location.hash='#bank/'+item.topic;
  run('openRoute()');
  const view=element('main').innerHTML;
  assert(view.includes(item.id)&&view.includes(env.fmt(item.question)),item.id);
  assert(!view.includes('带入 DeepSeek'));
  assert.equal((view.match(/class="panel bank-item"/g)||[]).length,bank.filter(q=>env.chapterOf(q.topic).ch===env.chapterOf(item.topic).ch).length);
  element('bankSearch').value=item.id.toLowerCase();
  element('bankTopic').value=item.topic;
  element('bankLevel').value=item.level;
  env.filterBank();
  assert.equal((element('bankList').innerHTML.match(/class="panel bank-item"/g)||[]).length,1);
}
location.hash='';
run('openRoute()');
const storage=new Map();
env.localStorage={getItem:key=>storage.get(key),setItem:(key,v)=>storage.set(key,v)};
const navigateTo=hash=>{location.hash=hash;run('openRoute()')};
navigateTo('#courses');
assert(element('main').innerHTML.includes('寿险精算'));
const chapters=run('courses[0].chapters');
assert.equal(new Set(run('CARDS.map(c=>c.id)')).size,65);
assert.equal(run('Object.keys(ONTOLOGY.concepts).length'),65);
assert.equal(run('ONTOLOGY.derivations.length'),12);
for(const {pair:[id,linked],steps} of run('ONTOLOGY.derivations')){
  assert.equal(steps.length,3);
  const c=run('CARDS.find(c=>c.id==="'+id+'")');
  const target=run('CARDS.find(c=>c.id==="'+linked+'")');
  const html=env.conceptDetails(c);
  assert(html.includes('联系「'+target.title+'」推导'),id);
  assert(!env.tutorAnswer(steps.join('\\n')).includes('katex-error'),id);
}
for(const c of run('CARDS')){
  const html=env.conceptDetails(c);
  assert(html.includes('适用条件')&&!html.includes('katex-error')&&!html.includes('undefined'),c.id);
  assert(html.includes('href="#study/'),c.id);
}
navigateTo('#study/uddclaim');
assert(element('main').innerHTML.includes('href="#study/udd"'));
navigateTo('#study/udd');
assert.equal(run('chapter.number'),1);
assert.equal(run('rank("Uniform distribution of deaths")[0].id'),'udd');
assert(env.tutorLabel({review:'restricted'}).includes('未调用模型'));
for(const ch of chapters.slice(1)){
  const ids=ch.cards.map(c=>c.id);
  navigateTo('#study/'+ids[0]);
  assert.equal(run('state.attempts.length'),0);
  assert(element('main').innerHTML.includes('id="inputLab"'));
  const [,,,min,max]=run('labs[chapter.number]');
  for(let x=min;x<=max;x++)assert(!/NaN|Infinity/.test(run('readings('+x+')')));
  assert.equal(ch.stages.at(-1)[0],ids.length);
  for(const [i,c] of ch.cards.entries()){
    assert(c.needs.every(id=>ids.slice(0,i).includes(id)));
    run("choose('"+c.id+"')");
    assert(!element('main').innerHTML.includes('katex-error'),c.id);
    run("render('path')");
    assert.equal((element('main').innerHTML.match(/class="route-node /g)||[]).length,ids.length);
    const variants=new Set();
    for(let k=0;k<1000;k++){
      const q=env.question(c.id,k);
      assert.equal(new Set(q.options).size,4);
      assert(q.options.every(x=>Number.isFinite(Number(x))));
      assert(q.explain.endsWith('得到 '+q.options[q.correct]+'。'));
      assert.equal(JSON.stringify(q),JSON.stringify(env.question(c.id,k)));
      variants.add(q.prompt);
    }
    assert(variants.size>1);
  }
  run("render('chat');submitQuestion('比较三种假设');submitQuestion('看推导')");
  assert(run("chatLog.at(-1).ids.every(x=>all.includes(x))"));
  run("render('lesson');setSelection('all')");
  element('paperSeed').value=2026;
  element('audience').value='student';
  run('makeLesson()');
  const exercise=()=>run("handout.split('\\n').filter(x=>/^(\\*\\*练习|[ABCD]\\.)/.test(x)).join()");
  const questions=exercise();
  assert(!run('handout').includes('**答案 '));
  element('audience').value='teacher';
  run('makeLesson()');
  assert.equal(exercise(),questions);
  assert.equal(run("handout.split('**答案 ').length"),ids.length+1);
  assert(!element('output').innerHTML.includes('katex-error'),ch.title);
  run('start(all);answer(exam.correct)');
  navigateTo('#course/life');
  assert(element('main').innerHTML.includes('独立答对 1 / '+ids.length));
  navigateTo('#study/'+ids[0]);
  assert.equal(run('state.attempts.length'),1);
  assert.equal(run('exam'),null);
}
console.log('Passed: 7 added chapters, 51,000 quiz cases, labs, routes, progress and paired handouts.');
element('audience').value='student';
navigateTo('#study/udd');
const ids=run('all');
assert.equal(ids.length,14);
const seen=new Set();
for(const id of ids){
  const c=run('card("'+id+'")');
  assert(!('pages' in c));
  assert(c.needs.every(k=>seen.has(k)));
  seen.add(id);
  run('choose("'+id+'")');
  assert(element('main').innerHTML.includes(c.title));
  assert(!element('main').innerHTML.includes('katex-error'));
  run('render("path")');
  assert.equal((element('main').innerHTML.match(/class="route-node /g)||[]).length,14);
  for(let i=0;i<1000;i++){
    const q=env.question(id,i);
    assert.equal(new Set(q.options).size,4);
    assert.equal(JSON.stringify(q),JSON.stringify(env.question(id,i)));
    assert(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4);
    if(i<5)for(const s of [q.prompt,...q.options,q.hint,q.explain]){
      for(const m of s.matchAll(/\$([^$]+)\$/g))katex.renderToString(m[1],{throwOnError:true});
    }
  }
}
assert.equal(run("rank('l_x')[0].id"),'cohort');
assert.equal(run("rank('L_x')[0].id"),'table');
assert.equal(run("rank('m_x')[0].id"),'rate');
run("choose('udd','chat');submitQuestion('比较三种假设')");
assert.equal(run('chatLog.at(-1).ids.length'),3);
run("submitQuestion('<img src=x onerror=alert(1)>')");
assert(!element('main').innerHTML.includes('<img src=x'));
run("render('lesson');setSelection('all')");
element('paperSeed').value=2026;
const sheet=()=>{
  run('makeLesson()');
  return run('handout').split('\n').filter(s=>/^(\*\*练习|[ABCD]\. )/.test(s))
};
const student=sheet();
assert.equal(student.length,70);
assert(!run('handout').includes('**答案 '));
element('audience').value='teacher';
assert.deepEqual(sheet(),student);
assert.equal(run("handout.split('**答案 ').length"),15);
assert(!element('output').innerHTML.includes('katex-error'));
run("start(all);answer((exam.correct+1)%4);advance();hinted=true;answer(exam.correct);advance()");
for(let j=2;j<14;j++)run('answer(exam.correct);advance()');
assert.equal(run('state.attempts.length'),14);
assert(element('main').innerHTML.includes('12 / 14'));
assert.equal(run('recommended()[0]'),'survival');
run('render("review")');
assert(element('main').innerHTML.includes('立即练习'));
for(let i=1;i<=80;i++)for(let j=0;j<=100;j++){
  const [u,c,b]=env.curves(i/100,j/100,false);
  assert(1+1e-12>=u&&u+1e-12>=c&&c+1e-12>=b&&b>0)
}
console.log('Passed: 14 concepts, 14,000 quiz cases, 8,080 curve samples, prerequisites, study tools and progress.');

// Exercise the online flow against a local mock only. In particular, drafts,
// local answers and quiz records must not become remote requests.
function tutorFixture(origin){
  const calls=[];
  let submit;
  const fixture=vm.createContext({
    location:{origin,hash:'#chat/udd'}, history:{replaceState(){},pushState(){}},
    window:env.window,localStorage:env.localStorage,katex,AbortController,setTimeout,clearTimeout,
    document:{...env.document,addEventListener(name,cb){if(name==='submit')submit=cb}},
    fetch(url,options){
      calls.push({url,options});
      return {ok:true,json:async()=>options.method?
        {answer:'<img src=x onerror=alert(1)> \\(p_x\\)'}:{enabled:true}};
    }
  });
  for(const m of index.matchAll(/<script defer src="\.\/([^"]+)"/g)){
    if(!m[1].startsWith('vendor/'))vm.runInContext(read(m[1]),fixture);
  }
  function ask(value){
    element('ask').value=value;
    return submit({target:{id:'tutorForm'},preventDefault(){}});
  }
  return {calls,ask,fixture,html:()=>element('main').innerHTML};
}
async function testTutor(){
  const fill=tutorFixture('https://classroom.aiactuary.cn');
  element('ask').value='';
  await fill.fixture.prepareQuestion('B01');
  assert.equal(fill.calls.length,1);
  assert.equal(fill.calls[0].url,'/api/classroom/status');
  const prompt=bank.find(q=>q.id==='B01').question;
  assert.equal(element('ask').value,prompt);
  await fill.ask(prompt);
  assert.deepEqual(JSON.parse(fill.calls[1].options.body),{topic:'deferred',question:prompt,history:[]});
  console.log('Passed: 56 public questions, chapter filters and explicit tutor submission.');
  assert(index.includes("connect-src 'self'"));
  for(const origin of ['null','https://example.org','http://classroom.aiactuary.cn']){
    const {calls,fixture,html}=tutorFixture(origin);
    fixture.switchMode('deepseek');
    fixture.submitQuestion('常见错误');
    assert(!html().includes('DeepSeek'));
    assert.equal(calls.length,0);
  }
  const {calls,fixture,ask,html}=tutorFixture('https://classroom.aiactuary.cn');
  assert.equal(fixture.tutorAnswer('$_0.5 q_x$'),fixture.fmt('$_{0.5} q_x$'));
  assert.equal(fixture.tutorAnswer('\\[{}_0.25p_x=0.91\\]'),fixture.fmt('$${}_{0.25}p_x=0.91$$'));
  const unchanged='_0.5 q_x $a_0.5 q_x+{}_{0.25}p_x+{}_0.5 z_x$';
  assert.equal(fixture.tutorAnswer(unchanged),fixture.fmt(unchanged));
  const doubled='期初用 $\\\\ddot a$，费用 $\\\\beta Ga$，另有 \\[\\\\beta_0 G\\]';
  const normalized='期初用 $\\ddot a$，费用 $\\beta Ga$，另有 $$\\beta_0 G$$';
  assert.equal(fixture.tutorAnswer(doubled),fixture.fmt(normalized));
  assert(fixture.tutorAnswer(doubled).includes('β'));
  assert(!fixture.tutorAnswer(doubled).includes('mspace newline'));
  const rows='正文 \\\\beta，$$\\begin{aligned}x&=1\\\\beta&=2\\end{aligned}$$';
  assert.equal(fixture.tutorAnswer(rows),fixture.fmt(rows));
  assert(fixture.tutorAnswer('$\\notAFormula{$').includes('部分公式未能排版'));
  fixture.submitQuestion('local draft');
  assert.equal(calls.length,0);
  await fixture.switchMode('deepseek');
  assert.equal(calls.length,1);
  assert.equal(calls[0].url,'/api/classroom/status');
  assert(!calls[0].options.body);
  fixture.draftQuestion('不发送');
  await ask('  ');
  await ask('a'.repeat(501));
  assert.equal(calls.length,1);
  for(let i=0;i<4;i++){
    await ask('问题'+i);
    const {url,options}=calls[i+1];
    assert.equal(url,'/api/classroom/ask');
    assert.equal(options.method,'POST');
    assert.equal(options.credentials,'omit');
    assert.equal(options.mode,'same-origin');
    assert.equal(options.redirect,'error');
    const body=JSON.parse(options.body);
    assert.deepEqual(Object.keys(body).sort(),['history','question','topic']);
    assert.equal(body.question,'问题'+i);
    assert.equal(body.topic,'udd');
    assert.equal(body.history.length,2*Math.min(i,2));
    if(i)assert.equal(body.history[0].content,'问题'+Math.max(0,i-2));
    assert(!options.body.includes('local draft'));
    assert(!html().includes('<img src=x'));
    assert(html().includes('class="katex"'));
  }
  assert(html().includes('未经程序核算'));
  fixture.fetch=async()=>({ok:true,json:async()=>({answer:'**程序计算**　$0.82$\n\n**精算结论（程序生成）**　${}_{{0.5}}p_x=1-q_x/2$。\n\n**DeepSeek 讲解**　按时间插值。',calculation:{result:'0.82',explained:true}})});
  await ask('计算题');
  assert(html().includes('程序已核算 · DeepSeek 讲解'));
  assert(html().includes('精算结论（程序生成）') && html().includes('按时间插值。'));
  assert(fixture.tutorLabel({calculation:{explained:true},review:'passed'}).includes('已审查'));
  assert(fixture.tutorLabel({calculation:{explained:true},review:'corrected'}).includes('已修正并复审'));
  assert.equal(fixture.tutorLabel({calculation:{explained:false},review:'fallback'}),'程序已核算 · 课程讲解');
  assert(!fixture.tutorLabel({review:'fallback'}).includes('已核算'));
  assert(!html().includes('katex-error'));
  fixture.fetch=async()=>({ok:false,status:422,json:async()=>({})});
  await ask('请验算');
  assert(html().includes('计算与验算不一致'));
  fixture.fetch=async()=>({ok:false,status:429,json:async()=>({error:'over limit'})});
  await ask('请再解释一下');
  assert(html().includes('上限'));
  assert.equal(element('ask').value,'请再解释一下');
  let release,signal;
  fixture.fetch=(_,opts)=>new Promise(resolve=>{signal=opts.signal;release=resolve});
  const pending=ask('last question');
  fixture.choose('force');
  assert(signal.aborted);
  release({ok:true,json:async()=>({answer:'stale'})});
  await pending;
  assert(!html().includes('stale'));
  assert(html().includes('死亡力'));
  const offline=tutorFixture('https://classroom.aiactuary.cn');
  offline.fixture.fetch=async()=>({ok:true,json:async()=>({enabled:false})});
  await offline.fixture.switchMode('deepseek');
  assert(offline.html().includes('回到本地导学'));
  assert(!offline.html().includes('id="tutorForm"'));
  console.log('Passed: tutor origin, consent, context, escaping, fallback, cancellation and limits.');
}
async function testReading(){
  const {fixture,html}=tutorFixture('https://classroom.aiactuary.cn');
  const docs=[{id:42,title:'死亡率 <示例>',english:'Mortality',summary:'寿险摘要',
    keywords:['选择效应'],category:'Life',tags:['Life'],url:'https://example.org/raw',
    source:'example.org',chapter:1,chapters:[1,4],concepts:['余寿'],kind:'文章',date:'',level:'首读',group:42}];
  fixture.Option=class {constructor(label,value){Object.assign(this,{label,value})}};
  fixture.URL=URL;
  for(const id of ['readingRows','readingToggle','readingSource','readingCategory']){
    Object.assign(element(id),{setAttribute(){},addEventListener(){},add(){},querySelectorAll:()=>[]});
  }
  const requests=[];
  fixture.fetch=async(url,options)=>{
    requests.push([url,options]);
    return {ok:true,json:async()=>options?
      {answer:'说明 <图片> \\(q_x\\) \\[A_x=\\sum_{k=0}^{\\infty} v^{k+1}{}_k p_x q_{x+k}\\]',metadata:{tool_trace:[{tool_name:'search_structured_tables',status:'ok',result_count:3}],evidence_count:3},references:[{id:42,retrieval_method:'tables',keyword_relevance_100:92,title:'死亡率',label:'[1]',excerpt:'资料依据',url:'https://example.org/raw'}]}:
      {enabled:true,documents:docs}};
  };
  await vm.runInContext("render('reading')",fixture);
  assert(html().includes('课后阅读室'));
  assert(element('readingRows').innerHTML.includes('死亡率 &lt;示例&gt;'));
  assert(element('readingRows').innerHTML.includes('https://example.org/raw'));
  assert(!element('readingRows').innerHTML.includes('Markdown'));
  assert(html().includes('Agentic 自动检索'));
  assert(html().includes('寿险精算知识库'));
  assert.equal(element('readingSend').disabled,false);
  await vm.runInContext("requestReading('这门课有哪些参考资料？')",fixture);
  assert.deepEqual(JSON.parse(requests.at(-1)[1].body),{ids:[],question:'这门课有哪些参考资料？',history:[]});
  assert(element('readingThread').innerHTML.includes('资料依据'));
  assert(element('readingThread').innerHTML.includes('表格 3'));
  assert(element('readingThread').innerHTML.includes('关键词相关度 92%'));
  assert(element('readingThread').innerHTML.includes('检索记录'));
  element('readingChapter').value='4';element('readingChapter').oninput();
  assert(element('readingRows').innerHTML.includes('死亡率'));
  element('readingChapter').value='12';element('readingChapter').oninput();
  assert(element('readingRows').innerHTML.includes('没有匹配'));
  const sample=fixture.readingFiltered([
    {...docs[0],id:4,group:8,answer:true},{...docs[0],id:1,group:1,level:'拓展'},
    {...docs[0],id:8,group:8},{...docs[0],id:2,group:2,chapter:4}
  ],'','','','','course');
  assert.equal(sample.map(d=>d.id).join(','),'8,4,1,2');
  assert.equal(vm.runInContext("readingLink('javascript:alert(1)','unsafe')",fixture),'');
  vm.runInContext("selectReading(42,true)",fixture);
  await vm.runInContext("requestReading('死亡率是什么？')",fixture);
  assert.deepEqual(JSON.parse(requests.at(-1)[1].body),{ids:[42],question:'死亡率是什么？',history:[]});
  assert(element('readingThread').innerHTML.includes('说明 &lt;图片&gt;'));
  assert(element('readingThread').innerHTML.includes('class="katex"'));
  assert(element('readingThread').innerHTML.includes('class="katex-display"'));
  assert(!element('readingThread').innerHTML.includes('katex-error'));
  assert(element('readingThread').innerHTML.includes('资料依据'));
  assert(element('readingScope').innerHTML.includes('data-reading-remove="42"'));
  let finish, signal;
  fixture.fetch=(_,opts)=>new Promise(resolve=>{signal=opts.signal;finish=resolve});
  const pending=vm.runInContext("requestReading('跟进')",fixture);
  vm.runInContext("selectReading(42,false)",fixture);
  assert(signal.aborted);
  finish({ok:true,json:async()=>({answer:'旧回答',references:[]})});
  await pending;
  assert.equal(element('readingThread').innerHTML,'');
  assert.equal(element('readingSend').disabled,false);
  assert(element('readingScope').innerHTML.includes('默认检索整个知识库'));
  console.log('Passed: reading filters, default and scoped Agentic questions, citations and stale answer cancellation.');
}
testTutor().then(testReading).catch(error=>{console.error(error);process.exitCode=1});
