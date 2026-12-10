'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(process.argv[2] || path.join(__dirname,'index.html'),'utf8');
const nodes = Object.fromEntries(Array.from(html.matchAll(/id="([^"]+)"/g), ([,id]) => [id,{setAttribute(k,v){this[k]=v;}}]));
const pixels = [];
const ctx = {
  fillRect(...args) { if(args[0]===0 && args[1]===0) pixels.length=0; pixels.push([this.fillStyle,...args]); },
  strokeRect(...args) { pixels.push([this.strokeStyle,...args]); }
};
Object.assign(nodes.cells,{width:620,height:304,getContext:()=>ctx});
nodes.rule.value='30';
let tick=null;
const sandbox=vm.createContext({
  document:{getElementById:id=>nodes[id]},
  setInterval(fn){tick=fn;return 1;},
  clearInterval(){tick=null;}, assert
});
vm.runInContext(html.match(/<script>([\s\S]+)<\/script>/)[1],sandbox);
const generation=n=>assert.equal(nodes.generation.textContent,'第 '+n+' 代');
generation(0);
const original=JSON.stringify(pixels);
nodes.next.onclick(); generation(1); assert.notEqual(JSON.stringify(pixels),original);
nodes.back.onclick(); generation(0); assert.equal(JSON.stringify(pixels),original);
nodes.back.onclick(); generation(-1);
nodes.rule.value='90'; nodes.rule.onchange(); generation(0);
nodes.random.onclick(); generation(0);
nodes.play.onclick(); assert.equal(nodes.play['aria-pressed'],'true');
tick(); generation(1);
nodes.play.onclick(); assert.equal(tick,null);
assert.equal(nodes.play['aria-pressed'],'false');
nodes.single.onclick(); generation(0);
vm.runInContext(`
const same = (a,b) => a.every((x,i) => x.every((v,j)=>v===b[i][j]));
let rng=20261210;
const bit=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng>>>31;};
for(let rule=0;rule<256;rule++){
  const p=Array.from({length:2},()=>Uint8Array.from({length:31},bit));
  assert(same(rewind(advance(p,rule),rule),p));
  assert(same(advance(rewind(p,rule),rule),p));
  let q=p;
  for(let i=0;i<100;i++)q=advance(q,rule);
  for(let i=0;i<100;i++)q=rewind(q,rule);
  assert(same(p,q),'100-step round trip for rule '+rule);
}
assert.equal(String(ruleStep(Uint8Array.of(1,0,0,0,0),90)),'0,1,0,0,1');
`,sandbox);
console.log('PASS: 256 rules × 100 steps each way, ring boundary and controls with simulated DOM/Canvas.');
