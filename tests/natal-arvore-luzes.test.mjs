import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const sceneSource=read('aurora-estante-cena.js');
const sceneCss=read('aurora-estante-cena.css');
const editorHtml=read('nova-estante.html');
const homeHtml=read('index.html');
const packageJson=JSON.parse(read('package.json'));

class FakeElement {
  constructor(tag){
    this.tagName=tag;
    this.children=[];
    this.attributes={};
    this.dataset={};
    this.className='';
    this.listeners={};
    this.style={values:{},setProperty(name,value){this.values[name]=String(value);}};
    this.complete=tag==='img';
    this.naturalWidth=tag==='img'?720:0;
    this.naturalHeight=tag==='img'?1000:0;
    const classes=new Set();
    this.classList={
      add:(...names)=>{names.forEach(name=>classes.add(name));this.className=[...classes].join(' ');},
      contains:name=>classes.has(name)
    };
  }
  setAttribute(name,value){this.attributes[name]=String(value);}
  addEventListener(name,callback){(this.listeners[name]??=[]).push(callback);}
  append(...nodes){for(const node of nodes){node.parentElement=this;this.children.push(node);}}
  replaceChildren(...nodes){this.children=[];this.append(...nodes);}
  querySelector(selector){
    for(const child of this.children){
      if(selector[0]==='.'&&child.classList?.contains(selector.slice(1)))return child;
      const nested=child.querySelector?.(selector);
      if(nested)return nested;
    }
    return null;
  }
}

const document={
  createElement:tag=>new FakeElement(tag),
  createElementNS:(_namespace,tag)=>new FakeElement(tag)
};
const window={};
vm.runInNewContext(sceneSource,{window,document,console});

const treeLayer=window.AuroraShelfScene.objects([{
  id:'tree',name:'Árvore de Natal iluminada',
  src:'./assets/customizador/natal-arvore.png',section:0,size:88
}],0);
const tree=treeLayer.children[0];
const lights=tree.querySelector('.aurora-natal-luzes');
assert.ok(tree.classList.contains('aurora-natal-arvore'),'somente a árvore recebe a classe de iluminação');
assert.ok(lights,'a árvore recebe uma camada SVG sobre a imagem original');
assert.equal(tree.children[0].src,'./assets/customizador/natal-arvore.png','a arte original não é substituída');
assert.equal(lights.attributes.viewBox,'0 0 72 100','a camada acompanha a proporção real da imagem');
assert.equal(lights.children.length,21,'os pontos de luz são individuais e espaçados');
assert.ok(lights.children.every(lamp=>lamp.classList.contains('aurora-natal-lamp')),'cada lâmpada tem animação independente');

const santaLayer=window.AuroraShelfScene.objects([{
  id:'santa',name:'Papai Noel',
  src:'./assets/customizador/natal-papai-noel.png',section:0,size:88
}],0);
assert.equal(santaLayer.children[0].querySelector('.aurora-natal-luzes'),null,'outros enfeites natalinos não são animados');

assert.match(sceneCss,/prefers-reduced-motion:no-preference/);
assert.match(sceneCss,/@keyframes aurora-natal-piscar/);
assert.match(sceneCss,/--natal-duracao/);
assert.match(editorHtml,/aurora-estante-cena\.css\?v=12/);
assert.match(editorHtml,/aurora-estante-cena\.js\?v=11/);
assert.match(homeHtml,/aurora-estante-cena\.css\?v=12/);
assert.match(homeHtml,/aurora-estante-cena\.js\?v=11/);
assert.ok(packageJson.scripts['test:catalogo'].includes('tests/natal-arvore-luzes.test.mjs'));

new Function(sceneSource);
console.log('LIBRIA: lâmpadas quentes da árvore natalina piscam suavemente, com ritmos independentes e arte original preservada.');
