import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const html=read('meus-livros.html');
const sw=read('sw.js');
const launcher=read('aurora-sala-3d.js');

// O leitor não pode substituir o método interno do StPageFlip nem fixar o Y.
// A posição vertical da ponta deve continuar acompanhando o dedo do usuário.
assert.doesNotMatch(html,/softenPageCornerLift|installFullHeightTurn|controller\.do\s*=/);
assert.match(html,/session\.flip\.loadFromHTML\(session\.pages\);/);

// Folha, canvas e PageFlip usam a mesma proporção; não existe folha 6% maior.
assert.match(html,/session\.leafRatio=window\.LibriaReaderGeometry\.croppedRatio\(session\.pageRatio,session\.crop\)/);
assert.match(html,/const physicalSheet=session\.physicalBook&&session\.leafRatio>0/);
assert.match(html,/canvas\.height=Math\.max\(1,Math\.round\(canvas\.width\/session\.leafRatio\)\)/);
assert.match(html,/scale=canvas\.width\/\(natural\.width\*crop\.width\)/);
assert.match(html,/offsetY=-crop\.top\*natural\.height\*scale/);
assert.match(html,/width,height,size:'fixed',showCover:true,drawShadow:true,maxShadowOpacity:\.34/);
assert.doesNotMatch(html,/height\*1\.06|leafHeight/);

// A animação, os controles e a persistência continuam no motor original.
assert.match(html,/flippingTime:500,usePortrait:session\.portraitLayout,mobileScrollSupport:false,swipeDistance:20/);
assert.match(html,/\.flip\.flipNext\('bottom'\)/);
assert.match(html,/\.flip\.flipPrev\('bottom'\)/);
assert.match(html,/session\.flip\.on\('flip'/);
assert.match(html,/persistProgress\(session\)/);
assert.match(launcher,/meus-livros\.html\?livro=.*&v=34/);
assert.match(sw,/const CACHE = '(?:aurora|libria)-v\d+'/);

console.log('LIBRIA: gesto natural do StPageFlip preservado; folha e canvas com dimensões correspondentes; sem pinagem vertical.');
