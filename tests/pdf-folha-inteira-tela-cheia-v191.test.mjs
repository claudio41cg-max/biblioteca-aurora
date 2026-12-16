import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const pdf=read('meus-livros.html');
const readerCss=read('aurora-reader.css');
const epubPage=read('ler-epub.html');
const epub=read('aurora-epub-reader.js');
const helper=read('libria-reader-fullscreen.js');
const helperCss=read('libria-reader-fullscreen.css');
const sw=read('sw.js');
const geometry=createRequire(import.meta.url)('../libria-reader-geometry.js');

// Celulares de referência: 390x844, 360x780 e S24 FE (412x915 aprox.).
const PHONES=[[390,844],[360,780],[412,915]];
// Proporções de página: livro 420x630, EPUB-like 0.64 e A4.
const RATIOS=[420/630,0.64,595/842];

test('folha do PDF inteira: acabamento atrás do conteúdo, sem cobrir bordas',()=>{
  assert.match(readerCss,/\.aurora-reader-finishing\{\s*\/\* v190:[^*]*\*\/\s*position:absolute;z-index:1;/);
  assert.doesNotMatch(readerCss,/\.aurora-reader-finishing\{\s*position:absolute;z-index:3/);
  assert.match(readerCss,/\.page:not\(\.text-page\) canvas\{\s*\/\* contain:[^*]*\*\/\s*object-fit:contain;/);
  // v192: margens aparadas com respiração; capa inteira contida (0.99).
  assert.match(pdf,/detectPdfCrop/);
  assert.match(pdf,/canvas\.height\/natural\.height\)\*0\.99/);
  // Geometria compartilhada carregada nos dois leitores.
  for(const page of [pdf,epubPage])assert.match(page,/libria-reader-geometry\.js\?v=2/);
});

test('geometria: página do PDF contida inteira na folha, sem corte lateral',()=>{
  for(const [W,H] of PHONES)for(const ratio of RATIOS){
    for(const fullscreen of [false,true]){
      const leaf=geometry.pdfLeafSize({innerWidth:W,innerHeight:H,
        viewportWidth:W,viewportHeight:H-139,portrait:true,ratio,fullscreen});
      const page=geometry.containedPage({leafWidth:leaf.width,leafHeight:leaf.height,pageRatio:ratio});
      assert.ok(page.x>=0&&page.y>=0,`${W}x${H} r=${ratio} fs=${fullscreen}: página fora da folha`);
      assert.ok(page.right<=leaf.width&&page.bottom<=leaf.height,
        `${W}x${H} r=${ratio} fs=${fullscreen}: página cortada (${page.right}>${leaf.width} ou ${page.bottom}>${leaf.height})`);
      assert.ok(Math.abs(page.width/page.height-ratio)<1e-9,'página deformada');
    }
  }
});

test('tela cheia de verdade: folha = tela toda, sem faixa marrom',()=>{
  for(const [W,H] of PHONES)for(const ratio of RATIOS){
    const leaf=geometry.pdfLeafSize({innerWidth:W,innerHeight:H,
      viewportWidth:W,viewportHeight:H,portrait:true,ratio,fullscreen:true});
    assert.equal(leaf.width,W,`folha deveria ter a largura da tela (${W})`);
    assert.equal(leaf.height,H,`folha deveria ter a altura da tela (${H})`);
    const epubLeaf=geometry.epubLeafSize({availableWidth:W,availableHeight:H,innerWidth:W,fullscreen:true});
    assert.deepEqual(epubLeaf,{width:W,height:H});
  }
  const spread=geometry.pdfLeafSize({innerWidth:844,innerHeight:390,
    viewportWidth:844,viewportHeight:390,portrait:false,ratio:0.667,fullscreen:true});
  assert.equal(spread.width*2,844);
  assert.equal(spread.height,390);
  assert.match(helperCss,/\.reader\.libria-reader-fullscreen \.viewport\{[^}]*padding:0;/);
  assert.match(helperCss,/\.reader\.libria-reader-fullscreen \.aurora-reader-volume,\s*\n\.reader\.libria-reader-fullscreen \.aurora-reader-finishing\{display:none!important\}/);
  assert.match(helperCss,/body\.epub-reader\.libria-reader-fullscreen \.reader-stage\{[^}]*padding:0;/);
  assert.match(helperCss,/body\.epub-reader\.libria-reader-fullscreen \.flip-host\{\s*\n\s*max-width:none!important/);
});

test('folha normal maior: usa quase toda a largura do celular',()=>{
  const leaf=geometry.pdfLeafSize({innerWidth:390,innerHeight:844,
    viewportWidth:390,viewportHeight:705,portrait:true,ratio:420/630,fullscreen:false});
  // Antes (v190) eram 318px (81,5% da tela); agora são 354px (90,8%).
  assert.equal(leaf.width,354);
  assert.ok(leaf.width/390>0.9);
});

test('botão de tela cheia no PDF, EPUB e TXT, fácil de tocar e acessível',()=>{
  for(const page of [pdf,epubPage]){
    assert.match(page,/id="readerFullscreen"[^>]*aria-label="Ler em tela cheia"[^>]*aria-pressed="false"/);
    assert.match(page,/libria-reader-fullscreen\.css\?v=3/);
    assert.match(page,/libria-reader-fullscreen\.js\?v=3/);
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

test('tela cheia não perde a página: PDF reconstrói a folha, EPUB reflui',()=>{
  assert.match(pdf,/function buildReaderFlip\(session,width,height\)/);
  assert.match(pdf,/readerLeafSize\(active,activeFullscreen\)/);
  assert.match(pdf,/if\(session\.page\)session\.flip\.turnToPage\(session\.page\)/);
  assert.doesNotMatch(pdf,/innerWidth-72,viewportWidth-56/);
  assert.doesNotMatch(pdf,/\(innerWidth-8\)\/\(session\.leafWidth\*spread\)/);
  assert.match(epub,/libria-reader-fullscreen/);
  assert.match(epub,/loadChapter\(chapter,page\)/);
  assert.match(epub,/LibriaReaderGeometry\.epubLeafSize/);
  assert.match(sw,/const CACHE = 'libria-v192'/);
});
