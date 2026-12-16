'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require('node:path').join(__dirname,'index.html'),'utf8').split('<script>')[1].split('let split=')[0];
const {color,linear,contrast,ceiling,safest,sharedGray,label}=vm.runInNewContext(src+'\n({color,linear,contrast,ceiling,safest,sharedGray,label})');
const a=color('#121212'),b=color('#FAFAFA'),black=color('000000'),white=color('FFFFFF');
assert.equal(color('  aBcDeF  ').hex,'#ABCDEF');
for(const input of ['#ABC','#F00F0000','z77777','##000000','var(--test)'])assert.equal(color(input),null);
assert(Math.abs(ceiling(a.l,b.l)-4.236527)<.000001);
assert.equal(ceiling(0,0),21);
assert.equal(ceiling(1,1),21);
assert.equal(contrast(0,1),21);
assert.equal(safest(a).hex,'#FFFFFF');
assert.equal(safest(b).hex,'#000000');
assert.equal(sharedGray(a,b),null);
assert.equal(sharedGray(black,white),'#757575');
assert.match(label(4.49999),/未達標/);
for(const hex of ['#757575','#767676'])for(const bg of [black,white])assert(contrast(bg.l,color(hex).l)>=4.5);
assert(contrast(white.l,color('#777777').l)<4.5);
// Enumerate all opaque 8-bit sRGB colors for the two fixed presets.
function enumerate(p,q){
  const table=Array.from({length:256},(_,i)=>linear(i));
  const hi=Math.max(p,q)+.05,lo=Math.min(p,q)+.05;
  let max=0,pass=0;
  for(let i=0;i<256;i++)for(let j=0;j<256;j++){
    const rg=table[i]*.2126+table[j]*.7152+.05;
    for(let k=0;k<256;k++){
      const c=rg+table[k]*.0722;
      const score=Math.min(Math.max(c/lo,lo/c),Math.max(c/hi,hi/c));
      max=Math.max(max,score);if(score>=4.5)pass++;
    }
  }
  return {max,pass};
}
const near=enumerate(a.l,b.l),ends=enumerate(0,1);
assert.equal(near.pass,0);assert.equal(ends.pass,292107);
assert(near.max<=ceiling(a.l,b.l)&&ceiling(a.l,b.l)-near.max<.000001);
console.log('PASS: input/bound/presets/unrounded decisions; 2 × 16,777,216 foregrounds.');
