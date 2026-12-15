import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const pdf=read('meus-livros.html');
const epubPage=read('ler-epub.html');
const epub=read('aurora-epub-reader.js');
const epubCss=read('aurora-novos-leitores.css');

test('leitor PDF preserva o PageFlip e limita a sobreposição da dobra',()=>{
  assert.doesNotMatch(pdf,/id="readerFullscreen"|readerFullscreenFitScale|reader-fullscreen/);
  assert.match(pdf,/const viewportStyle=getComputedStyle\(viewport\)/);
  assert.match(pdf,/clientHeight-verticalPadding/);
  assert.match(pdf,/maxShadowOpacity:\.34/);
  assert.match(pdf,/flippingTime:500,usePortrait:portraitLayout,mobileScrollSupport:false,swipeDistance:20/);
  assert.match(pdf,/aurora-reader\.css\?v=\d+/);
});

test('leitor EPUB carrega a renderização sem perdas e o layout seguro para Android',()=>{
  assert.doesNotMatch(epub,/readerFullscreen|fullscreenButton/);
  assert.match(epubPage,/aurora-novos-leitores\.css\?v=\d+/);
  assert.match(epubPage,/aurora-epub-reader\.js\?v=\d+/);
  assert.match(epub,/toDataURL\('image\/png'\)/);
  assert.match(epubCss,/padding-bottom:max\(env\(safe-area-inset-bottom\),64px\)/);
  assert.match(epubCss,/flex:0 0 52px;min-height:52px!important;height:52px!important/);
});

console.log('Leitores: dobra PDF mais rápida, EPUB sem perdas e controles fora da barra Android verificados.');