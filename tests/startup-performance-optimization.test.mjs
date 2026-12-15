import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import test from 'node:test';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const index=read('index.html');
const shell=read('libria-book.css');
const sw=read('sw.js');
const importer=read('aurora-importados.js');
const spines=read('aurora-lombadas.js');
const catalog=read('aurora-catalogos.js');
const home=read('libria-catalogo.js');
const formats=read('aurora-formatos.js');
const pdfLoader=read('libria-pdf-loader.js');
const lazy=read('libria-lazy-secundarios.js');

test('a home page não baixa nem executa bibliotecas de importação até serem necessárias',()=>{
  assert.doesNotMatch(index,/vendor\/pdf\.min\.js|libria-pdf-worker\.js|vendor\/jszip\.min\.js/);
  assert.match(index,/libria-pdf-loader\.js\?v=1/);
  assert.match(pdfLoader,/window\.LibriaLoadPdf/);
  assert.match(pdfLoader,/vendor\/pdf\.min\.js/);
  assert.match(pdfLoader,/libria-pdf-worker\.js/);
  assert.match(formats,/async function ensureJSZip\(\)/);
  assert.match(formats,/script\.src='\.\/vendor\/jszip\.min\.js'/);
  assert.doesNotThrow(()=>new Script(pdfLoader));
});

test('a biblioteca-fonte permanece acessível ao catálogo sem renderizar capas duplicadas fora da tela',()=>{
  assert.match(index,/class="library libria-catalog-source" id="library"/);
  assert.match(shell,/\.libria-catalog-source\{display:none!important\}/);
  assert.match(index,/libria-book\.css\?v=9/);
});

test('o catálogo lê metadados sem reter arquivos PDF, EPUB ou partes de áudio em memória',()=>{
  assert.match(importer,/objectStore\('books'\)\.openCursor\(\)/);
  assert.match(importer,/const \{data,audioParts,\.\.\.metadata\}=book/);
  assert.match(importer,/audioPartsCount=Number\(book\.audioPartsCount\)\|\|book\.audioParts\?\.length\|\|0/);
  assert.doesNotMatch(importer,/readAll\('books'\)/);
  assert.doesNotMatch(importer,/recoverQueue|recoverInBackground/);
});

test('lombadas são processadas apenas perto da tela, uma por vez e em resolução limitada',()=>{
  assert.match(spines,/new IntersectionObserver/);
  assert.match(spines,/rootMargin:'220px 0px'/);
  assert.match(spines,/let scheduled=false,running=false/);
  assert.match(spines,/const dpr=Math\.min\(2\.5/);
  assert.match(spines,/requestIdleCallback/);
  assert.match(spines,/if\(running\|\|!queue\.length\)return/);
});

test('a home monta menos cartões e adia seções mais distantes',()=>{
  assert.match(catalog,/const homePageSize=15/);
  assert.match(home,/rootMargin:'220px 0px'/);
});

test('o cache PWA não duplica workers nem baixa imagens de cenários no início',()=>{
  assert.match(sw,/const CACHE = 'libria-v188'/);
  assert.match(sw,/resources\.add\(new URL\('\.\/vendor\/pdf\.worker\.min\.js\?v=3\.11\.174'/);
  assert.doesNotMatch(sw,/fallback=3|fallback=4/);
  assert.doesNotMatch(sw,/assets\/customizador\/.*\.png/);
  assert.match(sw,/names\.filter\(name => name !== CACHE && PROJECT_CACHE\.test\(name\)\)/);
  assert.doesNotMatch(sw,/const previous = names\.filter/);
});

console.log('LIBRIA startup: lazy PDF/ZIP, metadata-only catalog, visible spine queue and compact PWA cache verified.');

test('módulos secundários carregam no tempo ocioso, fora da abertura',()=>{
  assert.doesNotMatch(index,/<script src="\.\/aurora-exclusao-particulas\.js/);
  assert.doesNotMatch(index,/<script src="\.\/aurora-desfragmentacao-lab\.js/);
  assert.match(index,/libria-lazy-secundarios\.js\?v=1/);
  assert.match(lazy,/requestIdleCallback/);
  assert.match(lazy,/aurora-exclusao-particulas\.js\?v=10/);
  assert.match(lazy,/aurora-desfragmentacao-lab\.js\?v=4/);
  assert.doesNotThrow(()=>new Script(lazy));
  // Continuam no cache offline explícito do PWA.
  assert.match(sw,/resources\.add\(new URL\('\.\/aurora-exclusao-particulas\.js\?v=10'/);
  assert.match(sw,/resources\.add\(new URL\('\.\/aurora-desfragmentacao-lab\.js\?v=4'/);
});
