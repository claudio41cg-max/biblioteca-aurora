import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const pdfCovers=read('aurora-pdf-covers.js');
const pdfImport=read('aurora-pdf-import.js');
const imported=read('aurora-importados.js');
const formats=read('aurora-formatos.js');
const palette=read('libria-palette.css');
const index=read('index.html');
const worker=read('sw.js');

assert.match(imported,/book\.coverSource==='generated'/);
assert.match(imported,/if\(!book\.cover\|\|book\.coverSource==='unknown'\)return true/);
assert.match(imported,/!art\.cover&&\(!stored\.cover\|\|stored\.coverSource==='generated'\|\|!stored\.coverSource\)/);
assert.match(imported,/current\.coverCheckedVersion=\['pdf','epub'\]\.includes\(current\.format\)\?54:52/);
assert.match(pdfImport,/coverCheckedVersion:53/);
assert.match(formats,/firstPage&&body\.textContent\.trim\(\)\.length>420/);
assert.match(pdfCovers,/text\.length>1800/);
assert.match(palette,/\.libria-shell \.libria-genre-tab/);
assert.match(palette,/font-weight:750/);
assert.match(index,/libria-palette\.css\?v=2/);
assert.match(index,/aurora-pdf-covers\.js\?v=3/);
assert.match(index,/aurora-pdf-import\.js\?v=12/);
assert.match(index,/aurora-importados\.js\?v=35/);
assert.match(index,/aurora-formatos\.js\?v=16/);
assert.match(worker,/const CACHE = 'libria-v146'/);
assert.match(worker,/const HOME = '\.\/index\.html\?v=146'/);

const canvas={
  width:0,height:0,
  getContext:()=>({}),
  toDataURL:()=> 'data:image/jpeg;base64,internal-cover'
};
const context={
  window:{},
  document:{createElement:tag=>{assert.equal(tag,'canvas');return canvas;}},
  console
};
vm.runInNewContext(pdfCovers,context);
const page={
  getTextContent:async()=>({items:[{str:'Não Acredite em Tudo que Você Sente — capa e apresentação do livro.'}]}),
  getViewport:()=>({width:600,height:900}),
  render:()=>({promise:Promise.resolve()})
};
const pdf={getPage:async number=>{assert.equal(number,1);return page;}};
const cover=await context.window.AuroraPDFCovers.front(pdf,'Capa','Autor');
assert.equal(cover.coverSource,'original');
assert.equal(cover.cover,'data:image/jpeg;base64,internal-cover');
new Function(imported);
new Function(pdfImport);
console.log('LIBRIA v146: recuperação de capas internas PDF/EPUB, atualização de livros existentes e destaque discreto dos gêneros verificados.');
