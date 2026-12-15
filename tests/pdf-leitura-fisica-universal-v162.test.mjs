import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const html=read('meus-livros.html');
const index=read('index.html');
const readerCss=read('aurora-reader.css');
const showcaseCss=read('aurora-sala-3d.css');

test('o mesmo acabamento de livro físico é aplicado a qualquer PDF',()=>{
  assert.match(html,/classList\.add\('aurora-page-curl-preview'\)/);
  assert.doesNotMatch(html,/visualTitle|reasonPdf|razao e sensibilidade/);
  assert.match(html,/session\.physicalBook=true/);
  assert.doesNotMatch(html,/if\(innerWidth>=670\|\|!session\.physicalBook\)return/);
  assert.match(html,/if\(!session\|\|session.closed\|\|!session.physicalBook\)return/);
  assert.match(html,/aurora-reader-volume__sheets/);
  assert.match(readerCss,/\.reader\.aurora-page-curl-preview \.aurora-reader-volume__sheets/);
  assert.match(html,/flippingTime:500,usePortrait:session\.portraitLayout,mobileScrollSupport:false,swipeDistance:20/);
});

test('a capa salva preenche apenas a primeira página realmente vazia',()=>{
  assert.match(html,/async function isBlankPdfPage\(page\)/);
  assert.match(html,/if\(await isBlankPdfPage\(firstPage\)\)/);
  assert.match(html,/session\.frontCoverImage=storedCover/);
  assert.match(html,/number===1&&session\.frontCoverImage/);
  assert.match(html,/renderStoredCoverPage\(session,page\)/);
  assert.match(html,/session\.total = session\.pdf\.numPages/);
  assert.match(html,/session\.pages\.push\(page\)/);
});

test('a detecção distingue página vazia, página com texto e página com imagem ou vetor',async()=>{
  const source=html.match(/async function isBlankPdfPage\(page\)\{[\s\S]*?\n    \}/)?.[0];
  assert.ok(source,'função de detecção da primeira página encontrada');
  const OPS={
    paintImageXObject:1,paintInlineImageXObject:2,paintImageMaskXObject:3,
    paintJpegXObject:4,constructPath:5,shadingFill:6,paintFormXObjectBegin:7
  };
  const isBlank=runInNewContext('('+source+')',{window:{pdfjsLib:{OPS}}});
  const page=(items=[],fnArray=[])=>({
    getTextContent:async()=>({items:items.map(str=>({str}))}),
    getOperatorList:async()=>({fnArray})
  });
  assert.equal(await isBlank(page()),true,'folha sem texto nem desenho é vazia');
  assert.equal(await isBlank(page(['Uma frase na folha'])),false,'texto original é preservado');
  assert.equal(await isBlank(page([],[OPS.paintImageXObject])),false,'capa digitalizada não é substituída');
  assert.equal(await isBlank(page([],[OPS.constructPath])),false,'arte vetorial não é substituída');
});

test('a geometria da folha usa a proporção predominante do miolo',async()=>{
  const source=html.match(/async function referencePageForPdf\(pdf,fallback\)\{[\s\S]*?\n    \}/)?.[0];
  assert.ok(source,'função de seleção da página de referência encontrada');
  const choose=runInNewContext('('+source+')');
  const ratios=[.72,.72,.72,.72,.78,.78,.84,.84,.84,.72,.72];
  const pages=ratios.map((ratio,index)=>({number:index+2,getViewport:()=>({width:ratio*1000,height:1000})}));
  const pdf={numPages:12,getPage:async number=>pages[number-2]};
  const fallback={number:1};
  const selected=await choose(pdf,fallback);
  assert.equal(selected.number,2,'escolhe a primeira página da proporção mais frequente');
  assert.equal(await choose({numPages:1,getPage:async()=>null},fallback),fallback,'PDF de uma página usa a própria primeira folha');
});

test('Biblioteca e gênero ocupam a mesma linha e ficam alinhados no celular',()=>{
  assert.match(index,/id="auroraShowBack">← Biblioteca/);
  assert.match(index,/id="auroraShowCategory"/);
  assert.match(showcaseCss,/\.aurora-show-controls\{[\s\S]*?display:grid;grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\)/);
  assert.match(showcaseCss,/align-items:center/);
  assert.match(showcaseCss,/white-space:nowrap/);
  assert.match(showcaseCss,/text-align:right/);
});

console.log('PDF v162: leitor físico universal, primeira folha sem conteúdo e cabeçalho alinhado verificados.');
