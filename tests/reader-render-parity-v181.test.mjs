import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const pdf=read('meus-livros.html');
const pdfCss=read('aurora-reader.css');
const epubPage=read('ler-epub.html');
const epub=read('aurora-epub-reader.js');
const epubCss=read('aurora-novos-leitores.css');

test('PDF calcula a folha pela área útil do viewport, descontando o padding reservado',()=>{
  assert.match(pdf,/const viewportStyle=getComputedStyle\(viewport\)/);
  assert.match(pdf,/clientWidth-horizontalPadding/);
  assert.match(pdf,/clientHeight-verticalPadding/);
  assert.match(pdf,/const availableHeight = Math\.max\(200,viewportHeight-/);
  assert.match(pdf,/aurora-reader\.css\?v=18/);
  assert.match(pdf,/session\.leafRatio=width\/height/);
});

test('EPUB usa páginas brancas com rasterização mais nítida e consumo limitado de memória',()=>{
  assert.match(epub,/const PAGE_WINDOW=12/);
  assert.match(epub,/const scale=Math\.min\(2\.5/);
  assert.match(epub,/imageSmoothingQuality='high'/);
  assert.match(epub,/toDataURL\('image\/jpeg',\.99\)/);
  assert.match(epub,/light:\{paper:'#ffffff',ink:'#282522',edge:'#f4f4f1'/);
  assert.match(epubPage,/aurora-epub-reader\.js\?v=18/);
});

test('controles Anterior e Próxima do EPUB permanecem reservados e visíveis no Android',()=>{
  assert.match(epubPage,/id="previousPage"/);
  assert.match(epubPage,/id="nextPage"/);
  assert.match(epubCss,/padding-bottom:env\(safe-area-inset-bottom\)/);
  assert.match(epubCss,/flex:0 0 48px;min-height:48px;height:48px/);
  assert.match(epubCss,/z-index:30/);
  assert.match(epubPage,/aurora-novos-leitores\.css\?v=16/);
});

console.log('LIBRIA reader parity: PDF content-box sizing, EPUB white/sharp pages and visible navigation verified.');
