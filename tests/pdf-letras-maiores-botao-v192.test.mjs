import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const pdf=read('meus-livros.html');
const readerCss=read('aurora-reader.css');
const helper=read('libria-reader-fullscreen.js');
const helperCss=read('libria-reader-fullscreen.css');
const sw=read('sw.js');
const geometry=createRequire(import.meta.url)('../libria-reader-geometry.js');

// Livro típico ("Casa do Lago"): texto de 11% a 89% da largura e de 9% a
// 91% da altura da página; o resto é margem branca.
const bookBoxes=[{left:0.11,top:0.09,right:0.89,bottom:0.91}];

test('aparo de margens: recorta só o branco, com respiração, sem tocar no texto',()=>{
  const crop=geometry.contentCrop(bookBoxes);
  assert.equal(crop.trimmed,true);
  assert.ok(crop.left<0.11&&crop.right>0.89,'respiração lateral ao redor do texto');
  assert.ok(crop.top<0.09&&crop.bottom>0.91,'respiração vertical ao redor do texto');
  assert.ok(crop.width>0.78&&crop.width<0.85,`largura do recorte ${crop.width}`);
  // Letra cresce de verdade ao ampliar o recorte até a largura da tela.
  const gain=geometry.letterGain(crop);
  assert.ok(gain>1.2,`ganho de letra deveria passar de 20% (foi ${gain})`);
});

test('aparo seguro: texto encostado na borda ou amostra fraca não apara',()=>{
  const edge=geometry.contentCrop([{left:0.01,top:0.02,right:0.99,bottom:0.98}]);
  assert.ok(edge.left<=0.01&&edge.right>=0.99,'não corta texto na borda');
  assert.equal(geometry.contentCrop([]).trimmed,false);
  // Título de capítulo / legenda: amostra esparsa não vira recorte.
  assert.equal(geometry.contentCrop([{left:0.3,top:0.4,right:0.7,bottom:0.5}]).trimmed,false);
  assert.equal(geometry.letterGain(geometry.contentCrop([])),1);
});

test('letra na tela cheia: bloco de texto ocupa quase toda a largura da tela',()=>{
  const crop=geometry.contentCrop(bookBoxes);
  for(const W of [390,412]){
    // Antes (v191): página inteira na largura da tela, texto = 78% dela.
    const before=0.78*W;
    // Agora: recorte na largura da tela, texto = 78% do recorte ampliado.
    const after=(0.78/crop.width)*W;
    assert.ok(after/W>0.93,`texto deveria ocupar >93% da tela (${after/W})`);
    assert.ok(after/before>1.2,'letra pelo menos 20% maior que na v191');
  }
  const ratio=geometry.croppedRatio(420/630,crop);
  assert.ok(ratio<420/630&&ratio>0.5,'folha com proporção do bloco de texto');
});

test('folha virando sem corte embaixo: reserva de altura e viewport sem cortar',()=>{
  const leaf=geometry.pdfLeafSize({innerWidth:390,innerHeight:844,
    viewportWidth:390,viewportHeight:705,portrait:true,ratio:0.6,fullscreen:false});
  assert.ok(leaf.height<=705-56,`folha ${leaf.height} sem folga para virar`);
  assert.match(readerCss,/\.reader:not\(\.zoomed\):not\(\.libria-reader-fullscreen\) \.viewport\{overflow:visible\}/);
});

test('leitor PDF mede margens, apara o miolo e nunca apara a capa',()=>{
  assert.match(pdf,/async function detectPdfCrop\(session\)/);
  assert.match(pdf,/LibriaReaderGeometry\.contentCrop\(boxes\)/);
  assert.match(pdf,/session\.crop=await detectPdfCrop\(session\)/);
  assert.match(pdf,/const crop=\(number>1&&!page\.rotate&&session\.crop\?\.trimmed\)\?session\.crop:null/);
  assert.match(pdf,/offsetX=-crop\.left\*natural\.width\*scale/);
});

test('botão de sair: menor, semitransparente, some sozinho e volta ao tocar',()=>{
  assert.match(helper,/HIDE_AFTER_MS = 2500/);
  assert.match(helper,/libria-fs-button-hidden/);
  assert.match(helper,/revealButton/);
  // Toque que revela o botão não vira a página.
  assert.match(helper,/buttonHidden && !button\.contains\(event\.target\)/);
  assert.match(helper,/event\.stopPropagation\(\)/);
  assert.match(helper,/Sair da tela cheia/);
  assert.match(helperCss,/#readerFullscreen\.libria-fs-button-hidden\{\s*\n\s*opacity:0!important;pointer-events:none!important/);
  assert.match(helperCss,/background:#201b1780/);
  assert.match(helperCss,/min-width:40px;min-height:40px/);
  assert.match(sw,/const CACHE = 'libria-v192'/);
});
