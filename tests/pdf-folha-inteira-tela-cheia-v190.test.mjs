import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const pdf=read('meus-livros.html');
const readerCss=read('aurora-reader.css');
const epubPage=read('ler-epub.html');
const epub=read('aurora-epub-reader.js');
const helper=read('libria-reader-fullscreen.js');
const helperCss=read('libria-reader-fullscreen.css');
const sw=read('sw.js');

test('folha do PDF inteira: acabamento atrás do conteúdo, sem cobrir bordas',()=>{
  // O acabamento decorativo não pode ficar sobre a página (z-index 3 cortava).
  assert.match(readerCss,/\.aurora-reader-finishing\{\s*\/\* v190:[^*]*\*\/\s*position:absolute;z-index:1;/);
  assert.doesNotMatch(readerCss,/\.aurora-reader-finishing\{\s*position:absolute;z-index:3/);
  // Página inteira, sem deformar nem cortar.
  assert.match(readerCss,/\.page:not\(\.text-page\) canvas\{\s*\/\* contain:[^*]*\*\/\s*object-fit:contain;/);
  // Largura reserva o volume físico (folha virada à esquerda + corte à direita).
  assert.match(pdf,/Math\.min\(540,innerWidth-72,viewportWidth-56\)/);
});

test('botão de tela cheia no PDF, EPUB e TXT, fácil de tocar e acessível',()=>{
  for(const page of [pdf,epubPage]){
    assert.match(page,/id="readerFullscreen"[^>]*aria-label="Ler em tela cheia"[^>]*aria-pressed="false"/);
    assert.match(page,/libria-reader-fullscreen\.css\?v=1/);
    assert.match(page,/libria-reader-fullscreen\.js\?v=1/);
  }
  assert.match(helperCss,/#readerFullscreen\{\s*min-width:44px;min-height:44px/);
  assert.match(helperCss,/width:100dvw!important;height:100dvh!important/);
});

test('tela cheia usa Fullscreen API com fallback CSS e sai com ESC',()=>{
  assert.match(helper,/root\.requestFullscreen/);
  assert.match(helper,/document\.exitFullscreen/);
  assert.match(helper,/fullscreenchange/);
  assert.match(helper,/event\.key === 'Escape'/);
  assert.match(helper,/libria-reader-fullscreen/);
  assert.match(helper,/Sair da tela cheia/);
});

test('tela cheia não perde a página: PDF escala a folha inteira, EPUB reflui',()=>{
  assert.match(pdf,/session\.fullscreen&&session\.leafWidth/);
  assert.match(pdf,/\(innerWidth-8\)\/\(session\.leafWidth\*spread\)/);
  assert.match(pdf,/onChange:activeFullscreen=>/);
  assert.match(epub,/libria-reader-fullscreen/);
  assert.match(epub,/loadChapter\(chapter,page\)/);
  // Cache novo para o PWA receber a correção.
  assert.match(sw,/const CACHE = 'libria-v190'/);
});
