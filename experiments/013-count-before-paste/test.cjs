'use strict';
// Node 20+ or a JS isolate with TextEncoder and Intl.Segmenter.
// In Node: node count-before-paste-test.cjs
function run(html) {
  let passed=0;
  const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify({a,b}));passed++};
  const has=(a,b)=>eq(a.includes(b),true);
  const el=()=>({value:'',textContent:'',children:[],attrs:{},events:{},
    setAttribute(k,v){this.attrs[k]=v},replaceChildren(){this.children=[]},
    appendChild(x){this.children.push(...(x.fragment?x.children:[x]))},
    addEventListener(k,f){this.events[k]=f}});
  const nodes=Object.fromEntries(['src','lim','rows','summary','sample','clear','rule','only'].map(k=>[k,el()]));
  const get=k=>nodes[k];get('lim').value='60';get('rule').value='all';
  const dom={getElementById:get,createElement:el,createDocumentFragment:()=>Object.assign(el(),{fragment:true})};
  // Minimal adapter for isolates without the browser/Node TextEncoder (well-formed strings in these fixtures).
  const UTF8=typeof TextEncoder==='function'?TextEncoder:class {
    encode(text) {
      const uri=encodeURIComponent(text);
      return {length: uri.replace(/%[0-9A-F]{2}/g,'_').length};
    }
  };
  const js=html.split('<script>')[1].split('</script>')[0];
  const funcs=new Function('document','Intl','TextEncoder',js+'\nreturn {measure,render}')(dom,Intl,UTF8);
  const m=funcs.measure;
  eq(m('A'.repeat(59)+'🙂'),[61,60,63,60]);
  eq(m('A'.repeat(59)+'e\u0301'),[61,61,62,60]);
  eq(m('A'.repeat(59)+'中'),[60,60,62,60]);
  eq(m('A'.repeat(60)+' '),[61,61,61,61]);
  eq(m('🇹🇼'),[4,2,8,1]);
  eq(m('👩‍💻'),[5,3,11,1]);
  eq(m(''),[0,0,0,0]);eq(m('<b>字</b>'),[8,8,10,8]);
  has(get('summary').textContent,'貼上文字');
  get('sample').events.click();
  eq(get('rows').children.length,4);
  has(get('rows').children[0].textContent,'UTF-16 單元 61（超 1）');
  has(get('rows').children[0].textContent,'Unicode 碼點 60（剛好）');
  has(get('rows').children[1].textContent,'字素叢集 60（剛好）');
  has(get('rows').children[3].textContent,'行尾有空白');
  has(get('summary').textContent,'4 行；4 行至少');
  get('lim').value='0';get('lim').events.input();
  eq(get('rows').children.length,0);eq(get('lim').attrs['aria-invalid'],'true');
  get('lim').value='61';get('lim').events.input();
  eq(get('lim').attrs['aria-invalid'],'false');
  has(get('summary').textContent,'4 行；3 行至少');
  get('lim').value='60';get('rule').value='1';get('only').checked=true;get('rule').events.change();
  eq(get('rows').children.length,2);
  has(get('summary').textContent,'2 行Unicode 碼點超過 60');
  get('rule').value='2';get('rule').events.change();eq(get('rows').children.length,4);
  get('rule').value='3';get('rule').events.change();eq(get('rows').children.length,1);
  get('only').checked=false;get('only').events.change();eq(get('rows').children.length,4);
  get('src').value='a\u00a0';get('src').events.input();has(get('rows').children[0].textContent,'行尾有空白');
  get('rule').value='all';get('rule').events.change();
  get('src').value='x\n\n';get('src').events.input();
  eq(get('rows').children.length,3);
  has(get('rows').children[2].textContent,'空行');
  get('src').value='x'.repeat(16001);get('src').events.input();
  has(get('summary').textContent,'16,000');
  eq(get('rows').children.length,0);
  eq(get('src').value.length,16001);
  get('src').value='x\n'.repeat(200);get('src').events.input();
  has(get('summary').textContent,'200 行');
  get('clear').events.click();eq(get('src').value,'');eq(get('rows').children.length,0);
  if(typeof TextEncoder==='function')eq(m('\ud800'),[1,1,3,1]);
  const old=new Function('document','Intl','TextEncoder',js+'\nreturn {measure}')(dom,{},UTF8);
  eq(old.measure('中'),[1,1,3,null]);
  return passed;
}
if(typeof require==='function'){
  const fs=require('node:fs'),path=require('node:path');
  console.log(run(fs.readFileSync(path.join(__dirname,'index.html'),'utf8'))+' assertions passed');
}
