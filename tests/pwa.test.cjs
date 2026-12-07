'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const zlib=require('node:zlib');
const scope='https://example.test/randomiser/';
const files=['index.html','randomiser-core.js','classroom-tools.js','pwa.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png'];
function worker(){
  const handlers={},store=new Map(),removed=[];
  const caches={open:async key=>{
    if(!store.has(key))store.set(key,new Map());
    const cache=store.get(key);
    return {addAll:async requests=>requests.forEach(r=>cache.set(r.url,'cached:'+r.url)),match:async url=>cache.get(url)};
  },keys:async()=>[...store.keys()],delete:async key=>{removed.push(key);return store.delete(key);}};
  const self={registration:{scope},location:{origin:'https://example.test'},clients:{claim:async()=>{}},addEventListener:(type,fn)=>handlers[type]=fn};
  vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{URL,Request,self,caches,fetch:async r=>'network:'+r.url});
  const run=async(type,request)=>{let response;handlers[type]({request,waitUntil:p=>response=p,respondWith:p=>response=p});return await response;};
  return {store,removed,run};
}
test('manifest and precached assets are valid and available',()=>{
 const m=JSON.parse(fs.readFileSync('manifest.webmanifest','utf8'));
 assert.equal(m.start_url,'./');assert.equal(m.scope,'./');assert.equal(m.display,'standalone');
 for(const f of files)assert.ok(fs.statSync(f).size>0,f);
 for(const size of [192,512]){
  const icon=m.icons.find(x=>x.sizes===size+'x'+size);assert.ok(icon);
  const png=fs.readFileSync(icon.src);
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);
  let p=8;const blocks=[];while(p+12<=png.length){const len=png.readUInt32BE(p),type=png.toString('ascii',p+4,p+8);if(type==='IDAT')blocks.push(png.subarray(p+8,p+8+len));p+=len+12;}
  assert.equal(zlib.inflateSync(Buffer.concat(blocks)).length,size*(size/8+1));
 }
});
test('install precaches complete shell; offline navigation and resources are served',async()=>{
 const w=worker();await w.run('install');
 const cache=[...w.store.values()][0];assert.equal(cache.size,files.length);
 for(const f of files)assert.ok(cache.has(scope+f));
 for(const url of [scope,scope+'?x=1',scope+'index.html'])assert.equal(await w.run('fetch',{url,method:'GET',mode:'navigate'}),'cached:'+scope+'index.html');
 assert.equal(await w.run('fetch',{url:scope+'randomiser-core.js',method:'GET',mode:'cors'}),'cached:'+scope+'randomiser-core.js');
});
test('activation removes only obsolete caches in this application scope',async()=>{
 const w=worker();await w.run('install');
 const old='randomiser-shell:'+scope+':old',other='randomiser-shell:https://example.test/other/:old';
 w.store.set(old,new Map());w.store.set(other,new Map());w.store.set('unrelated',new Map());
 await w.run('activate');assert.deepEqual(w.removed,[old]);assert.ok(w.store.has(other));assert.ok(w.store.has('unrelated'));
});
test('worker does not intercept external, unrelated, or non-GET traffic',async()=>{
 const w=worker();
 for(const request of [{url:'https://external.test/index.html',method:'GET',mode:'navigate'},{url:'https://example.test/other/index.html',method:'GET',mode:'navigate'},{url:scope+'index.html',method:'POST',mode:'navigate'},{url:scope+'unknown.json',method:'GET',mode:'cors'}])assert.equal(await w.run('fetch',request),undefined);
});
test('HTML accessibility references and identifiers are consistent',()=>{
 const html=fs.readFileSync('index.html','utf8');
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
 for(const m of html.matchAll(/\b(?:aria-labelledby|aria-describedby|for)="([^"]+)"/g))for(const id of m[1].split(/\s+/))assert.ok(ids.includes(id),id);
 assert.match(html,/rel="manifest" href="manifest.webmanifest"/);assert.match(html,/href="#drawTitle"/);
});
