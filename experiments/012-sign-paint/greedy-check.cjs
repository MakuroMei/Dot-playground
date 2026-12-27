'use strict';
const N=1<<16, full=N-1;
const bits=s=>[...s].reduce((m,x,i)=>m+(x==='1'?(1<<i):0),0);
const str=n=>Array.from({length:16},(_,i)=>String((n>>i)&1)).join('');
const pc=new Uint8Array(N);for(let i=1;i<N;i++)pc[i]=pc[i>>1]+(i&1);
const tools=[];
for(let r=0;r<4;r++)for(let c=0;c<4;c++){
 const i=4*r+c;
 tools.push(['單格',r,c,1<<i]);
 if(!c)tools.push(['橫列',r,c,15<<i]);
 if(!r)tools.push(['直欄',r,c,4369<<c]);
 if(r<3&&c<3)tools.push(['方印',r,c,51<<i]);
}
const moves=tools.flatMap(([t,r,c,m])=>[0,1].map(ink=>({t,r:r+1,c:c+1,m,ink,fill:ink?m:0})));
const apply=(s,v)=>(s&~v.m)|v.fill;
function distances(g){
 const d=new Int8Array(N).fill(-1),q=new Uint16Array(N);
 d[g]=0;q[0]=g;let n=1;
 for(let j=0;j<n;j++){
  const y=q[j];
  for(const {m,fill} of moves)if((y&m)===fill){
   const outside=y&~m;
   for(let sub=m;;sub=(sub-1)&m){
    const x=outside|sub;
    if(d[x]<0){d[x]=d[y]+1;q[n++]=x;}
    if(!sub)break;
   }
  }
 }
 if(n!==N)throw Error('expected full state space');
 return d;
}
function checkAll(g,d){
 for(let s=0;s<N;s++){
  if(s===g){if(d[s]!==0)throw Error('goal');continue;}
  let best=127;
  for(const v of moves){const x=apply(s,v);if(x!==s)best=Math.min(best,1+d[x]);}
  if(best!==d[s])throw Error('Bellman mismatch');
 }
}
function inspect(s,g,d){
 const memo=new Map([[g,[0,0]]]), miss=x=>pc[x^g];
 const succ=x=>moves.map(v=>[apply(x,v),v]).filter(([y])=>y!==x);
 function greedy(x){
  if(memo.has(x))return memo.get(x);
  const edges=succ(x), low=Math.min(...edges.map(([y])=>miss(y)));
  if(low>=miss(x))throw Error('single-cell move always improves');
  const sub=edges.filter(([y])=>miss(y)===low).map(([y])=>greedy(y));
  const ans=[1+Math.min(...sub.map(z=>z[0])),1+Math.max(...sub.map(z=>z[1]))];
  memo.set(x,ans);return ans;
 }
 const edges=succ(s);
 const opts=edges.filter(([y])=>d[y]===d[s]-1);
 const low=Math.min(...edges.map(([y])=>miss(y)));
 const fmt=([y,{t,r,c,ink}])=>({t,r,c,ink,matched:16-miss(y),total:1+d[y],after:str(y)});
 const summary={start:str(s),goal:str(g),match:16-miss(s),optimal:d[s],greedy:greedy(s),optimalFirst:opts.map(fmt),greedyFirst:edges.filter(([y])=>miss(y)===low).map(fmt)};
 return summary;
}
const levels=[['1000000110111011','1100111110000011'],['1111101101001110','0100110100111110'],['0100110111110000','0111110000011110']];

// Run: node sign-paint-greedy-check.cjs /path/to/experiments/012-sign-paint/index.html
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(process.argv[2]||require('node:path').join(__dirname,'index.html'),'utf8');
const shipped=source.match(/<script>([\s\S]*?)const \$=id/)[1];
const released=new Function(shipped+'\nreturn {read,shortest,tool,set,levels,replayStates}')();
const start='1111000100011101', target='0011111110100001';
const s=bits(start),g=bits(target),d=distances(g);
assert.equal(released.levels[3].start,s);assert.equal(released.levels[3].goal,g);
checkAll(g,d);
const result=inspect(s,g,d);
const f=(s,g,protect)=>released.shortest(released.read(s),released.read(g),protect);
assert.equal(result.optimal,5);assert.equal(f(start,target,false),5);
assert.equal(f(start,target,true),6);
assert.equal(result.optimalFirst.length,1);
assert.deepEqual(result.optimalFirst[0],{t:'直欄',r:1,c:1,ink:0,matched:8,total:5,after:'0111000100010101'});
assert.equal(result.greedyFirst.length,1);
assert.deepEqual(result.greedyFirst[0],{t:'橫列',r:2,c:1,ink:1,matched:9,total:6,after:'1111111100011101'});
assert.equal(1+f(result.greedyFirst[0].after,target,false),6);
assert.deepEqual(result.greedy,[7,7]);
function witness(x){
 const plan=[];
 while(x!==g){
  const v=moves.find(v=>d[apply(x,v)]===d[x]-1);
  if(!v)throw Error('no witness');
  x=apply(x,v);
  plan.push({brush:v.t,row:v.r,col:v.c,ink:v.ink,board:str(x),matching:16-pc[x^g]});
 }
 return plan;
}
console.log(JSON.stringify({result,optimalSolution:witness(s),finishAfterTemptingOpening:witness(bits(result.greedyFirst[0].after))},null,2));
