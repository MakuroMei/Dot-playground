"use strict";
const fake=()=>({events:{},children:[],files:[],textContent:"",value:"",
 addEventListener(k,f){this.events[k]=f;},append(...x){this.children.push(...x);},replaceChildren(){this.children=[];}});
const elements=new Map();
const doc={createElement:fake,getElementById(k){if(!elements.has(k))elements.set(k,fake());return elements.get(k);}};
async function test(html) {
  const code=html.split("<script>")[1].split("</script>")[0];
  const {diff}=new Function("document",code+"\nreturn LayerCompare;")(doc);
  let assertions=0;
  const eq=(a,b)=>{assertions++;if(JSON.stringify(a)!==JSON.stringify(b))
      throw Error("Expected "+JSON.stringify(b)+", got "+JSON.stringify(a));};
  const throws=f=>{let hit=false;try{f()}catch{hit=true}eq(hit,true);};
  const mk=(arr)=>({canvas:{width:320,height:200},layers:arr.map((v,i)=>({id:i+1,v}))});
  function* perm(xs){if(!xs.length){yield[];return;}
    for(let i=0;i<xs.length;i++)for(const tail of perm(xs.filter((x,j)=>j!==i)))yield[xs[i],...tail];
  }
  const base=[0,1,2,3,4,5],a=mk(base);
  for(const p of perm(base))for(let position=0;position<=p.length;position++){
    const rev=p.slice();rev.splice(position,0,6);
    const r=diff(a,mk(rev));
    let ref=0;
    for(const i of p)for(const j of p)if(i<j&&p.indexOf(i)>p.indexOf(j))ref++;
    eq(r.same.length,6);eq(r.inversions,ref);eq(r.oldOnly.length,0);eq(r.newOnly[0].i,position);
    eq(r.renamed.map(m=>m.from.i),base.filter(i=>rev.indexOf(i)!==i));
  }
  eq(diff(mk([0,0,1]),mk([0,1,0])).duplicates.length,1);
  eq(diff(mk([0,1,2]),mk([0,2])).oldOnly[0].id,"2");
  eq(diff(mk(["a  b"]),mk(["a b"])).same.length,0);
  eq(diff(mk([{x:1,y:2}]),mk([{y:2,x:1}])).same.length,1);
  eq(diff(mk([[1,2]]),mk([[2,1]])).same.length,0);
  eq(diff(a,{...a,canvas:{width:200,height:320}}).canvas,"different");
  eq(diff(a,{layers:a.layers}).canvas,"unknown");
  throws(()=>diff({},a));throws(()=>diff({layers:[{id:1},{id:"1"}]},a));
  throws(()=>diff(mk([2**53]),a));throws(()=>diff(mk(Array(501).fill(0)),a));
  throws(()=>diff(mk([JSON.parse("[".repeat(32)+"0"+"]".repeat(32))]),a));
  const original=mk(Array.from({length:82},(_,i)=>i));
  const inserted=mk([-1,...Array.from({length:82},(_,i)=>i)]);
  const shift=diff(original,inserted);
  eq(shift.same.length,82);eq(shift.renamed.length,82);eq(shift.inversions,0);eq(shift.newOnly.map(x=>x.id),["1"]);
  const ui=(id)=>elements.get(id);
  ui("demo").events.click();eq(ui("status").textContent,"確認內容相同 3 層（改號 2 層）。只計確定配對的圖層：相對順序反轉 0 對。");
  eq(ui("result").children.length,2);
  ui("clear").events.click();eq(ui("result").children.length,0);
  await ui("compare").events.click();eq(ui("status").textContent,"請選取兩份不超過 512 KiB 的 JSON。");
  const file=v=>({size:10,text:async()=>JSON.stringify(v)});
  ui("left").files=[file(mk([0]))];ui("right").files=[file(mk([1]))];
  await ui("compare").events.click();eq(ui("result").children.length,1);
  ui("right").files=[{size:10,text:async()=>"{"}];
  await ui("compare").events.click();eq(ui("status").textContent,"無法讀取 JSON，請選未壓縮的圖層檔。");
  eq(ui("result").children.length,0);
  let finish;
  ui("left").files=[{size:10,text:()=>new Promise(r=>{finish=r;})}];
  ui("right").files=[file(mk([1]))];
  const pending=ui("compare").events.click();ui("clear").events.click();
  finish(JSON.stringify(mk([1])));await pending;eq(ui("status").textContent,"");
  return assertions;
}
if(typeof module!=="undefined"&&require.main===module){
  const fs=require("node:fs"),path=require("node:path");
  test(fs.readFileSync(path.join(__dirname,"index.html"),"utf8")).then(n=>console.log(n+" assertions passed"));
}
