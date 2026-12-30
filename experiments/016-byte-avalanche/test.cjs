'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'index.html'),'utf8').split('<script>')[1].split('</script>')[0];
const {blocks,analyze,sample}=new Function(src.split('const $=id')[0]+'\nreturn {blocks,analyze,sample}')();
let cases=0;
function reference(a,kind){
 if(kind==='fixed')return Array.from({length:Math.ceil(a.length/1024)},(_,i)=>[i*1024,Math.min(a.length,(i+1)*1024)]);
 const out=[];let start=0;
 for(let e=1;e<=a.length;e++){
  let cut=e===a.length||e-start===4096;
  if(!cut&&e-start>=512){
   // Recompute last 64 bytes directly, without rolling deletion.
   let h=0;for(let i=Math.max(0,e-64);i<e;i++)h=(Math.imul(h,16777619)+a[i])|0;
   cut=(h&1023)===0;
  }
  if(cut){out.push([start,e]);start=e;}
 }
 return out;
}
function check(a,b,kind){
 const ab=reference(a,kind),bb=reference(b,kind);
 assert.deepEqual(blocks(a,kind),ab);assert.deepEqual(blocks(b,kind),bb);
 const old=ab.map(([s,e])=>Buffer.from(a.subarray(s,e)));
 const expected=bb.reduce((n,[s,e])=>n+(old.some(x=>x.equals(Buffer.from(b.subarray(s,e))))?e-s:0),0);
 for(const r of [analyze(a,b,kind),analyze(a,b,kind,()=>0)]){
  assert.equal(r.reused,expected);assert.equal(r.needed,b.length-expected);
  const rebuilt=new Uint8Array(b.length);
  let next=0;
  for(const {start,end,old} of r.rows){
   assert.equal(start,next);assert.ok(end>start);next=end;
   if(old!==null){assert.ok(ab.some(([s,e])=>s===old&&e-s===end-start));rebuilt.set(a.subarray(old,old+end-start),start);}
   else rebuilt.set(b.subarray(start,end),start);
  }
  assert.equal(next,b.length);assert.deepEqual(rebuilt,b);
 }
 cases++;
}
for(const op of ['insert','remove','replace']){
 const [a,b]=sample(op);
 for(const k of ['fixed','rolling'])check(a,b,k);
}
for(const [op,fx,rl] of [['insert',130049,1640],['remove',130047,1638],['replace',1024,1639]]){
 const [a,b]=sample(op);assert.equal(analyze(a,b,'fixed').needed,fx);assert.equal(analyze(a,b,'rolling').needed,rl);
}
let seed=321;
const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;};
for(let trial=0;trial<64;trial++){
 const n=[0,1,511,512,1023,1024,1025,4096,4097,8193][trial%10];
 const a=Uint8Array.from({length:n},()=>trial%2?rnd()>>>24:7);
 const b=Uint8Array.from(a);if(b.length)b[rnd()%b.length]^=1;
 const c=Uint8Array.from([91,...a]);
 for(const k of ['fixed','rolling']){check(a,a,k);check(a,b,k);check(a,c,k);check(a,new Uint8Array(),k);check(new Uint8Array(),a,k);}
}
console.log(cases+' independent partition/oracle cases, exact reconstruction, forced hash collision, boundaries and demo totals passed');
