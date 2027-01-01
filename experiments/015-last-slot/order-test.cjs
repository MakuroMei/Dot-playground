'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/index.html','utf8').split('<script>')[1].split('</script>')[0];
const {orders,orderedDistribution,inspectOrders,selectedPlan,isEqual,blend}=new Function(src.split('const $=id')[0]+'\nreturn {orders,orderedDistribution,inspectOrders,selectedPlan,isEqual,blend}')();
// Independent enumeration of complete legal assignments and projection of each prefix.
const maps=[];for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(let c=0;c<4;c++)for(let d=0;d<4;d++){const p=[a,b,c,d];if(new Set(p).size===4)maps.push(p);}
const label=p=>p.map(x=>x+1).join('');
let counts={infeasible:0,allEqual:0,someEqual:0,noneEqual:0,shuffleUnequal:0,noneEqualYetShuffleEqual:0},cross=0;
for(let raw=0;raw<65536;raw++){
 const m=[0,4,8,12].map(i=>(raw>>i)&15),valid=maps.filter(p=>p.every((s,i)=>m[i]&(1<<s))),n=valid.length;
 if(!n){counts.infeasible++;continue;}
 const sum=Array(n).fill(0);let equal=0;
 for(const order of orders){
  const d=orderedDistribution(m,order),positions=[...order].map(ch=>'ABCD'.indexOf(ch));
  assert.equal(d.out.size,n);assert.equal(d.den,144);assert.equal(d.failure,0);
  let pure=true,mass=0;
  for(let k=0;k<n;k++){
   const p=valid[k];let pool=valid,w=144;
   for(const i of positions){w/=new Set(pool.map(q=>q[i])).size;pool=pool.filter(q=>q[i]===p[i]);}
   assert.equal(d.out.get(label(p)),w);sum[k]+=w;mass+=w;if(w*n!==144)pure=false;
  }
  assert.equal(mass,144);if(pure)equal++;cross++;
 }
 counts[equal===24?'allEqual':equal?'someEqual':'noneEqual']++;
 const good=sum.every(w=>w*n===144*24);
 if(!good)counts.shuffleUnequal++;else if(!equal)counts.noneEqualYetShuffleEqual++;
}
assert.deepEqual(counts,{infeasible:27713,allEqual:24631,someEqual:10084,noneEqual:3108,shuffleUnequal:10512,noneEqualYetShuffleEqual:36});
const s=inspectOrders([15,3,7,8]);assert.equal(s.fixed.length,8);
const weights=(r,m,a='ABCD',b='BACD')=>[...selectedPlan(r,m,a,b).out.values()];
assert.deepEqual(weights(s,'fixed','ABCD'),[48,48,24,24]);
assert.ok(isEqual(selectedPlan(s,'fixed','BACD','ABCD')));
const mix=inspectOrders([13,11,5,3]);assert.equal(mix.fixed.length,0);assert.deepEqual(weights(mix,'shuffle'),[708,1020,708,1020]);assert.ok(isEqual(selectedPlan(mix,'mix','ABCD','BACD')));
const shuffle=inspectOrders([11,11,7,7]);assert.equal(shuffle.fixed.length,0);assert.ok(isEqual(shuffle.shuffle));
const impossible=inspectOrders([13,12,7,3]);assert.equal(impossible.fixed.length,0);assert.equal(impossible.pair,null);assert.deepEqual(impossible.certificate,{key:'3412',min:18,max:24});assert.ok(impossible.table.every(t=>t.out.get('3412')*5<144));
assert.equal(inspectOrders([0,15,15,15]),null);
assert.ok(isEqual(inspectOrders([15,7,3,1]).shuffle));
console.log('65,536 grids, '+cross+' fixed-order distributions independently verified; '+JSON.stringify(counts));
