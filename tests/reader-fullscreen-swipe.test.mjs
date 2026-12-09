import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const pdf=read('meus-livros.html');
const pdfCss=read('aurora-reader.css');
const epubPage=read('ler-epub.html');
const epub=read('aurora-epub-reader.js');
const epubCss=read('aurora-novos-leitores.css');

test('leitor PDF restaurado à versão anterior às alterações de tela inteira',()=>{
  assert.doesNotMatch(pdf,/id="readerFullscreen"/);
  assert.doesNotMatch(pdf,/readerFullscreenFitScale|reader-fullscreen/);
  assert.match(pdf,/flippingTime:900,usePortrait:portraitLayout,mobileScrollSupport:false,swipeDistance:20/);
  assert.match(pdf,/const leafHeight = portraitLayout \? Math\.min\(Math\.floor\(\$\('viewport'\)\.clientHeight-2\),Math\.ceil\(height\*1\.06\)\) : height/);
  assert.match(pdf,/aurora-reader\.css\?v=17/);
  assert.doesNotMatch(pdfCss,/\.reader\.reader-fullscreen/);
});

test('leitor EPUB restaurado à versão anterior às alterações de tela inteira',()=>{
  assert.doesNotMatch(epubPage,/id="fullscreenButton"/);
  assert.doesNotMatch(epub,/readerFullscreen|fullscreenButton/);
  assert.doesNotMatch(epubCss,/\.epub-reader\.reader-fullscreen/);
  assert.match(epubPage,/aurora-novos-leitores\.css\?v=15/);
  assert.match(epubPage,/aurora-epub-reader\.js\?v=17/);
});

console.log('Leitores restaurados para a versão estável anterior ao recurso de tela inteira; folheio e geometria originais preservados.');
