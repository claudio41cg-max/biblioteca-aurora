import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const sceneSource=read('aurora-estante-cena.js');
const editor=read('aurora-nova-estante.js');
const viewer=read('aurora-minhas-estantes.js');
const sceneCss=read('aurora-estante-cena.css');
const editorCss=read('aurora-nova-estante.css');
const editorHtml=read('nova-estante.html');
const home=read('index.html');
const worker=read('sw.js');
const manifest=JSON.parse(read('manifest.webmanifest'));

class FakeElement {
  constructor(tag){
    this.tagName=tag;
    this.className='';
    this.dataset={};
    this.attributes={};
    this.children=[];
    this.parentElement=null;
    this.classList={
      add:(...names)=>{const set=new Set(this.className.split(/\\s+/).filter(Boolean));names.forEach(name=>set.add(name));this.className=[...set].join(' ');},
      remove:(...names)=>{const set=new Set(this.className.split(/\\s+/).filter(Boolean));names.forEach(name=>set.delete(name));this.className=[...set].join(' ');},
      contains:name=>this.className.split(/\\s+/).includes(name)
    };
  }
  setAttribute(name,value){this.attributes[name]=String(value);}
  append(...nodes){for(const node of nodes){node.parentElement=this;this.children.push(node);}}
  querySelector(selector){
    for(const child of this.children){
      if(selector[0]==='.' && child.className.split(/\\s+/).includes(selector.slice(1)))return child;
      const nested=child.querySelector?.(selector);
      if(nested)return nested;
    }
    return null;
  }
  remove(){
    if(!this.parentElement)return;
    this.parentElement.children=this.parentElement.children.filter(child=>child!==this);
    this.parentElement=null;
  }
}
const document={createElement:tag=>new FakeElement(tag)};
const window={};
vm.runInNewContext(sceneSource,{window,document,console});
const ledShelf=window.AuroraShelfScene.section([],0,{shelfModel:'led-3'});
const ledBoard=ledShelf.querySelector('.shelf-board');
assert.equal(ledBoard.dataset.shelfModel,'led-3');
assert.equal(ledShelf.dataset.shelfModel,'led-3');
assert.ok(ledShelf.querySelector('.shelf-led'),'o modelo LED cria a fita luminosa fora da camada de brilho geral');
window.AuroraShelfScene.setModel(ledShelf,'classic');
assert.equal(ledBoard.dataset.shelfModel,'classic');
assert.equal(ledShelf.dataset.shelfModel,'classic');
assert.equal(ledShelf.querySelector('.shelf-led'),null,'modelos antigos não recebem LED');
window.AuroraShelfScene.setModel(ledShelf,'led-3');
assert.ok(ledShelf.querySelector('.shelf-led'),'o LED pode ser reativado sem recriar a prateleira');

assert.ok(editor.includes("shelfModel:'classic'"));
assert.ok(editor.includes("state.shelfModel='led-3'"));
assert.ok(editor.includes("state.sections=Math.max(3,state.sections)"));
assert.ok(editor.includes("state.wood='nogueira'"));
assert.ok(editor.includes("state.shelfTone='natural'"));
assert.ok(editor.includes("state.shelfModel='classic'"));
assert.ok(editor.includes("AuroraShelfScene.setModel(section,state.shelfModel)"));
assert.ok(editor.includes("LED · 3 prateleiras"));
assert.ok(editor.includes("activeTool==='madeira'"));
assert.ok(viewer.includes("{shelfModel:shelf.shelfModel || 'classic'}"));

assert.ok(sceneCss.includes('.shelf-section[data-shelf-model="led-3"] .shelf-led'));
assert.ok(sceneCss.includes('.shelf-section[data-shelf-model="led-3"] .shelf-led::before'));
assert.ok(sceneCss.includes('filter:brightness(var(--environment-brightness,1))'));
assert.ok(sceneCss.includes('opacity:var(--led-intensity,.7)'));
assert.ok(editor.includes("ledIntensity:70"));
assert.ok(editor.includes("canvas.style.setProperty('--environment-brightness',environmentBrightness)"));
assert.ok(editor.includes("canvas.style.setProperty('--led-intensity',Math.max(0,Math.min(100,Number(state.ledIntensity??70)))/100)"));
assert.ok(!editor.includes("canvas.style.filter='brightness('"));
assert.ok(editor.includes("$('ledLightRange').addEventListener('input'"));
assert.ok(viewer.includes("canvas.style.setProperty('--environment-brightness', light)"));
assert.ok(viewer.includes("canvas.style.setProperty('--led-intensity'"));
assert.ok(!viewer.includes("canvas.style.filter = 'brightness('"));
assert.ok(editorHtml.includes('id="ledLightRange"'));
assert.ok(sceneCss.includes('height:68px'));
assert.ok(sceneCss.includes('rgba(255,226,184,.48)'));
assert.ok(sceneCss.includes('rgba(255,219,165,.34)'));
assert.ok(sceneCss.includes('.shelf-section[data-shelf-model="led-3"] .shelf-led::after'));
assert.ok(sceneCss.includes('filter:blur(5px)'));
assert.ok(!sceneCss.includes('0 5px 12px 4px #efb35f8c'),'remove brilho concentrado da fita');
assert.ok(editorCss.includes('.shelf-model-sample-board:nth-child(3)'));
assert.ok(editorHtml.includes('aurora-nova-estante.css?v=12'));
assert.ok(editorHtml.includes('aurora-nova-estante.js?v=21'));
assert.ok(editorHtml.includes('aurora-estante-cena.css?v=6'));
assert.ok(editorHtml.includes('aurora-estante-cena.js?v=5'));
assert.ok(home.includes('aurora-minhas-estantes.js?v=8'));
assert.ok(home.includes('aurora-estante-cena.js?v=5'));
assert.ok(worker.includes("const CACHE = 'libria-v152'"));
assert.ok(worker.includes("const HOME = './index.html?v=152'"));
assert.ok(worker.includes("const EDITOR = './nova-estante.html?v=152'"));
assert.ok(worker.includes('editorResponse'));
assert.ok(worker.includes('[editorResponse,editorURL]'));
assert.equal(manifest.start_url,'./index.html?v=152');

console.log('Estante LED 3 níveis: modelo, três prateleiras iniciais, troca de madeira, salvamento, cena e cache offline verificados.');
