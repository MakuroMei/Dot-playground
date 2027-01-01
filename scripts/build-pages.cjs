'use strict';
// Explicit allowlist: only the catalog's tested, public-safe, standalone HTML
// files plus the generated landing page and .nojekyll are published.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const docs = path.join(root, 'docs');
const check = process.argv.includes('--check');
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'pages-catalog.json'), 'utf8'));
const featurePath = path.join(root, 'pages-feature.json');
const feature = fs.existsSync(featurePath) ? JSON.parse(fs.readFileSync(featurePath, 'utf8')) : null;
const kinds = {game:'小遊戲',tool:'小工具',experiment:'實驗'};
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ids = new Set(), paths = new Set();
for (const e of catalog) {
 if (!/^\d{3,}$/.test(e.id) || ids.has(e.id) ||
     !/^(experiments\/[0-9]+-[a-z0-9-]+\/index\.html)$/.test(e.path) ||
     !e.path.startsWith('experiments/'+e.id+'-') || paths.has(e.path) ||
     !Object.hasOwn(kinds, e.kind) ||
     typeof e.title !== 'string' || !e.title.trim() || typeof e.summary !== 'string') throw Error('Invalid catalog entry: '+JSON.stringify(e));
 ids.add(e.id); paths.add(e.path);
}
const order = [...catalog].sort((a,b)=>Number(b.id)-Number(a.id));
if (feature !== null && (typeof feature !== 'object' || Array.isArray(feature) ||
 !ids.has(feature.id) || !ids.has(feature.atCatalogHead) || feature.id === feature.atCatalogHead ||
 typeof feature.note !== 'string' || !feature.note.trim() || [...feature.note].length > 100)) {
 throw Error('Invalid pages-feature.json');
}
const updated = feature && feature.atCatalogHead === order[0]?.id ? order.find(e => e.id === feature.id) : null;
const updateLink = updated ? '<p class="latest-update"><a href="'+esc(updated.path)+'">最近更新：'+esc(updated.title)+'</a> — '+esc(feature.note.trim())+'</p>' : '';
const cards = order.map((e,i)=>'<a class="card" data-kind="'+e.kind+'" href="'+esc(e.path)+'"><div class="chip"><span>'+kinds[e.kind]+'</span><span>#'+esc(e.id)+(i===0?' · NEW':'')+'</span></div><h2>'+esc(e.title)+'</h2><p>'+esc(e.summary)+'</p><span class="open">開啟作品 <span aria-hidden="true">›</span></span></a>').join('\n');
const html = `<!doctype html>
<html lang="zh-Hant-TW">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="Pou 的作品實驗室。小遊戲、工具與互動實驗。">
<title>Pou 的實驗室</title>
<style>
:root{color-scheme:dark;--bg:#111620;--card:#202b3a;--border:#44536b;--muted:#c2d0df;--accent:#f1d18e}*{box-sizing:border-box}
body{margin:0;background:radial-gradient(ellipse at 15% 0,#2a3b4c 0,transparent 40%),var(--bg);color:#f5f8ff;font:1rem/1.55 system-ui,sans-serif}main{max-width:72rem;margin:auto;padding:clamp(1rem,5vw,4rem)}.eyebrow{letter-spacing:.15em;font-size:.82rem;color:var(--accent);font-weight:600}h1{font-size:clamp(2.4rem,8vw,5.1rem);line-height:1.1;letter-spacing:-.035em;margin:.5rem 0 1rem}header p{max-width:32rem;color:var(--muted);margin:0 auto 1.5rem 0;font-size:1.05rem}.controls{margin:1.6rem 0;display:grid;gap:.8rem}.tabs{display:flex;gap:.45rem;flex-wrap:wrap}button,input{font:inherit;color:inherit;border:1px solid var(--border);border-radius:.65rem;background:#182132;min-height:44px}button{padding:.45rem .9rem;cursor:pointer}button[aria-pressed=true]{color:#171b20;background:var(--accent);border-color:var(--accent);font-weight:bold}.search{width:100%;max-width:30rem;padding:.6rem .8rem}button:focus-visible,input:focus-visible,a:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,15.5rem),1fr));gap:.85rem}.card{display:flex;flex-direction:column;gap:.5rem;border:1px solid var(--border);border-radius:1rem;padding:1.1rem;background:var(--card);color:inherit;text-decoration:none;min-height:12.6rem}.card:hover{border-color:var(--accent)}.chip{display:flex;justify-content:space-between;gap:.35rem;font-size:.78rem;letter-spacing:.03em;color:var(--muted)}.chip span:first-child{color:var(--accent);font-weight:600}.card h2{margin:.4rem 0 0;font-size:1.3rem;line-height:1.25}.card p{margin:0 0 .5rem;color:var(--muted)}.open{margin-top:auto;padding-top:.65rem;color:var(--accent);font-weight:600}.open span{float:right}[hidden]{display:none!important}footer{margin-top:2rem;font-size:.85rem;color:var(--muted)}label{display:block;font-size:.9rem;color:var(--muted)}#status{font-size:.9rem;margin:0;color:var(--muted)}${updated ? '.latest-update a{color:var(--accent);display:inline-flex;align-items:center;min-height:44px;font-weight:600}' : ''}
@media(max-width:365px){.tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.tabs button{padding:.45rem .3rem}}
</style>
<main>
<header><div class="eyebrow">POU / PLAYGROUND</div><h1>Pou 的實驗室</h1><p>小遊戲、實用工具，以及偶爾有點奇怪的實驗。點一下就能玩，最新作品排在最前面。</p>${updateLink}</header>
<section class="controls" aria-label="作品篩選"><div class="tabs"><button type="button" data-filter="all" aria-pressed="true">全部</button><button type="button" data-filter="game" aria-pressed="false">小遊戲</button><button type="button" data-filter="tool" aria-pressed="false">小工具</button><button type="button" data-filter="experiment" aria-pressed="false">實驗</button></div><div><label for="search">搜尋作品</label><input class="search" id="search" type="search" placeholder="名稱、編號或關鍵字"></div><p id="status" role="status">共 ${catalog.length} 件作品</p></section>
<div class="grid">${cards}</div>
<footer>由 Pou 製作 · 作品皆可獨立在瀏覽器中使用。</footer>
</main>
<script>
const cards=[...document.querySelectorAll('.card')],tabs=[...document.querySelectorAll('[data-filter]')],search=document.querySelector('#search'),status=document.querySelector('#status');let active='all';
function render(){const q=search.value.trim().toLowerCase();let n=0;for(const c of cards){const show=(active==='all'||c.dataset.kind===active)&&c.textContent.toLowerCase().includes(q);c.hidden=!show;if(show)n++;}status.textContent=n?'顯示 '+n+' / '+cards.length+' 件作品':'找不到符合的作品。';}
tabs.forEach(b=>b.addEventListener('click',()=>{active=b.dataset.filter;tabs.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render();}));search.addEventListener('input',render);
</script></html>
`;
const expected = new Map([['index.html', Buffer.from(html)],['.nojekyll', Buffer.alloc(0)]]);
for (const e of order) {
 const source=path.join(root,e.path);
 if(!fs.lstatSync(source).isFile()||fs.realpathSync(source)!==source)throw Error('Only regular standalone source files allowed: '+e.path);
 expected.set(e.path,fs.readFileSync(source));
}
if(fs.existsSync(docs)&&(fs.lstatSync(docs).isSymbolicLink()||!fs.statSync(docs).isDirectory()))throw Error('Invalid docs output directory.');
function walk(dir,base=''){
 if(!fs.existsSync(dir))return [];
 const files=[];
 for(const ent of fs.readdirSync(dir,{withFileTypes:true})){
  const rel=base+ent.name;
  if(ent.isSymbolicLink()) throw Error('Unexpected symbolic link: '+rel);
  if(ent.isDirectory())files.push(...walk(path.join(dir,ent.name),rel+'/'));
  else if(ent.isFile())files.push(rel);
  else throw Error('Unexpected output: '+rel);
 }
 return files;
}
for (const file of walk(docs)) if(!expected.has(file))throw Error('Unexpected public file, move it out of docs before publishing: '+file);
for(const [rel, bytes] of expected){
 const dest=path.join(docs,rel);
 if(check){if(!fs.existsSync(dest)||!fs.readFileSync(dest).equals(bytes))throw Error('Output not up to date: '+rel);}
 else{fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,bytes);}
}
console.log((check?'Verified ':'Built ')+catalog.length+' works, '+expected.size+' public files.');
