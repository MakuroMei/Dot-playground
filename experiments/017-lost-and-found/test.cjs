'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const script=html.match(/<script id="logic">([\s\S]*?)<\/script>/)[1];
const {desk,newCase,ask,returnBag,perfect,cases}=vm.runInNewContext(script+'\n;({desk,newCase,ask,returnBag,perfect,cases})');
'use strict';
// Independent bottom-up finite-state solver. Each digit is mismatch count capped at 2 (eliminated).
const pop=x=>x.toString(2).replace(/0/g,"").length;
function classify(rows){
 const pow=[1,3,9,27],trans=Array.from({length:81},()=>Array(10)),win0=new Uint8Array(81);
 for(let s=0;s<81;s++){
  const e=pow.map(p=>Math.floor(s/p)%3);
  win0[s]=e.filter(x=>x<2).length<=1?1:0;
  for(let q=0;q<5;q++)for(let a=0;a<2;a++)
   trans[s][2*q+a]=e.reduce((sum,x,i)=>sum+Math.min(2,x+(((rows[i]>>q)&1)!==a?1:0))*pow[i],0);
 }
 let win=win0;
 for(let k=1;k<=9;k++){
  const next=win0.slice(),open=[];
  for(let s=0;s<81;s++)if(!next[s])for(let q=0;q<5;q++){
   if(win[trans[s][q*2]]&&win[trans[s][q*2+1]]){
    next[s]=1;if(s===0)open.push(q);else break;
   }
  }
  if(next[0])return {min:k,open,distinct:rows.every((r,i)=>rows.slice(i+1).every(t=>pop(r^t)>=3))};
  win=next;
 }
 throw Error('No classification within 9');
}
function enumerate(){
 let cnt={},examples={};
 for(let i=1;i<30;i++)for(let j=i+1;j<31;j++)for(let k=j+1;k<32;k++){
  const rows=[0,i,j,k],{min,open,distinct}=classify(rows);
  const key=min+'/'+Number(distinct)+'/'+open.length;
  cnt[key]=(cnt[key]||0)+1;if(!examples[key])examples[key]={rows,open};
 }
 return {cnt,examples};
}

let checked=0,traces=0;const eq=(actual,expected)=>{assert.equal(actual,expected);checked++};
for(let i=1;i<30;i++)for(let j=i+1;j<31;j++)for(let k=j+1;k<32;k++){
 const rows=[0,i,j,k],x=classify(rows),d=desk(rows,5);
 eq(d.min(d.full,0,false,9),x.min);
 eq(String(d.plan(d.full,0,x.min)),String(x.open));
}
const totals=enumerate().cnt;
eq(Object.entries(totals).filter(([k])=>k.startsWith('5/')).reduce((n,[,v])=>n+v,0),4175);
eq(Object.entries(totals).filter(([k])=>k.startsWith('7/')).reduce((n,[,v])=>n+v,0),320);
eq(totals['5/1/5'],15);
for(let c=0;c<3;c++){
 const goal=[5,5,7][c],rows=cases[c];
 for(let hidden=0;hidden<4;hidden++)for(let wrong=0;wrong<=goal;wrong++){
  const rng=[(hidden+.5)/4,(wrong+.5)/(goal+1)];
  const s=newCase(c,()=>rng.shift());eq(s.target,goal);eq(s.hidden,hidden);eq(s.wrong,wrong);
  const plan=perfect(s);eq(s.history.length,0);eq(s.a,15);
  for(const h of plan){
   eq(ask(s,h.j),true);
   const mismatches=rows.map(row=>s.history.filter(x=>((row>>x.j)&1)!==x.value).length);
   eq(s.a,mismatches.reduce((mask,n,i)=>mask|(n===0?1<<i:0),0));
   eq(s.b,mismatches.reduce((mask,n,i)=>mask|(n===1?1<<i:0),0));
   eq(h.value,s.history.at(-1).value);
  }
  eq(s.a|s.b,1<<hidden);eq(plan.length<=goal,true);eq(s.history.filter(x=>x.value!==x.truth).length,wrong>0&&wrong<=plan.length?1:0);
  eq(returnBag(s,(hidden+1)%4),false);eq(returnBag(s,hidden),true);eq(ask(s,0),false);eq(returnBag(s,hidden),false);traces++;
 }
}
const s=newCase(0,()=>0);
eq(ask(s,-1),false);eq(ask(s,5),false);eq(returnBag(s,4),false);
for(let i=0;i<12;i++)eq(ask(s,0),true);
eq(ask(s,0),false);eq(s.history.length,12);eq(returnBag(s,0),true);
const lucky=newCase(0,()=>0);eq(returnBag(lucky,1),true);eq(lucky.returned===lucky.hidden,false);
let seed=113;
const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
let previous=null;for(let i=0;i<64;i++){
 const s=newCase(3,rng,previous);eq(new Set(s.rows).size,4);eq(String(s.rows)!==String(previous),true);eq(s.target,classify(s.rows).min);
 for(const h of perfect(s))eq(ask(s,h.j),true);
 eq(s.a|s.b,1<<s.hidden);previous=s.rows;
}
console.log(checked+' assertions, '+traces+' fixed-case complete traces, 64 generated cases; 4,495 normalized sets cross-checked');
