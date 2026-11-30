import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';

const source=readFileSync(new URL('../libria-reader-return.js',import.meta.url),'utf8');
const KEY='libria-reader-origin-shelf-v1';

function create(url,{x=0,y=0,stored=null}={}){
  const data=new Map(stored?[[KEY,JSON.stringify(stored)]]:[]);
  const parsedURL=new URL(url);
  const location={href:url,search:parsedURL.search,pathname:parsedURL.pathname,origin:parsedURL.origin};
  const window={
    scrollX:x,scrollY:y,
    scrollTo:(nextX,nextY)=>{window.restored=[nextX,nextY];},
    addEventListener:()=>{}
  };
  const sessionStorage={
    getItem:key=>data.get(key)||null,
    setItem:(key,value)=>data.set(key,String(value)),
    removeItem:key=>data.delete(key)
  };
  const document={
    readyState:'loading',
    addEventListener:()=>{},
    querySelectorAll:()=>[]
  };
  runInNewContext(source,{
    window,document,location,sessionStorage,URL,URLSearchParams,Date,
    requestAnimationFrame:fn=>{fn();return 1;}
  });
  return {api:window.LibriaReaderReturn,window,data};
}

test('abrir um livro a partir de uma estante transporta o id e a posição',()=>{
  const app=create('https://example.test/biblioteca/index.html?estantes=1&estante=estante-4',{x:0,y:1240});
  const target=new URL(app.api.decorate('./ler-epub.html?livro=livro-1'),'https://example.test/biblioteca/index.html');
  assert.equal(target.searchParams.get('retornoEstante'),'1');
  assert.equal(target.searchParams.get('estanteOrigem'),'estante-4');
  const saved=JSON.parse(app.data.get(KEY));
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
  assert.equal(target.searchParams.get('v'),'138');
});

test('a estante principal também é restaurada sem inventar um id',()=>{
  const reader=create('https://example.test/biblioteca/meus-livros.html?livro=livro-1&retornoEstante=1');
  const target=new URL(reader.api.backURL());
  assert.equal(target.searchParams.get('estantes'),'1');
  assert.equal(target.searchParams.has('estante'),false);
});

test('livros abertos diretamente pelo catálogo continuam voltando ao catálogo',()=>{
  const app=create('https://example.test/biblioteca/index.html');
  assert.equal(app.api.decorate('./ler-epub.html?livro=livro-1'),'./ler-epub.html?livro=livro-1');
  const reader=create('https://example.test/biblioteca/ler-epub.html?livro=livro-1');
  assert.equal(reader.api.backURL(),'./index.html?v=138');
});

test('a rolagem da estante é restaurada ao retornar à rota de origem',()=>{
  const saved={shelfId:'estante-4',x:0,y:1240,savedAt:Date.now()};
  const app=create('https://example.test/biblioteca/index.html?estantes=1&estante=estante-4',{stored:saved});
  app.api.restoreShelfPosition();
  assert.deepEqual(app.window.restored,[0,1240]);
  assert.equal(app.data.has(KEY),false);
});
