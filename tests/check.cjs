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
  assert(!/(?:SCANS|PAGES|page-previews|data:image\/webp|fetch\s*\(|XMLHttpRequest|\/ask\b|\/status\b|\.pdf\b|\.pages\b)/i.test(src),m[1]);
  vm.runInContext(src,env,{filename:m[1]})
}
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
