import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';

const source=readFileSync(new URL('../libria-reader-return.js',import.meta.url),'utf8');
const KEY='libria-reader-origin-shelf-v1';

function create(url,{x=0,y=0,stored=null,rememberPosition=()=>{},links=[]}={}){
  const data=new Map(stored?[[KEY,JSON.stringify(stored)]]:[]);
  const parsedURL=new URL(url);
  const location={href:url,search:parsedURL.search,pathname:parsedURL.pathname,origin:parsedURL.origin};
  const window={
    scrollX:x,scrollY:y,
    scrollTo:(nextX,nextY)=>{window.restored=[nextX,nextY];},
    addEventListener:()=>{},
    LibriaCatalogo:{rememberPosition}
  };
  const sessionStorage={
    getItem:key=>data.get(key)||null,
    setItem:(key,value)=>data.set(key,String(value)),
    removeItem:key=>data.delete(key)
  };
  let ready;
  const document={
    readyState:'loading',
    addEventListener:(type,fn)=>{if(type==='DOMContentLoaded')ready=fn;},
    querySelectorAll:()=>links
  };
  runInNewContext(source,{
    window,document,location,sessionStorage,URL,URLSearchParams,Date,
    requestAnimationFrame:fn=>{fn();return 1;}
  });
  return {api:window.LibriaReaderReturn,window,data,ready};
}

test('abrir um livro a partir de uma estante transporta o id e a posição',()=>{
  const app=create('https://example.test/biblioteca/index.html?estantes=1&estante=estante-4',{x:0,y:1240});
  const target=new URL(app.api.decorate('./ler-epub.html?livro=livro-1'),'https://example.test/biblioteca/index.html');
  assert.equal(target.searchParams.get('retornoEstante'),'1');
  assert.equal(target.searchParams.get('estanteOrigem'),'estante-4');
  const saved=JSON.parse(app.data.get(KEY));
  assert.equal(saved.type,'shelf');
  assert.equal(saved.shelfId,'estante-4');
  assert.equal(saved.x,0);
  assert.equal(saved.y,1240);
});

test('o botão Estante retorna à mesma estante e preserva o identificador',()=>{
  const reader=create('https://example.test/biblioteca/ler-epub.html?livro=livro-1&retornoEstante=1&estanteOrigem=estante-4');
  const target=new URL(reader.api.backURL(),'https://example.test/biblioteca/');
  assert.equal(target.pathname,'/biblioteca/index.html');
  assert.equal(target.searchParams.get('estantes'),'1');
  assert.equal(target.searchParams.get('estante'),'estante-4');
  assert.equal(target.searchParams.get('v'),'144');
});

test('a estante principal também é restaurada sem inventar um id',()=>{
  const reader=create('https://example.test/biblioteca/meus-livros.html?livro=livro-1&retornoEstante=1');
  const target=new URL(reader.api.backURL());
  assert.equal(target.searchParams.get('estantes'),'1');
  assert.equal(target.searchParams.has('estante'),false);
});

test('livro aberto no catálogo registra retorno à Biblioteca e guarda a posição atual',()=>{
  let remembered=0;
  const app=create('https://example.test/biblioteca/index.html',{x:0,y:875,rememberPosition:()=>{remembered++;}});
  const target=new URL(app.api.decorate('./ouvir-livro.html?livro=livro-1'),'https://example.test/biblioteca/index.html');
  assert.equal(target.searchParams.get('retornoCatalogo'),'1');
  assert.equal(target.searchParams.has('retornoEstante'),false);
  assert.equal(remembered,1);
  assert.equal(JSON.parse(app.data.get(KEY)).type,'catalog');
});

test('o botão Biblioteca retorna ao catálogo na versão atual e preserva o gênero salvo pela sessão',()=>{
  const reader=create('https://example.test/biblioteca/ouvir-livro.html?livro=livro-1&retornoCatalogo=1');
  const target=new URL(reader.api.backURL(),'https://example.test/biblioteca/');
  assert.equal(target.pathname,'/biblioteca/index.html');
  assert.equal(target.searchParams.get('v'),'144');
  assert.equal(target.searchParams.get('retornoCatalogo'),'1');
});

test('a origem determina o texto do botão de retorno',()=>{
  const shelfLink={href:'',textContent:'',attrs:{},setAttribute(k,v){this.attrs[k]=v;}};
  const shelf=create('https://example.test/biblioteca/ouvir-livro.html?livro=1&retornoEstante=1&estanteOrigem=estante-4',{links:[shelfLink]});
  shelf.ready();
  assert.equal(shelfLink.textContent,'← Estante');
  assert.match(shelfLink.href,/estante=estante-4/);
  const catalogLink={href:'',textContent:'',attrs:{},setAttribute(k,v){this.attrs[k]=v;}};
  const catalog=create('https://example.test/biblioteca/ouvir-livro.html?livro=1&retornoCatalogo=1',{links:[catalogLink]});
  catalog.ready();
  assert.equal(catalogLink.textContent,'← Biblioteca');
  assert.match(catalogLink.href,/retornoCatalogo=1/);
});

test('a rolagem da estante é restaurada ao retornar à rota de origem',()=>{
  const saved={type:'shelf',shelfId:'estante-4',x:0,y:1240,savedAt:Date.now()};
  const app=create('https://example.test/biblioteca/index.html?estantes=1&estante=estante-4',{stored:saved});
  app.api.restoreShelfPosition();
  assert.deepEqual(app.window.restored,[0,1240]);
  assert.equal(app.data.has(KEY),false);
});

test('a origem de catálogo não é confundida com a origem de estante',()=>{
  const saved={type:'catalog',savedAt:Date.now()};
  const app=create('https://example.test/biblioteca/index.html?retornoCatalogo=1',{stored:saved});
  app.api.restoreShelfPosition();
  assert.equal(app.window.restored,undefined);
  assert.equal(app.data.has(KEY),false);
});
