'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const script=fs.readFileSync(require('node:path').join(__dirname,'index.html'),'utf8').split('<script>')[1].split('</script>')[0];
const {T,WAIT,make,initial,options,step,solve,greedy,replay,missions}=vm.runInNewContext(
  script.split('const $=')[0]+'\n({T,WAIT,make,initial,options,step,solve,greedy,replay,missions})');

// Independent search: expand into individual riders and enumerate all timetables.
function oracle(groups, forbidWait=false){
  const riders=Array.from(groups).flatMap(([r,a,d,n])=>Array.from({length:n},()=>({r,a,d})));
  function dfs(t,prev,pool){
    if(t===8)return 0;
    let best=-Infinity;
    for(let r=0;r<4;r++){
      if(r===prev&&r!==3)continue;
      if(r===3&&forbidWait)continue;
      const ready=pool.filter(x=>x.r===r&&x.a<=t).sort((x,y)=>x.d-y.d).slice(0,3);
      // Empty dispatch is equivalent to waiting or worse, never allowed.
      if(r<3&&ready.length===0)continue;
      const next=pool.filter(x=>x.d>t&&!ready.includes(x));
      best=Math.max(best,ready.length+dfs(t+1,r,next));
    }
    return best;
  }
  return dfs(0,3,riders);
}
const special=[[0,0,0,2],[0,0,1,3],[1,0,0,1],[0,2,4,1]];
let s=initial(special);
assert.throws(()=>step(special,s,2));
s=step(special,s,0);
assert.equal(s.saved,3);
assert.equal(s.lost,1);
assert.equal(s.q[1],2);
assert(!options(special,s).includes(0));
s=step(special,s,WAIT);
assert.equal(s.lost,3);
assert(options(special,s).includes(0));
assert.equal(s.q[3],1);
for (const [seed] of missions) {
  const g=make(seed), result=solve(g), fin=replay(g,result.path);
  assert.equal(fin.saved,result.gain);
  assert.equal(result.gain,oracle(g));
  assert.equal(fin.lost+fin.saved,g.reduce((n,a)=>n+a[3],0));
  assert.equal(fin.log.length,T);
  for(const mode of ['fill','rush']){
    const naive=greedy(g,mode);
    assert(result.gain>=naive.saved+2);
    assert.equal(replay(g,naive.log.map(e=>e.r)).saved,naive.saved);
  }
}
assert(solve(make(376)).gain>oracle(make(376),true));
for(let seed=1;seed<=60;seed++)assert.equal(solve(make(seed)).gain,oracle(make(seed)));
console.log('PASS: priority/capacity/cooldown; plan replay; four missions and 60 seeds vs independent search; required wait.');
