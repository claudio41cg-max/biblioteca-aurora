import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const worker=read('sw.js');
const pdf=read('meus-livros.html');
const epub=read('ler-epub.html');
const manifest=JSON.parse(read('manifest.webmanifest'));
const url='https://cdn.jsdelivr.net/npm/page-flip@2.0.7/dist/js/page-flip.browser.js';

assert.match(worker,/const CACHE = 'libria-v180'/);
assert.ok(worker.includes("const PAGE_FLIP_URL = '"+url+"';"));
assert.ok(worker.includes('await cacheOptionalExternal(cache, PAGE_FLIP_URL);'));
assert.match(worker,/const hit = await cache\.match\(request\);\s*if \(hit\) return hit;/);
assert.ok(pdf.includes(url),'PDF usa a versão oficial do PageFlip');
assert.ok(epub.includes(url),'EPUB usa a mesma versão do PageFlip');
assert.equal(manifest.start_url,'./index.html?v=180');

const helper=worker.match(/async function cacheOptionalExternal\(cache, url\) \{[\s\S]*?\n\}/)?.[0];
assert.ok(helper,'O pré-carregamento opcional precisa existir');
const cacheOptionalExternal=new Function('fetchWithTimeout','console',helper+'; return cacheOptionalExternal;')(
  async()=>new Response('PageFlip bundle',{status:200}),
  {warn(){}}
);
const saved=[];
const cache={put:async(request,response)=>saved.push({url:request.url,body:await response.text()})};
assert.equal(await cacheOptionalExternal(cache,url),true);
assert.deepEqual(saved,[{url,body:'PageFlip bundle'}]);

const offlineCacheOptional=new Function('fetchWithTimeout','console',helper+'; return cacheOptionalExternal;')(
  async()=>{throw new Error('CDN indisponível');},
  {warn(){}}
);
assert.equal(await offlineCacheOptional({put:async()=>{throw new Error('não deveria gravar');}},url),false);
console.log('PageFlip: cache preparado na instalação quando disponível; falha externa não bloqueia o PWA.');
