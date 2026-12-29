'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'index.html'),'utf8').split('<script>')[1].split('</script>')[0];
const {count,options,choose,distribution,conflict,frac}=new Function(src.split('const $=id')[0]+'\nreturn {count,options,choose,distribution,conflict,frac}')();

const perms=[];
for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(let c=0;c<4;c++)for(let d=0;d<4;d++){
 const p=[a,b,c,d];if(new Set(p).size===4)perms.push(p);
}
const name=p=>p.map(s=>s+1).join('');
let valid=0,routes=0,blindFail=0,safeBias=0;
for(let m=0;m<65536;m++){
 const allowed=Array.from({length:4},(_,i)=>(m>>(4*i))&15);
 const maps=perms.filter(p=>p.every((s,i)=>(allowed[i]>>s)&1));
 const n=maps.length;
 assert.equal(count(allowed),n);
 const witness=conflict(allowed);
 assert.equal(witness===null,n>0);
 if(witness){
  assert.ok(witness.slots.length<witness.members.length);
  assert.ok(witness.members.every(i=>witness.slots.every(s=>s>=0&&s<4)&&[0,1,2,3].every(s=>!(allowed[i]&(1<<s))||witness.slots.includes(s))));
  continue;
 }
 valid++;routes+=n;
 const ds=['blind','safe','uniform'].map(mode=>distribution(allowed,mode));
 let blindMass=0,safeMass=0;
 for(const map of maps){
  let b=144,s=144;
  for(let i=0;i<4;i++){
   const prefix=map.slice(0,i);
   const blindChoices=[0,1,2,3].filter(x=>!prefix.includes(x)&&(allowed[i]&(1<<x))).length;
   const candidates=maps.filter(p=>prefix.every((x,j)=>p[j]===x));
   const safeChoices=new Set(candidates.map(p=>p[i])).size;
   b/=blindChoices;s/=safeChoices;
   const used=prefix.reduce((x,j)=>x|(1<<j),0);
   const opts=options(allowed,'uniform',i,used);
   assert.equal(opts.reduce((x,o)=>x+o.weight,0),candidates.length);
   assert.equal(opts.find(o=>o.s===map[i]).weight,candidates.filter(p=>p[i]===map[i]).length);
   for(const o of opts){
    const begin=opts.slice(0,opts.indexOf(o)).reduce((x,y)=>x+y.weight,0);
    assert.equal(choose(opts,(begin+.5)/candidates.length),o.s);
   }
  }
  assert.equal(ds[0].out.get(name(map)),b);assert.equal(ds[1].out.get(name(map)),s);
  assert.equal(ds[2].out.get(name(map)),1);blindMass+=b;safeMass+=s;
 }
 assert.equal(ds[0].failure,144-blindMass);assert.equal(ds[1].failure,0);assert.equal(safeMass,144);
 assert.equal(ds[2].failure,0);assert.equal(ds[2].den,n);
 for(const d of ds)assert.equal(d.out.size,n);
 if(ds[0].failure)blindFail++;
 if([...ds[1].out.values()].some(w=>w*n!==144))safeBias++;
}
assert.deepEqual({valid,routes,blindFail,safeBias},{valid:37823,routes:98304,blindFail:32652,safeBias:9926});
const demo=[15,3,7,8];
assert.deepEqual([...distribution(demo,'blind').out.values()],[36,36,18,18]);
assert.equal(distribution(demo,'blind').failure,36);
assert.deepEqual([...distribution(demo,'safe').out.values()],[48,48,24,24]);
assert.equal(distribution([15,7,3,1],'blind').failure,138);
assert.equal(frac(48,144),'1/3');assert.equal(frac(24,144),'1/6');assert.equal(choose([],0),null);
console.log('65,536 matrices, 98,304 valid routes; exact distributions, conflict witnesses, weighted choices and all stated results verified.');
