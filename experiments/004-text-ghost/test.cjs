'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname,'index.html'),'utf8');
const {identify,analyze,diff,samples}=vm.runInNewContext(html.split('<script>')[1].split('const $=')[0]+'\n({identify,analyze,diff,samples})');
for(const [symbol,code] of [['\u200b','U+200B'],['\u00a0','U+00A0'],['\u2067','U+2067'],['\u0000','U+0000'],['\uFE0F','U+FE0F'],['\u{E0100}','U+E0100'],['\u2800','U+2800']]){
  const c=identify(symbol);assert(c.name);assert.equal(c.code,code);
}
assert.equal(identify('🫠').code,'U+1FAE0');
assert.equal(identify('\u0301').glyph,'◌\u0301');
assert(!identify('嗨').name);
const eq=analyze(...samples.accent);
assert(!eq.same && eq.equivalent && eq.blocks.length);
assert.equal(analyze(...samples.accent,true).blocks.length,0);
assert(!analyze('Ａ','A',true).equivalent);
assert.equal(analyze(...samples.emoji).blocks.length,1);
assert(analyze('a'.repeat(12001),'a').tooLong);
assert(analyze('prefix'+'a'.repeat(1000)+'suffix','prefix'+'b'.repeat(1000)+'suffix').coarse);
assert.equal(analyze('🫠','🫠').left.length,1);
assert.equal(analyze('hello','hello').blocks.length,0);
const str=[''];
for(let k=1;k<=5;k++)for(let i=0;i<2**k;i++)str.push(i.toString(2).padStart(k,'0'));
// Independent un-memoized longest common subsequence; verify exact reconstruction too.
function lcs(a,b){
  if(!a.length||!b.length)return 0;
  return a[0]===b[0]?1+lcs(a.slice(1),b.slice(1)):
    Math.max(lcs(a.slice(1),b),lcs(a,b.slice(1)));
}
for(const a of str)for(const b of str){
  const r=diff([...a],[...b]);let i=0,j=0,added=0,removed=0,assembled='';
  for(const [as,ae,bs,be] of r.blocks){
    assert.equal(a.slice(i,as),b.slice(j,bs));
    assembled+=a.slice(i,as)+b.slice(bs,be);
    added+=be-bs;removed+=ae-as;i=ae;j=be;
  }
  assert.equal(assembled+a.slice(i),b);
  assert.equal(a.slice(i),b.slice(j));
  assert.equal(a.length+b.length-2*lcs(a,b),added+removed);
}
console.log('PASS: '+str.length**2+' oracle/reconstruction cases, Unicode, normalization, bounds.');
