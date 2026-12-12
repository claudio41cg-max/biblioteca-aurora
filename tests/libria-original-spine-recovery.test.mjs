import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const imported=read('aurora-importados.js');
const editor=read('nova-estante.html');
const shelf=read('aurora-estante.js');
const css=read('aurora-nova-estante.css');
const measures=read('aurora-medidas-livro.js');
const pdfImport=read('aurora-pdf-import.js');
const otherImport=read('aurora-novos-formatos.js');

test('a ausência de lombada original aciona uma única auditoria, mesmo com capa personalizada',()=>{
  assert.match(imported,/if\(!book\.spine&&book\.spineCheckedVersion!==1\)return true;/);
  assert.match(imported,/current\.spineCheckedVersion=1;/);
  assert.match(imported,/spineCheckedVersion:book\.spineCheckedVersion\|\|0/);
});

test('o editor também executa a recuperação de lombadas dos arquivos locais',()=>{
  for(const asset of [
    'vendor/jszip.min.js','aurora-artes.js?v=1','vendor/pdf.min.js?v=3.11.174',
    'libria-pdf-worker.js?v=7','aurora-pdf-covers.js?v=4','aurora-importados.js?v=43'
  ]) assert.ok(editor.includes(asset),'Dependência ausente do editor: '+asset);
  assert.doesNotMatch(imported,/recoverQueue|recoverInBackground/);
  assert.match(imported,/await recoverEdition\(button,book\)/);
  assert.match(imported,/readBookMetadata=\(\)=>new Promise/);
  assert.match(imported,/objectStore\('books'\)\.openCursor\(\)/);
  assert.match(imported,/const \{data,audioParts,\.\.\.metadata\}=book/);
  assert.doesNotMatch(imported,/readAll\('books'\)/);
  assert.match(imported,/if\(!row\) continue;/);
  assert.match(imported,/else document\.dispatchEvent\(new CustomEvent\('aurora:book-cover-updated'/);
});

test('a lombada fotografada só é marcada como original quando há uma imagem própria',()=>{
  assert.match(shelf,/if\(realPDF && item\.spine\)\s*\{\s*button\.dataset\.realSpine='true';/);
  assert.match(shelf,/else if\(realPDF && item\.cover\)\s*\{\s*button\.dataset\.coverDerived='true';/);
  assert.match(imported,/if\(art\.spine&&!current\.spine\)\{current\.spine=art\.spine;current\.spineAspect=art\.spineAspect;\}/);
  assert.match(pdfImport,/spineCheckedVersion:1/);
  assert.match(otherImport,/spineCheckedVersion:1/);
});

test('o editor remove guias tracejadas e amplia a área útil junto às paredes',()=>{
  assert.match(css,/\.studio \.shelf-section::before\{display:none\}/);
  assert.match(css,/\.studio \.shelf-scene\{[^}]*padding-left:4px;padding-right:4px/);
  assert.match(css,/\.studio \.shelf-board\{left:-4px;right:-4px\}/);
});

test('a capa frontal na vertical usa o formato médio de brochura',()=>{
  assert.match(measures,/button\.value === 'vertical' && session\.pose\.face === 'cover'/);
  assert.match(measures,/button\.value === 'cover' && session\.pose\.orientation === 'vertical'/);
  assert.match(measures,/preview\(\{height:'brochura',width:'medio'\},'size'\)/);
});
