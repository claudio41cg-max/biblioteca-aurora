import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const index=read('index.html');
const explore=read('explorar-livros.html');
const shortcut=read('libria-notion-shortcut.js');
const invite=read('libria-link-convite.js');
const sw=read('sw.js');
const notion='https://fresh-cart-13d.notion.site/1bb6c85ec4978320bdb5810664167c39?v=97b6c85ec49782489e058888fab6d380';
assert.match(index,/libria-notion-shortcut\.js\?v=1/);
assert.match(index,/id="libriaNotionMenuLink" data-libria-notion/);
assert.match(index,/id="libriaNotionImportLink" data-libria-notion/);
assert.match(index,/Abrir catálogo do Notion/);
assert.match(index,/Baixar livros · eLivros Kindle/);
assert.match(explore,/data-libria-notion/);
assert.match(explore,/libria-notion-shortcut\.js\?v=1/);
assert.doesNotMatch(index+explore,/minha-biblioteca-privada\.html/,'a navegação do app não deve mais abrir a página intermediária');
assert.doesNotMatch(sw,/minha-biblioteca-privada\.html/,'a página verde não deve ser necessária para instalar o app');
assert.match(invite,/aurora-private-notion-link-v1/);
assert.match(shortcut,/aurora-private-notion-link-v1/);
assert.match(shortcut,/window\.prompt/);
assert.match(shortcut,/link\.click/);
assert.doesNotMatch(index+explore+shortcut,/fresh-cart-13d|1bb6c85ec4978320bdb5810664167c39/i,'o endereço privado não deve ficar embutido no código público');

const handlers=[],created=[],saved=new Map([['aurora-private-notion-link-v1',notion]]);
const document={
  querySelectorAll:()=>[{addEventListener:(type,fn)=>handlers.push(fn)}],
  createElement:()=>({href:'',target:'',rel:'',style:{},click(){created.push({href:this.href,target:this.target,rel:this.rel});},remove(){}}),
  body:{append(){}}
};
const context={document,localStorage:{getItem:key=>saved.get(key)||null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)},URL,window:{prompt:()=>'',alert:message=>{throw Error(message);}},console};
runInNewContext(shortcut,context);
let prevented=false;
handlers[0]({preventDefault(){prevented=true;}});
assert.equal(prevented,true);
assert.equal(created[0].href,notion);
assert.equal(created[0].target,'_blank');
assert.equal(created[0].rel,'noopener noreferrer');
console.log('LIBRIA: o Notion abre diretamente pelo menu do app e não passa pela página particular verde.');
