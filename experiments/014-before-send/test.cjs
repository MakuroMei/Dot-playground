const { readFileSync } = require("node:fs");
const html = readFileSync(require("node:path").join(__dirname,"index.html"),"utf8");
(async (html)=>{
  class Element {
    constructor(){this.textContent="";this.children=[];this.handlers={};}
    append(e){this.children.push(e);}
    replaceChildren(){this.children=[];}
    addEventListener(k,v){this.handlers[k]=v;}
  }
  const nodes=Object.fromEntries(["pick","demo","clear","status","report"].map(k=>[k,new Element()]));
  const doc={getElementById:k=>nodes[k],createElement:()=>new Element()};
  const make=(name,a)=>({name,size:a.length,slice:(start,end)=>({arrayBuffer:async()=>Uint8Array.from(a.slice(start,end)).buffer})});
  const fakeFile=function(strings,name){return make(name,Array.from(strings.join(""),c=>c.charCodeAt(0)));};
  const {inspect,run,bucket}=new Function("document","File",html.split("<script>")[1].split("</script>")[0]+"\nreturn {inspect,run,bucket};")(doc,fakeFile);
  let checks=0;
  function eq(a,b,msg){if(JSON.stringify(a)!==JSON.stringify(b))throw Error(msg); checks++;}
  const bad={name:"讀不到",size:1,slice:()=>({arrayBuffer:async()=>{throw Error("gone");}})};
  const short={name:"少讀",size:2,slice:()=>({arrayBuffer:async()=>new Uint8Array(1).buffer})};
  const a=make("甲",[0,31]), b=make("乙",[1,0]), c=make("<b>甲的副本</b>",[0,31]), d=make("甲",[0,30]), z=make("空",[]), q=make("也空",[]);
  eq(bucket([0,31]),bucket([1,0]),"purpose-built speed-key collision");
  const got=await inspect([a,b,c,d,z,q,bad,short]);
  eq(got.groups.map(g=>g.map(x=>x.n)),[[1,3],[2],[4],[5,6]],"exact grouping and stable positions");
  eq(got.failed.map(x=>x.n),[7,8],"read error and short read not labeled unique");
  eq(await inspect([]),{groups:[],failed:[]},"empty input");
  for(const list of [Array(41).fill(z),[{size:512*1024*1024+1}]]){
    let msg="";try{await inspect(list);}catch(err){msg=err.message;}
    eq(msg.includes("512 MiB"),true,"cap without file read");
  }
  eq((await inspect(Array(40).fill(z))).groups[0].length,40,"exact 40 cap accepted");
  eq(await inspect([a],()=>true),null,"stale scope aborts");
  await run([a,b,c,bad]);
  eq(nodes.status.textContent.includes("已讀取 3／4"),true,"UI status");
  eq(nodes.report.children.length,4,"duplicate, singleton and error sections");
  eq(nodes.report.children[1].children[1].children[1].textContent.includes("<b>"),true,"literal filename using textContent");
  nodes.pick.files=[d];nodes.pick.handlers.change();await new Promise(resolve=>setTimeout(resolve,0));
  eq(nodes.pick.value,"","file input reset to allow reselect");
  eq(nodes.status.textContent.includes("已讀取 1／1"),true,"file selection event");
  nodes.demo.handlers.click();await new Promise(resolve=>setTimeout(resolve,0));
  eq(nodes.status.textContent.startsWith("示範："),true,"demo event");
  eq(nodes.status.textContent.includes("1 份"),true,"demo copy count");
  let release;
  const slow={name:"等一下",size:1,slice:()=>({arrayBuffer:()=>new Promise(r=>{release=r;})})};
  const old=run([slow,a]);
  nodes.clear.handlers.click();release(Uint8Array.from([1]).buffer);await old;
  eq(nodes.status.textContent,"已清除結果。","clear prevents stale status");
  eq(nodes.report.children.length,0,"clear prevents stale report");
  const older=run([slow]);await run([a,b]);release(Uint8Array.from([1]).buffer);await older;
  eq(nodes.status.textContent.includes("已讀取 2／2"),true,"new selection supersedes old work");
  const chunk=1024*1024;
  const big=new Uint8Array(chunk+3);big[chunk-1]=9;big[chunk+1]=7;
  const altered=big.slice();altered[chunk+1]=8;
  let largest=0,reads=0;
  function measured(name,bytes){
    return {name,size:bytes.length,slice:(a,b)=>({arrayBuffer:async()=>{largest=Math.max(largest,b-a);reads++;return bytes.slice(a,b).buffer;}})};
  }
  const cross=await inspect([measured("大檔A",big),measured("大檔B",altered),measured("大檔C",big)]);
  eq(cross.groups.map(g=>g.map(x=>x.n)),[[1,3],[2]],"cross-chunk exact equality");
  eq(largest,chunk,"never reads more than 1 MiB per slice");
  eq(reads,10,"three fingerprints plus two full re-read comparisons");
  let capReads=0;const zeroChunk=new ArrayBuffer(chunk);
  const capFile={name:"容量上限",size:512*chunk,slice:(a,b)=>({arrayBuffer:async()=>{eq(b-a,chunk,"bounded slice at cap");capReads++;return zeroChunk;}})};
  eq((await inspect([capFile])).groups[0][0].size,512*chunk,"exact 512 MiB cap accepted");
  eq(capReads,512,"full file fingerprint at cap");
  let seen=0;
  const flaky={name:"變動",size:2,slice:()=>({arrayBuffer:async()=>{if(seen++)throw Error("gone");return new Uint8Array([0,31]).buffer;}})};
  let msg="";try{await inspect([a,flaky]);}catch(err){msg=err.message;}
  eq(msg.includes("未產生結果"),true,"failed verification is never certified");
  eq(nodes.report.children[0].textContent.includes("位元組"),false,"latest unique-only result has no saving claim");
  for(let seed=0;seed<96;seed++){
    const expected=new Map();
    const fixtures=Array.from({length:32},(_,i)=>{
      const bytes=Array.from({length:(i+seed)%4},(_,j)=>(seed*13+i*7+j*2)%11);
      const key=JSON.stringify(bytes);
      if(!expected.has(key))expected.set(key,[]);
      expected.get(key).push(i+1);
      return make("同名",bytes);
    });
    eq((await inspect(fixtures)).groups.map(g=>g.map(x=>x.n)),[...expected.values()],"independent byte-string oracle "+seed);
  }
  return checks;
})(html).then(n=>console.log(n+" assertions passed")).catch(e=>{console.error(e);process.exitCode=1;});
