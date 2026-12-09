import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const reader=read('meus-livros.html');
const readerCss=read('aurora-reader.css');
const showcase=read('index.html');
const showcaseCss=read('aurora-sala-3d.css');
const worker=read('sw.js');
const manifest=JSON.parse(read('manifest.webmanifest'));

// O acabamento não pode depender do nome de um único livro.
assert.match(reader,/classList\.add\('aurora-page-curl-preview'\)/);
assert.doesNotMatch(reader,/visualTitle|reasonPdf|razao e sensibilidade/);
assert.match(reader,/session\.physicalBook=true/);
assert.match(reader,/function installFullHeightTurn\(session\)/);
assert.match(reader,/if\(innerWidth>=670\|\|!session\.physicalBook\)return/);
assert.match(reader,/installFullHeightTurn\(session\)/);
assert.match(reader,/if\(!session\|\|session.closed\|\|!session.physicalBook\)return/);
assert.match(reader,/const physicalSheet=session\.physicalBook&&session\.leafRatio>0/);
assert.match(reader,/async function referencePageForPdf\(pdf,fallback\)/);
assert.match(reader,/session\.leafRatio=width\/height/);
assert.match(reader,/flippingTime:900,usePortrait:portraitLayout,mobileScrollSupport:false,swipeDistance:20/);

// A primeira folha original é preservada quando tem conteúdo.
// Só uma página realmente vazia pode receber a capa original/personalizada salva.
assert.match(reader,/async function isBlankPdfPage\(page\)/);
assert.match(reader,/page\.getTextContent\(\).*page\.getOperatorList\(\)/s);
assert.match(reader,/coverSource!=='generated'/);
assert.match(reader,/number===1&&session\.frontCoverImage/);
assert.match(reader,/async function renderStoredCoverPage\(session,page\)/);
assert.match(reader,/if\(!content\)\{/);
assert.match(reader,/page\.render\(/);
assert.match(reader,/session\.flip\.loadFromHTML\(session\.pages\)/);
assert.match(reader,/persistProgress\(session\)/);

// O cabeçalho do livro mantém Biblioteca à esquerda e o gênero à direita.
assert.match(showcase,/<button type="button" id="auroraShowBack">← Biblioteca<\/button>/);
assert.match(showcase,/id="auroraShowCategory"/);
assert.match(showcaseCss,/display:grid;grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\)/);
assert.match(showcaseCss,/text-align:right;text-overflow:ellipsis/);

// As camadas de papel, lombada e acabamento continuam atrás/ao lado da folha.
for(const selector of [
  'aurora-reader-volume__cover','aurora-reader-volume__sheets',
  'aurora-reader-volume__cut','aurora-reader-finishing__gutter'
])assert.ok(readerCss.includes(selector),'Acabamento físico ausente: '+selector);

// Cache PWA e folhas de estilo versionados para que o celular receba o leitor novo.
assert.equal(manifest.start_url,'./index.html?v=171');
assert.match(worker,/const CACHE = 'libria-v171'/);
assert.match(reader,/aurora-reader\.css\?v=17/);
assert.match(reader,/manifest\.webmanifest\?v=171/);
console.log('LIBRIA v165: leitor físico universal, primeira página preservada e cabeçalho alinhado verificados.');
