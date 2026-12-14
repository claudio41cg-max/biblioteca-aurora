import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const html=read('index.html');
const libraryReader=read('meus-livros.html');
const art=read('aurora-artes.js');
const sala=read('aurora-sala-3d.js');
const surfaces=read('aurora-edition-surfaces.js');
const webgl=read('aurora-livro-3d.mjs');
const geometry=read('libria-book-geometry.js');
const importer=read('aurora-importados.js');
const loader=read('aurora-livro-3d-loader.js');
const worker=read('sw.js');
const manifest=JSON.parse(read('manifest.webmanifest'));
const pkg=JSON.parse(read('package.json'));

test('o modo de capa completa permite posicionar manualmente as duas dobras',()=>{
  assert.match(html,/id="auroraWrapLeftFold"/);
  assert.match(html,/id="auroraWrapRightFold"/);
  assert.match(html,/aurora-sala-3d\.css\?v=11/);
  assert.match(html,/aurora-sala-3d\.js\?v=46/);
  assert.match(html,/aurora-artes\.js\?v=2/);
  assert.match(sala,/AuroraEditionArt\.splitWrapAt\(/);
  assert.match(sala,/coverWrapLeftFold/);
  assert.match(sala,/coverWrapRightFold/);
  assert.match(sala,/\.195\/Math\.max\(\.8,imageRatio\)/);
  assert.match(sala,/mode==='auto'&&imageRatio>=1\.25/);
  assert.match(sala,/splitWrapAt\(data,left,right,false\)/);
});

test('o recorte manual separa esquerda, lombada central e direita sem redimensionar as faces',async()=>{
  const window={};
  const document={createElement:()=>{
    const canvas={width:0,height:0,signature:'',getContext(){
      return {drawImage(...args){canvas.signature=args.slice(1,5).join('x');}};
    },toDataURL(){return 'data:image/png;base64,'+this.width+'x'+this.height+'@'+this.signature;}};
    return canvas;
  }};
  class FakeImage{
    constructor(){this.naturalWidth=1536;this.naturalHeight=1024;}
    set src(value){this._src=value;}
    async decode(){}
  }
  runInNewContext(art,{window,document,Image:FakeImage});
  const faces=await window.AuroraEditionArt.splitWrapAt('data:image/png;base64,spread',.45,.55,false);
  assert.equal(faces.back.split('@')[1],'0x0x691x1024');
  assert.equal(faces.spine.split('@')[1],'691x0x154x1024');
  assert.equal(faces.cover.split('@')[1],'845x0x691x1024');
  assert.ok(Math.abs(faces.spineAspect-.15)<.002);
  assert.ok(Math.abs(faces.ratio-.6748)<.002);
  assert.ok(Math.abs(faces.backRatio-.6748)<.002);
});

test('o livro grande 3D usa as três imagens originais sem gerar arte marrom ou título sobreposto',()=>{
  assert.ok(libraryReader.includes("artLayout:book.artLayout||'front'"));
  assert.match(libraryReader,/artLayout:b\.artLayout\|\|'front'/,'o leitor grande precisa receber o layout salvo da capa completa');
  assert.ok(libraryReader.includes("book.artLayout==='wrap'&&book.spine&&book.spineAspect"));
  assert.ok(libraryReader.includes("aurora-livro-3d.mjs?v=29"));
  assert.match(sala,/artLayout:book\.artLayout\|\|'front'/);
  assert.match(sala,/current\.back=faces\.back/);
  assert.match(sala,/current\.spine=faces\.spine/);
  assert.match(sala,/backNode\.style\.backgroundSize='100% 100%'/);
  assert.match(sala,/spineNode\.style\.backgroundSize=spineImage\?'100% 100%':''/);
  assert.match(importer,/back:detail\.back/);
  assert.match(importer,/spine:detail\.spine/);
  assert.match(importer,/artLayout:book\.artLayout\|\|'front'/);
  assert.match(surfaces,/if\(!book\.back&&book\.artLayout!=='wrap'\)/);
  assert.match(surfaces,/if\(!book\.spine&&book\.artLayout!=='wrap'\)/);
  assert.match(surfaces,/const backArt=book\.back\|\|surfaces\.back/);
  assert.match(surfaces,/const spineArt=book\.spine\|\|surfaces\.spine/);
  assert.match(surfaces,/backNode\.style\.backgroundImage=backArt/);
  assert.match(surfaces,/backNode\.style\.backgroundSize='100% 100%'/);
  assert.doesNotMatch(surfaces,/book\.back\?'contain'/,'a contracapa não pode ficar reduzida dentro da face');
  assert.doesNotMatch(surfaces,/book\.spine\?'contain'/,'a lombada não pode ficar reduzida dentro da face');
  assert.match(surfaces,/spineNode\.style\.backgroundImage=spineArt/);
  assert.match(html,/aurora-edition-surfaces\.js\?v=15/);
  assert.match(webgl,/if\(book\.artLayout==='wrap'&&book\.back&&book\.spine\)return/);
  assert.match(webgl,/book\.artLayout==='wrap'&&book\.spine/);
  assert.match(geometry,/if\(book\?\.artLayout==='wrap'\)return clamp\(measured,\.22,\.82\)/);
  assert.match(loader,/aurora-livro-3d\.mjs\?v=29/);
  assert.match(worker,/aurora-livro-3d\.mjs\?v=29/);
  assert.match(worker,/libria-book-geometry\.js\?v=2/);
  assert.match(pkg.scripts['test:catalogo'],/full-wrap-3d-faces-v184\.test\.mjs/);
  new Function(sala);
  new Function(art);
  new Function(surfaces);
});


test('o leitor grande usa as revisões atuais do 3D e o PWA renova o cache',()=>{
  assert.match(libraryReader,/aurora-edition-surfaces\\.js\\?v=15/);
  assert.match(libraryReader,/aurora-livro-3d\\.mjs\\?v=29/);
  assert.ok(libraryReader.indexOf('aurora-edition-surfaces.js?v=15')<libraryReader.indexOf('aurora-livro-3d.mjs?v=29'),
    'as superfícies precisam carregar antes do motor 3D');
  assert.match(html,/aurora-edition-surfaces\\.js\\?v=15/);
  assert.match(loader,/import\\('\\.\\/aurora-livro-3d\\.mjs\\?v=29'\\)/);
  assert.match(worker,/const CACHE = 'libria-v187'/);
  assert.match(worker,/const HOME = '\\.\\/index\\.html\\?v=187'/);
  assert.match(worker,/const EDITOR = '\\.\\/nova-estante\\.html\\?v=187'/);
  assert.match(worker,/const SETTINGS = '\\.\\/configuracoes\\.html\\?v=187'/);
  assert.equal(manifest.start_url,'./index.html?v=187');
});

console.log('LIBRIA v184: divisões manuais, três recortes PNG e superfícies 3D originais verificados.');
