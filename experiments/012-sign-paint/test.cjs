'use strict';
const check=(v,l)=>{if(!v)throw new Error(l);checks++};let checks=0;
function run(html){
 class Element{
  constructor(){this.value='';this.children=[];this.events={};this.textContent='';this.attributes={};}
  appendChild(x){this.children.push(x)}
  addEventListener(k,f){this.events[k]=f}
  setAttribute(k,v){this.attributes[k]=v}
  fire(k='click'){if(k==='click'&&this.disabled)return;this.events[k]();}
 }
 const elems=new Map();
 const document={getElementById(id){if(!elems.has(id))elems.set(id,new Element());return elems.get(id)},createElement:()=>new Element()};
 const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 const app=new Function('document',script+'\nreturn {levels,tool,set,spoiled,moves,newOrder,shortest,replayStates,paths,view:()=>({state,sel,h:history.length})}')(document);
 // Independent model: arrays of cell indexes and strings, not the page's bit-mask transitions.
 const X=[], Y=[];
 for(let r=0;r<4;r++)for(let c=0;c<4;c++){
  const i=r*4+c;X.push([i]);
  if(c===0)X.push([i,i+1,i+2,i+3]);
  if(r===0)X.push([i,i+4,i+8,i+12]);
  if(r<3&&c<3)X.push([i,i+1,i+4,i+5]);
  Y.push([[i],Array.from({length:4},(_,j)=>4*r+j),Array.from({length:4},(_,j)=>4*j+c),r<3&&c<3?[i,i+1,i+4,i+5]:[]]);
 }
 for(let i=0;i<16;i++)for(let k=0;k<4;k++){
  const m=Y[i][k].reduce((x,j)=>x+2**j,0);
  check(app.tool(k,i)===m,'stencil placement '+i+','+k);
 }
 check(X.length===33&&app.moves.length===66,'33 unique footprints, two colors');
 const str=n=>Array.from({length:16},(_,i)=>String((n>>>i)&1)).join('');
 function search(start,goal,keep) {
  const queue=[start],depth=new Map([[start,0]]);
  for(let p=0;p<queue.length;p++){
   const s=queue[p],d=depth.get(s);if(s===goal)return d;
   for(const cells of X)for(const ink of ['0','1']){
    if(keep&&cells.some(i=>s[i]===goal[i]&&ink!==goal[i]))continue;
    let t=s.split('');for(const i of cells)t[i]=ink;t=t.join('');
    if(!depth.has(t)){depth.set(t,d+1);queue.push(t);}
   }
  }
 }
 for(const l of app.levels){
  const a=search(str(l.start),str(l.goal),false),b=search(str(l.start),str(l.goal),true);
  check(a===l.best&&b===l.careful&&a<b,'certified '+l.name);
 }
 for(let seed=1;seed<=3;seed++){
  let s=seed;
  const random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/2**32;};
  const l=app.newOrder(random);
  check(l.start!==l.goal&&l.best>0,'nontrivial generated order');
  check(search(str(l.start),str(l.goal),false)===l.best,'generated ordinary optimum');
  check(search(str(l.start),str(l.goal),true)===l.careful,'generated protected optimum');
 }
 const $=id=>elems.get(id),tap=i=>$('actual').children[i].fire();
 const pick=(kind,ink,i)=>{$('brush').value=String(kind);$('brush').fire('change');$('ink').value=String(ink);$('ink').fire('change');tap(i);};
 check($('target').children.length===16&&$('apply').disabled,'initial 16 + disabled');
 pick(3,1,15);
 check($('apply').disabled&&$('status').textContent.includes('放不下'),'bottom right cannot anchor stamp');
 pick(0,1,1);
 check(app.view().h===0&&!$('apply').disabled,'preview does not paint');
 $('apply').fire();
 check(app.view().h===1&&app.view().sel===-1,'applied and cleared');
 $('undo').fire();
 check(app.view().h===0&&app.view().state===app.levels[0].start,'undo exact state');
 pick(0,1,1);$('apply').fire();pick(0,0,12);$('apply').fire();pick(3,0,6);
 check($('status').textContent.includes('蓋掉 1 格'),'preview discloses right pixel');
 $('apply').fire();pick(1,1,4);$('apply').fire();
 check(app.view().h===4&&app.view().state===app.levels[0].goal&&$('status').textContent.includes('最少'),'four-move solution');
 $('reveal').open=true;$('care').checked=true;$('care').fire('change');
 check(!$('reveal').open&&app.view().h===0,'mode resets and hides answer');
 pick(0,1,1);$('apply').fire();pick(0,0,12);$('apply').fire();pick(3,0,6);
 check($('apply').disabled&&$('status').textContent.includes('保護模式擋下'),'protected is enforced');
 const h=app.view().h;$('apply').events.click();check(app.view().h===h,'handler still refuses disabled');
 $('stage').value='2';$('stage').fire('change');
 check(app.view().state===app.levels[2].start&&$('answer').textContent.includes('8 筆'),'stage change');
 $('care').checked=false;$('care').fire('change');
 $('stage').value='3';$('stage').fire('change');
 const challenge=app.levels[3];
 check(!$('challenge').hidden&&$('comparison').hidden,'challenge has no spoiler');
 check($('status').textContent.includes('6／16 格'),'start match');
 for(let k=0;k<app.paths.length;k++){
  const states=app.replayStates[k];
  check(states[0]===challenge.start&&states.at(-1)===challenge.goal,'witness reaches goal');
  check(states.every((x,i)=>i===0||x!==states[i-1]),'no wasted strokes');
  check(states.length===k+6,'5 vs 6 strokes');
  for(const [kind,i,ink] of app.paths[k]){pick(kind,ink,i);$('apply').fire();}
  check(app.view().state===challenge.goal&&app.view().h===k+5&&!$('comparison').hidden,'challenge solved');
  if(k===0){
   $('comparison').open=true;
   $('replay-next').fire();check($('route-a-note').textContent.includes('8／16')&&$('route-b-note').textContent.includes('9／16'),'first steps');
   for(let j=0;j<5;j++)$('replay-next').fire();
   check(!$('replay-result').hidden&&$('replay-next').disabled,'comparison conclusion');
   check(app.view().h===5&&app.view().state===challenge.goal,'replay does not alter player');
   $('replay-back').fire();check($('replay-result').hidden,'back hides result');
   $('undo').fire();check($('comparison').hidden&&!$('comparison').open&&$('replay-step').textContent==='0／6 筆','undo closes replay');
  }
  $('reset').fire();
 }
 $('random').fire();check($('stage').value==='4'&&app.levels.length===5&&app.view().h===0,'draw random order');
 const fresh=app.levels[4];$('care').checked=false;$('care').fire('change');
 check(app.view().state===fresh.start&&app.levels[4]===fresh,'same random board on mode change');
 $('random').fire();check(app.levels.length===5&&app.levels[4]!==fresh&&app.levels[3]===challenge,'replace generated board');
 return checks;
}
if(typeof require==='function'){
 const fs=require('node:fs'),path=require('node:path');
 console.log(run(fs.readFileSync(path.join(__dirname,'index.html'),'utf8'))+' assertions passed');
}
