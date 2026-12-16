'use strict';
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.join(__dirname,'../docs'), katex=require('../docs/vendor/katex.min.js');
const catalog=vm.runInNewContext(fs.readFileSync(path.join(root,'catalog.js'),'utf8')+'\nCATALOG');
assert.equal(catalog[0].id,'life');
const storage=new Map();
async function check(book){
  const dir=path.join(root,'c',book.id);
  const index=fs.readFileSync(path.join(dir,'index.html'),'utf8');
  const elements=new Map(), requests=[], location={origin:'https://classroom.aiactuary.cn',hash:''};
  const el=id=>{
    if(!elements.has(id))elements.set(id,{value:'',innerHTML:'',querySelector:()=>null,scrollIntoView(){},focus(){}});
    return elements.get(id);
  };
  const navigate=(_,unused,h)=>{location.hash=h};
  const env=vm.createContext({katex,location,history:{pushState:navigate,replaceState:navigate},
    document:{getElementById:el,querySelectorAll:()=>[],addEventListener(){}},window:{addEventListener(){},scrollTo(){}},
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
    AbortController,setTimeout,clearTimeout,fetch:async(url,opts)=>{
      requests.push(opts.body);
      return {ok:true,json:async()=>({enabled:true,answer:'讲解'})};
    }});
  const run=s=>vm.runInContext(s,env);
  for(const [,src] of index.matchAll(/<script defer src="([^"]+)"/g)){
    if(!src.includes('/vendor/'))vm.runInContext(fs.readFileSync(path.join(dir,src),'utf8'),env,{filename:src});
  }
  assert.equal(run('courses[0].id'),book.id);
  assert.equal(run('ONTOLOGY.course'),book.id);
  assert.equal(el('back').href,'../../index.html#courses');
  for(const ch of run('courses[0].chapters')){
    location.hash='#study/'+ch.cards[0].id;
    run('openRoute()');
    assert(el('main').innerHTML.includes('inputLab'));
    for(const c of ch.cards){
      assert.equal(c.course,book.id);
      for(const view of Object.keys(run('names'))){
        location.hash='#'+view+'/'+c.id;
        run('openRoute()');
        assert.equal(run('active'),c.id);
        assert(!/katex-error|undefined|\bNaN\b/.test(el('main').innerHTML),view+'/'+c.id);
      }
      const q=run('question(active, 12)');
      assert.equal(new Set(q.options).size,4);
      assert(q.options[q.correct]);
    }
    run("start(all);while(exam){answer(exam.correct);advance()}");
    assert(storage.has('actuarial-classroom.'+book.id+'.'+String(ch.number).padStart(2,'0')+'.v1'));
  }
  location.hash='#bank/'+run('BANK[0].topic');
  run('openRoute()');
  await run('prepareQuestion(BANK[0].id)');
  assert.equal(el('ask').value,run('BANK[0].question'));
  await run('requestTutor(BANK[0].question)');
  const body=JSON.parse(requests.at(-1));
  assert.equal(body.course,book.id);
  assert.equal(body.topic,run('BANK[0].topic'));
  assert(!storage.has('actuarial-classroom.last-topic'));
  console.log('Passed registered course:',book.id);
}
(async()=>{for(const book of catalog.slice(1))await check(book)})().catch(e=>{console.error(e);process.exitCode=1});
