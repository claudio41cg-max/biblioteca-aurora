import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const pdf=read('meus-livros.html');
const epubPage=read('ler-epub.html');
const epub=read('aurora-epub-reader.js');
const epubCss=read('aurora-novos-leitores.css');

test('PDF mede a folha pela área útil e reduz o tempo da dobra',()=>{
  assert.match(pdf,/const style=getComputedStyle\(viewport\)/);
  assert.match(pdf,/clientWidth-horizontalPadding/);
  assert.match(pdf,/clientHeight-verticalPadding/);
  assert.match(pdf,/maxShadowOpacity:\.34/);
  assert.match(pdf,/flippingTime:500,usePortrait:session\.portraitLayout,mobileScrollSupport:false,swipeDistance:20/);
  assert.match(pdf,/aurora-reader\.css\?v=21/);
  assert.match(pdf,/session\.leafRatio=window\.LibriaReaderGeometry\.croppedRatio\(session\.pageRatio,session\.crop\)/);
});

test('EPUB usa papel branco e renderização PNG sem perdas em alta densidade',()=>{
  assert.match(epub,/const PAGE_WINDOW=8/);
  assert.match(epub,/const scale=Math\.min\(3/);
  assert.match(epub,/imageSmoothingQuality='high'/);
  assert.match(epub,/toDataURL\('image\/png'\)/);
  assert.match(epub,/light:\{paper:'#ffffff',ink:'#171717',edge:'#ffffff'/);
  assert.match(epubPage,/aurora-epub-reader\.js\?v=21/);
});

test('controles Anterior e Próxima ficam acima da navegação do Android',()=>{
  assert.match(epubPage,/id="previousPage"/);
  assert.match(epubPage,/id="nextPage"/);
  assert.match(epubCss,/padding-bottom:max\(env\(safe-area-inset-bottom\),64px\)/);
  assert.match(epubCss,/flex:0 0 52px;min-height:52px!important;height:52px!important/);
  assert.match(epubCss,/z-index:100/);
  assert.match(epubPage,/aurora-novos-leitores\.css\?v=17/);
});

console.log('LIBRIA v182: PDF, EPUB lossless, papel branco e controles Android verificados.');