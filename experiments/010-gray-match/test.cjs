const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/index.html','utf8').split('<script>')[1].split('</script>')[0];
const ctx=vm.createContext({document:{getElementById:()=>({})}});
vm.runInContext(source,ctx);
const report=vm.runInContext(`
let checked=0;const positions=new Set();
for(let seed=1;seed<=512;seed++){
 let s=seed;
 const rand=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/2**32;};
 const d=makeDeck(rand);
 if(new Set(d.map(t=>t.group+":"+t.kind)).size!==6)throw Error("missing trial");
 for(const t of d){
  const [lo,hi]=bounds(t);
  if(d.find(x=>x.group===t.group).target!==t.target)throw Error("unpaired target");
  const want=t.target-t.origin;positions.add(want);
  if(want===0||want<lo||want>hi||colorAt(t,want)!==t.target)throw Error("unreachable");
  if(colorAt(t,lo)<0||colorAt(t,hi)>255)throw Error("clamp");
  checked++;
 }
}
[checked,positions.size,gray(0),gray(103),gray(255),signed(-4),signed(0),signed(4)]
`,ctx);
assert.deepEqual(Array.from(report),[3072,50,'#000000','#676767','#FFFFFF','−4','0','+4']);
console.log('3,072 trials: paired targets, hidden offsets, reachable equality, valid grayscale and signed result.');
