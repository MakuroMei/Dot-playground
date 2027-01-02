'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/index.html','utf8').match(/<script id="logic">([\s\S]*?)<\/script>/)[1];
const {solve,greedy,normalize,actions,move,nextCar,key,randomBoard,cases,replay}=new Function(src+'\nreturn {solve,greedy,normalize,actions,move,nextCar,key,randomBoard,cases,replay}')();
// Independent shortest-cost search without automatic removal: free retrieval is an
// explicit edge in the same distance layer; moving any legal front car is cost 1.
function oracle(board,restricted=false){
 const root=board.map(x=>x.join('')).join('|'),seen=new Set([root]);let layer=[root],d=0;
 while(layer.length){
  const next=[],seenNext=new Set();
  for(let i=0;i<layer.length;i++){
   const s=layer[i],lanes=s.split('|'),n=8-lanes.join('').length;
   if(n===8)return d;
   const target=lanes.findIndex(x=>x.includes(String(n)));
   if(lanes[target].endsWith(String(n))){
    const copy=lanes.slice();copy[target]=copy[target].slice(0,-1);const dest=copy.join('|');
    if(!seen.has(dest)){seen.add(dest);layer.push(dest);}
   }
   for(let from=0;from<3;from++)if(lanes[from]&&(!restricted||from===target))for(let to=0;to<3;to++)if(to!==from&&lanes[to].length<3){
    const copy=lanes.slice();copy[to]+=copy[from].slice(-1);copy[from]=copy[from].slice(0,-1);const dest=copy.join('|');
    if(!seen.has(dest)&&!seenNext.has(dest)){seenNext.add(dest);next.push(dest);}
   }
  }
  layer=next.filter(s=>!seen.has(s));for(const s of layer)seen.add(s);d++;
 }
 return Infinity;
}
let counts={total:0,restrictedWorse:0,greedyWorse:0,uniqueProactive:0},hist={},verified=0;
function play(board,path,restricted){
 let {b,out}=normalize(board),departed=out.slice();
 for(const a of path){assert.ok(actions(b,restricted).some(x=>String(x)===String(a)));const r=move(b,...a);assert.ok(r);b=r.b;departed.push(...r.out);assert.ok(b.every(l=>l.length<=3));}
 assert.equal(b.flat().length,0);assert.deepEqual(departed,[1,2,3,4,5,6,7]);verified++;
}
function enumBoards(a,p=[]){
 if(a.length){for(let i=0;i<a.length;i++)enumBoards(a.filter((_,j)=>i!==j),[...p,a[i]]);return;}
 const board=[p.slice(0,3),p.slice(3,5),p.slice(5)],n=normalize(board).b,o=solve(board),r=solve(board,true),g=greedy(board);
 assert.equal(o.length,oracle(board));assert.equal(r.length,oracle(board,true));
 play(board,o,false);play(board,r,true);play(board,g,true);
 counts.total++;if(r.length>o.length)counts.restrictedWorse++;if(g.length>o.length)counts.greedyWorse++;
 if(r.length>o.length){
  const target=n.findIndex(l=>l.includes(nextCar(n))),best=actions(n).filter(a=>1+solve(move(n,...a).b).length===o.length);
  if(best.length===1&&best[0][0]!==target)counts.uniqueProactive++;
 }
 hist[o.length]=(hist[o.length]||0)+1;
}
enumBoards([1,2,3,4,5,6,7]);assert.deepEqual(counts,{total:5040,restrictedWorse:260,greedyWorse:1181,uniqueProactive:62});assert.deepEqual(hist,{0:210,1:666,2:1162,3:1348,4:982,5:506,6:150,7:16});
assert.deepEqual(cases.map(b=>[solve(b).length,solve(b,true).length,greedy(b).length]),[[2,2,3],[5,5,8],[4,5,6]]);
const trap=normalize(cases[2]).b,good=actions(trap).filter(a=>1+solve(move(trap,...a).b).length===4);assert.deepEqual(good,[[1,2]]);
assert.equal(trap[1].at(-1),3);assert.equal(nextCar(trap),2);
assert.equal(move(trap,0,0),null);assert.equal(move(trap,1,0),null);
assert.equal(replay(cases[2],solve(cases[2])).length,4);
let seed=27;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);let prev=null;
for(let i=0;i<64;i++){const b=randomBoard(rng,prev);assert.notEqual(key(b),prev);assert.deepEqual(b.flat().sort(),[1,2,3,4,5,6,7]);assert.ok(solve(b).length>=2);play(b,solve(b),false);prev=key(b);}
const constant=randomBoard(()=>0,key(randomBoard(()=>0)));assert.ok(solve(constant).length>=2);assert.notEqual(key(constant),key(randomBoard(()=>0)));
console.log('5,040 starting boards; independent zero-cost-edge solver matched unrestricted and blocker-only distances; '+verified+' full traces and 64 random boards. '+JSON.stringify(counts));
