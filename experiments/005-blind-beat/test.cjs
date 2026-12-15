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

// Exercise the actual scheduler, including a temporary gap before cue 3.
function frames(hz,bpm,stall=false){
  const els=new Map();
  const document={
    getElementById(id){
      if(!els.has(id))els.set(id,{classList:{add(){},remove(){}},addEventListener(){},focus(){},disabled:id==='tap',value:bpm});
      return els.get(id);
    },addEventListener(){}
  };
  const ui=vm.runInNewContext(src.split('<script>')[1].split('</script>')[0]+'\n({start,tick,get:()=>run,measure})',
    {document,performance:{now:()=>0},requestAnimationFrame:()=>1,cancelAnimationFrame(){}});
  ui.start();const cues=[];
  for(let i=1;i<900&&ui.get()&&cues.length<5;i++){
    const t=i*1000/hz;
    if(stall&&t>=1650&&t<1760)continue;
    const old=ui.get().shown;ui.tick(t);
    if(ui.get()?.shown>old)cues.push(t);
  }
  return {cues,run:ui.get(),phase:document.getElementById('phase').textContent,measure:ui.measure};
}
for(const hz of [30,60,90,120,144])for(const bpm of [72,96,120]){
  const {cues}=frames(hz,bpm), p=60000/bpm;
  assert.equal(cues.length,5);
  assert(Math.abs((cues[4]-cues[0])/4-p)<=250/hz+1e-9);
}
const f=frames(60,96), last=f.cues[4], p=(last-f.cues[0])/4;
const perfect=f.measure(Array.from({length:8},(_,i)=>last+(i+1)*p),last,625);
near(perfect.bpm,96);near(perfect.end,0);
const stalled=frames(60,96,true);
assert.equal(stalled.run,null);assert.equal(stalled.cues.length,2);assert.match(stalled.phase,/畫面延遲/);
console.log('PASS: 15 frame/tempo combinations, 60 Hz drift regression, stalled cue retry.');
