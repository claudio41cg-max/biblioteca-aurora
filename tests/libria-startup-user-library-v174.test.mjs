import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const shelf=read('aurora-estante.js');
const importer=read('aurora-importados.js');
const catalog=read('libria-catalogo.js');
const html=read('index.html');
const sw=read('sw.js');

const localBooksSource=shelf.match(/function localBooks\(category,\{saved,txtCategories\}\)\s*\{[\s\S]*?\n  \}/)?.[0];
assert.ok(localBooksSource,'localBooks must be defined');
const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const getCategory=(category,title)=>category||'romance';
const localBooks=runInNewContext('('+localBooksSource+')',{normalize,getCategory,Object});
const actual=localBooks({id:'romance',books:[['Orgulho e Preconceito','Jane Austen']]},{
  saved:{'Meu livro TXT':'conteúdo original'},
  txtCategories:{'Meu livro TXT':'romance'},
  hiddenTitles:new Set()
});
assert.equal(actual.length,1);
assert.deepEqual(JSON.parse(JSON.stringify(actual[0])),{title:'Meu livro TXT',author:'Meu arquivo',source:'txt'});
assert.doesNotMatch(localBooksSource,/category\.books|source:'demo'/);

assert.match(shelf,/const sampleBooks\s*=/);
assert.match(shelf,/LibriaGenres\?\.list\(sampleBooks\)/);
assert.match(importer,/aurora:library-data/);
assert.match(importer,/aurora:library-load-error/);
assert.match(catalog,/let libraryReady=false,libraryLoadFailed=false/);
assert.match(catalog,/Carregando seus livros salvos/);
assert.match(catalog,/Não foi possível carregar os livros deste aparelho/);
assert.match(catalog,/document\.addEventListener\('aurora:library-data'/);
assert.match(catalog,/document\.addEventListener\('aurora:library-load-error'/);
assert.match(html,/aurora-estante\.js\?v=39/);
assert.match(html,/aurora-importados\.js\?v=42/);
assert.match(html,/libria-catalogo\.js\?v=12/);
assert.match(sw,/v174: a home aguarda o IndexedDB/);
new Function(importer);
new Function(catalog);
console.log('LIBRIA v174: catálogo sem livros de apresentação; home aguarda o acervo real do IndexedDB.');
