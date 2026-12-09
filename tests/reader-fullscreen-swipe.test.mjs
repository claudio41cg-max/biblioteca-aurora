import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const pdf=read('meus-livros.html');
const pdfCss=read('aurora-reader.css');
const epubPage=read('ler-epub.html');
const epub=read('aurora-epub-reader.js');
const epubCss=read('aurora-novos-leitores.css');

test('PDF oferece controle de tela inteira e preserva o botão de retorno do Android',()=>{
  assert.match(pdf,/id="readerFullscreen"/);
  assert.match(pdf,/history\.pushState\(\{libriaReaderFullscreen:true\}/);
  assert.match(pdf,/window\.addEventListener\('popstate',\(\)=>\{if\(readerFullscreen\)leaveReaderFullscreen\(\)\}\)/);
  assert.match(pdf,/event\.key==='Escape'&&readerFullscreen/);
  assert.match(pdfCss,/\.reader\.reader-fullscreen \.readerhead/);
  assert.match(pdfCss,/\.reader\.reader-fullscreen \.viewport/);
  assert.match(pdf,/readerFullscreenFitScale/);
});

test('EPUB e TXT oferecem o mesmo modo imersivo, retornando sem fechar o livro',()=>{
  assert.match(epubPage,/id="fullscreenButton"/);
  assert.match(epub,/history\.pushState\(\{libriaEPUBFullscreen:true\}/);
  assert.match(epub,/window\.addEventListener\('popstate',\(\)=>\{if\(readerFullscreen\)leaveReaderFullscreen\(\)\}\)/);
  assert.match(epub,/event\.key==='Escape'/);
  assert.match(epubCss,/\.epub-reader\.reader-fullscreen \.reader-stage/);
});

test('os dois leitores mantêm StPageFlip e aceitam arrastos mais curtos',()=>{
  assert.match(pdf,/new St\.PageFlip\(host/);
  assert.match(pdf,/flippingTime:760[^\n]*swipeDistance:12/);
  assert.match(epub,/new St\.PageFlip\(host/);
  assert.match(epub,/flippingTime:760[^\n]*swipeDistance:12/);
  assert.match(epub,/Math\.abs\(dx\)<32/);
  assert.match(pdfCss,/\.reader:not\(\.text-mode\):not\(\.zoomed\) \.viewport\{touch-action:none\}/);
  assert.match(epubCss,/\.epub-reader \.reader-stage\{touch-action:none\}/);
});

test('os scripts JavaScript dos leitores continuam sintaticamente válidos',()=>{
  const inline=[...pdf.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map(match=>match[1]).filter(source=>source.trim());
  assert.equal(inline.length,2);
  for(const source of inline)new Script(source);
  new Script(epub);
});
console.log('Reader UX: full-screen PDF/EPUB/TXT, Android back exit, StPageFlip and smoother touch gestures verified.');
