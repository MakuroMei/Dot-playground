'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function verify(html) {
  const el=()=>({attrs:{},children:[],setAttribute(k,v){this.attrs[k]=v;},appendChild(x){this.children.push(x);},classList:{toggle(k,on){this[k]=on;}}});
  const nodes=Object.fromEntries(Array.from(html.matchAll(/id="([^"]+)"/g),([,id])=>[id,el()]));
  const context=vm.createContext({document:{getElementById:id=>nodes[id],createElement:el},assert});
  vm.runInContext(html.match(/<script>([\s\S]+)<\/script>/)[1],context);
  const pixels=()=>nodes.grid.children.map(x=>+x.classList.on).join('');
  const state=()=>vm.runInContext('pair.map(r=>r.join("")).join("/")',context);
  const gen=n=>assert.equal(nodes.generation.textContent,'第 '+n+' 代');
  const initial=pixels(), seed=state();
  const ghost=['00111100','01111110','11011011','11111111','11111111','11011011','10000001'].join('');
  gen(0);assert.equal(nodes.back.disabled,true);
  for(let i=0;i<24;i++){gen(i);assert.notEqual(pixels(),ghost);nodes.next.onclick();}
  gen(24);assert.equal(pixels(),ghost);assert.equal(nodes.next.disabled,true);
  nodes.back.onclick();gen(23);assert.notEqual(pixels(),ghost);
  nodes.time.oninput({target:{value:'8'}});gen(8);assert.equal(nodes.time.attrs['aria-valuetext'],'第 8 代');
  nodes.reset.onclick();gen(0);assert.equal(pixels(),initial);assert.equal(state(),seed);
  nodes.clear.onclick(); assert(nodes.editor.children.every(x=>x.attrs['aria-pressed']==='false'));
  for(const i of [0,7,8,29,55])nodes.editor.children[i].onclick();
  nodes.seal.onclick();gen(0);const customSeed=state(); assert.notEqual(customSeed,seed);
  nodes.reveal.onclick();gen(24);
  assert.equal(pixels(),Array.from({length:56},(_,i)=>+[0,7,8,29,55].includes(i)).join(''));
  assert.match(nodes.grid.attrs['aria-label'],/自訂/);
  nodes.reset.onclick();assert.equal(state(),customSeed);
  nodes.preset.onclick();gen(0);assert.equal(state(),seed);
  nodes.reveal.onclick();assert.equal(pixels(),ghost);
  vm.runInContext(`
    let rng=20261211;
    const bit=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng>>>31;};
    for(let rule=0;rule<256;rule++) for(const steps of [1,9,24,100]){
      const target=Array.from({length:56},bit);
      let got=encode(target,steps,rule);
      for(let i=0;i<steps;i++)got=advance(got,rule);
      assert.equal(flatten(got).join(''),target.join(''));
      assert.equal(got[1].slice(-6).join(''),'000000');
    }
  `,context);
}
verify(fs.readFileSync(process.argv[2]||path.join(__dirname,'index.html'),'utf8'));
console.log('PASS: 1,024 encode/reveal round trips, preset ghost, user-painted pixels, scrub and exact reset.');
