import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const html=read('index.html');
const sw=read('sw.js');
const pkg=JSON.parse(read('package.json'));
const script=read('libria-link-convite.js');
const notion='https://fresh-cart-13d.notion.site/1bb6c85ec4978320bdb5810664167c39?v=97b6c85ec49782489e058888fab6d380';
assert.ok(html.includes('libria-link-convite.js?v=1'));
assert.ok(sw.includes('Link único de instalação'));
assert.ok(pkg.scripts['test:catalogo'].includes('tests/libria-single-install-link-notion.test.mjs'));
const storage=new Map();
let cleaned=false;
const context={
  location:{hash:'#notion='+encodeURIComponent(notion),pathname:'/biblioteca-aurora/index.html',search:'?v=171'},
  localStorage:{setItem:(key,value)=>storage.set(key,value),getItem:key=>storage.get(key)},
  history:{replaceState:(_a,_b,url)=>{cleaned=url==='/biblioteca-aurora/index.html?v=171';}},
  URL,URLSearchParams,console,
  CustomEvent:function(name,init){this.type=name;this.detail=init?.detail;},
  window:{dispatchEvent:event=>{context.event=event;}}
};
runInNewContext(script,context);
assert.equal(storage.get('aurora-private-notion-link-v1'),notion);
assert.equal(cleaned,true);
assert.equal(context.event.type,'libria:notion-connected');
const invalid={...context,location:{hash:'#notion='+encodeURIComponent('https://example.com/private'),pathname:'/index.html',search:''},localStorage:{setItem:()=>{throw new Error('should not save');}},history:{replaceState:()=>{}},window:{dispatchEvent:()=>{}}};
runInNewContext(script,invalid);
console.log('LIBRIA: link único salva o Notion localmente antes da instalação PWA e limpa o fragmento da barra de endereço.');
