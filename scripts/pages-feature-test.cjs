'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'pou-page-feature-'));
try{
 const save=(file,data)=>{const p=path.join(root,file);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,data);};
 const e=(id)=>({id,title:'作品 '+id,kind:'game',summary:'測試',path:'experiments/'+id+'-sample/index.html'});
 const entries=[e('015'),e('017')];for(const item of entries)save(item.path,'<!doctype html><h1>'+item.id+'</h1>');
 save('scripts/build-pages.cjs',fs.readFileSync(path.join(__dirname,'build-pages.cjs')));
 const build=(...args)=>execFileSync(process.execPath,[path.join(root,'scripts/build-pages.cjs'),...args],{stdio:'pipe'});
 const read=()=>fs.readFileSync(path.join(root,'docs/index.html'),'utf8');
 const feature={id:'015',atCatalogHead:'017',note:'<更新測試>'};
 save('pages-catalog.json',JSON.stringify(entries));save('pages-feature.json',JSON.stringify(feature));
 build();build('--check');
 assert.ok(read().includes('最近更新：作品 015'));
 assert.ok(read().includes('&lt;更新測試&gt;'));
 assert.ok(!read().includes('<更新測試>'));
 assert.ok(read().includes('#017 · NEW'));
 assert.ok(read().indexOf('#017 · NEW')<read().indexOf('#015'));
 assert.deepEqual(fs.readdirSync(path.join(root,'docs')).sort(),['.nojekyll','experiments','index.html']);
 const next=e('018');entries.push(next);save(next.path,'<!doctype html><h1>018</h1>');save('pages-catalog.json',JSON.stringify(entries));
 build();build('--check');assert.ok(!read().includes('最近更新：'));assert.ok(read().includes('#018 · NEW'));
 save('pages-feature.json',JSON.stringify({...feature,id:'999'}));assert.throws(()=>build());
 fs.unlinkSync(path.join(root,'pages-feature.json'));build();build('--check');assert.ok(!read().includes('最近更新：'));
 console.log('Optional older-work feature, escaping, link order, retirement after new ID, invalid ID, absent file, and whitelist verified.');
}finally{fs.rmSync(root,{recursive:true,force:true});}
