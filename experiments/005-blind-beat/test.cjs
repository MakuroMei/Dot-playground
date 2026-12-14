'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const src=fs.readFileSync(require('node:path').join(__dirname,'index.html'),'utf8');
const {measure,examples}=vm.runInNewContext(src.split('<script>')[1].split('const $=')[0]+'\n({measure,examples})');
const near=(x,y)=>assert(Math.abs(x-y)<1e-9,String(x)+' vs '+y);
for(const p of [500,625,60000/72])for(let a=-200;a<=200;a+=20)for(let slope=-60;slope<=60;slope+=10){
  const anchor=11037, times=Array.from({length:8},(_,i)=>anchor+(i+1)*p+a+i*slope);
  const m=measure(times,anchor,p);
  near(m.bpm,60000/(p+slope));near(m.drift,slope);near(m.jitter,0);near(m.end,a+7*slope);
}
const get=k=>measure(examples[k].map((v,i)=>(i+1)*625+v),0,625);
near(get('offset').bpm,96);near(get('offset').end,-80);near(get('offset').jitter,0);
near(get('speed').bpm,100);near(get('speed').jitter,0);
near(get('jitter').bpm,96);near(get('jitter').jitter,70);
assert.throws(()=>measure([],0,625));
assert.throws(()=>measure(Array(8).fill(1000),0,625));
console.log('PASS: 819 synthetic affine traces, three contrasting examples, invalid inputs.');
