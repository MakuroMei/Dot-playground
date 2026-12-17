'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require('node:path').join(__dirname,'index.html'),'utf8').split('<script>')[1].split('const $=')[0];
const {worlds,firstMoves,outcomes,initial,step,solve}=vm.runInNewContext(src+'\n({worlds,firstMoves,outcomes,initial,step,solve})');
const same=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b));
same(firstMoves,[0,2,3]);same(outcomes.map(x=>x.pair),[[18,23],[19,20],[18,21]]);
same(outcomes.map(x=>[x.average,x.floor]),[[20.5,18],[19.5,19],[19.5,18]]);
same(worlds[0].filter(x=>x[1]<=2),worlds[1].filter(x=>x[1]<=2));
assert.notEqual(JSON.stringify(worlds[0].filter(x=>x[1]===3)),JSON.stringify(worlds[1].filter(x=>x[1]===3)));
for(const r of firstMoves){
  const states=worlds.map(g=>step(g,initial(g),r));
  same(states[0].log,states[1].log);
  assert.equal(states[0].saved,states[1].saved);
  for(let w=0;w<2;w++){
    const g=worlds[w], state=states[w], path=solve(g,state).path;
    const finish=path.reduce((s,a)=>step(g,s,a),state);
    assert.equal(finish.saved,outcomes.find(x=>x.r===r).pair[w]);
    assert.equal(finish.saved+finish.lost,g.reduce((n,x)=>n+x[3],0));
  }
}
// Independent solver tracks individual people rather than counts and explores all legal schedules.
function audit(g,first){
  const riders=Array.from(g).flatMap(([r,a,d,n])=>Array.from({length:n},()=>({r,a,d})));
  const walk=(t,prev,pool)=>{
    if(t===8)return 0;
    let top=-Infinity;
    for(let r=0;r<4;r++){
      if((t===0&&r!==first)||(r<3&&r===prev))continue;
      const seats=pool.filter(x=>x.r===r&&x.a<=t&&t<=x.d).sort((a,b)=>a.d-b.d).slice(0,3);
      if(r<3&&!seats.length)continue;
      top=Math.max(top,seats.length+walk(t+1,r,pool.filter(x=>x.d>t&&!seats.includes(x))));
    }
    return top;
  };
  return walk(0,3,riders);
}
for(const x of outcomes)same(x.pair,worlds.map(g=>audit(g,x.r)));
console.log('PASS: information horizon, same opening, six independently audited scores, policy and replay.');
