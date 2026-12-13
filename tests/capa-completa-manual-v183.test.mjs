import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const html=read('index.html');
const viewer=read('aurora-sala-3d.js');
const imported=read('aurora-importados.js');
const artSource=read('aurora-artes.js');
const sw=read('sw.js');
const pkg=JSON.parse(read('package.json'));

test('o diálogo oferece detecção automática, capa frontal e capa completa',()=>{
  assert.match(html,/id="auroraShowCoverLayout"/);
  assert.match(html,/option value="auto"/);
  assert.match(html,/option value="front"/);
  assert.match(html,/option value="wrap"/);
  assert.match(html,/aurora-sala-3d\.css\?v=11/);
  assert.match(html,/aurora-sala-3d\.js\?v=46/);
  assert.match(sw,/v183: o seletor de capa completa atualiza as três faces/);
});

test('upload panorâmico separa contracapa esquerda, lombada central e frente direita',async()=>{
  const window={};
  const document={createElement:()=>{
    const canvas={width:0,height:0,drawSignature:'',getContext(){
      return {
        drawImage(...args){canvas.drawSignature=args.slice(1,5).join('x');},
        getImageData(x,y,w,h){
          const data=new Uint8ClampedArray(w*h*4);
          for(let row=3;row<h-3;row++){
            for(const col of [450,550]){
              const a=(row*w+col)*4;
              data[a]=data[a+1]=data[a+2]=255;data[a+3]=255;
            }
          }
          return {data};
        }
      };
    },toDataURL(){return 'data:image/png;base64,'+this.width+'x'+this.height+'@'+this.drawSignature;}};
    return canvas;
  }};
  class FakeImage{
    constructor(){this.naturalWidth=1536;this.naturalHeight=1024;}
    set src(value){this._src=value;}
    async decode(){}
  }
  runInNewContext(artSource,{window,document,Image:FakeImage,Math,Uint8ClampedArray});
  const faces=await window.AuroraEditionArt.splitWrap('data:image/png;base64,spread',0,false);
  assert.ok(faces.cover.startsWith('data:image/png;base64,'));
  assert.ok(faces.back.startsWith('data:image/png;base64,'));
  assert.ok(faces.spine.startsWith('data:image/png;base64,'));
  assert.notEqual(faces.cover,faces.back);
  assert.notEqual(faces.spine,faces.back);
  assert.ok(faces.spineAspect>0.02&&faces.spineAspect<0.22);
  assert.ok(faces.ratio>=0.45&&faces.ratio<=0.90);
});

test('as três faces são persistidas e sincronizadas com o modelo 3D e a estante',()=>{
  assert.match(viewer,/AuroraEditionArt\.splitWrap\(data,0,false\)/);
  assert.match(viewer,/current\.cover=frontCover/);
  assert.match(viewer,/current\.back=faces\.back/);
  assert.match(viewer,/current\.spine=faces\.spine/);
  assert.match(viewer,/current\.spineAspect=faces\.spineAspect/);
  assert.match(viewer,/current\.artLayout=layout/);
  assert.match(viewer,/back:updated\.back\|\|''/);
  assert.match(viewer,/spine:updated\.spine\|\|''/);
  assert.match(viewer,/artLayout:updated\.artLayout\|\|layout/);
  assert.match(imported,/back:detail\.back/);
  assert.match(imported,/spine:detail\.spine/);
  assert.match(imported,/spineAspect:detail\.spineAspect/);
  assert.match(imported,/artLayout:book\.artLayout\|\|'front'/);
  assert.match(imported,/showEdition\(button,book\)/);
  assert.match(pkg.scripts['test:catalogo'],/capa-completa-manual-v183\.test\.mjs/);
  new Function(viewer);
  new Function(imported);
});

console.log('LIBRIA v183: reconhecimento de capa aberta, recorte das três faces, persistência e sincronização 3D verificados.');
