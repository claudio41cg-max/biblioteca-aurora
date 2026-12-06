import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const html=read('ouvir-livro.html');
const css=read('aurora-audiobook-3d.css');
const player=read('aurora-audiobook.js');
const showcase=read('aurora-sala-3d.js');
const worker=read('sw.js');
const manifest=JSON.parse(read('manifest.webmanifest'));
const packageJson=JSON.parse(read('package.json'));

// A capa é montada como um livro de seis faces, não como uma imagem plana.
assert.match(html,/class="audio-book-stage"/);
assert.match(html,/class="audio-book-float"/);
assert.match(html,/id="audioBook3d" class="audio-book-3d"/);
for(const face of ['volume-cover','volume-back','volume-spine','volume-edge','volume-top','volume-bottom','volume-paper'])
  assert.ok(html.includes('class="'+face+'"'),'Face 3D ausente: '+face);
assert.match(html,/id="audioCover" class="audio-cover"/);
assert.match(css,/perspective:1400px/);
assert.match(css,/transform-style:preserve-3d/);
assert.match(css,/rotateY\(-22deg\)/);
assert.match(css,/volume-spine/);
assert.match(css,/volume-edge/);
assert.match(css,/repeating-linear-gradient/);
assert.match(css,/audio-book-float/);
assert.match(css,/prefers-reduced-motion/);

// A geometria respeita a proporção da capa e a espessura usa as partes do audiobook.
assert.match(player,/audioCover\.naturalWidth\/audioCover\.naturalHeight/);
assert.match(player,/--book-ratio/);
assert.match(player,/--half-depth/);
assert.match(player,/AuroraBookGeometry\?\.cssHalfDepth/);
assert.match(html,/libria-book-geometry\.js\?v=1/);
assert.match(player,/book\.back/);
assert.match(player,/book\.spine/);
assert.match(player,/audioPlaceholderTitle/);
assert.match(player,/audioPlaceholderAuthor/);

// O player continua com reprodução contínua, velocidade, saltos e salvamento.
for(const id of ['audio','audioSeek','skipBack','skipAhead','play','speed','audioPart'])
  assert.ok(html.includes('id="'+id+'"'),'Controle de áudio ausente: '+id);
assert.match(player,/audio\.playbackRate/);
assert.match(player,/audio\.addEventListener\('ended'/);
assert.match(player,/formats\.saveRecord\('progress'/);
assert.match(player,/Array\.isArray\(book\.audioParts\)/);
assert.match(player,/audio\.currentTime\+15/);
assert.match(player,/audio\.currentTime-15/);

// A seleção continua abrindo o mesmo leitor de audiolivro, agora com cache novo.
assert.match(showcase,/ouvir-livro\.html\?livro=.*&v=2/);
assert.match(html,/aurora-audiobook-3d\.css\?v=2/);
assert.match(html,/aurora-audiobook\.js\?v=7/);
assert.match(worker,/const CACHE = 'libria-v171'/);
assert.match(worker,/const HOME = '\.\/index\.html\?v=171'/);
assert.equal(manifest.start_url,'./index.html?v=171');
assert.ok(packageJson.scripts['test:catalogo'].includes('tests/audiobook-3d-v163.test.mjs'));

new Function(player);
new Function(showcase);
console.log('LIBRIA v165: capa do audiolivro em livro 3D e controles de áudio preservados.');
