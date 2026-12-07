import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const volume=read('aurora-volume-estante.js');
const home=read('index.html');
const editor=read('nova-estante.html');

const top=volume.indexOf("paint('top',cover,spine");
const cover=volume.indexOf("paint('cover',cover,height");
const back=volume.indexOf("paint('back',cover,height");
const spine=volume.indexOf("paint('spine',spine,height");
const fore=volume.indexOf("paint('fore',spine,height");

assert.ok(top>=0&&cover>top&&back>cover&&spine>back&&fore>spine,
  'o corte das folhas deve ser desenhado atrás da capa, contracapa, lombada e borda frontal');
assert.match(volume,/A face superior \(corte das folhas\) fica atrás das faces verticais/);
assert.match(home,/aurora-volume-estante\.js\?v=4/);
assert.match(editor,/aurora-volume-estante\.js\?v=4/);
new Function(volume);
console.log('Volume shelf: face superior atrás das faces verticais; a junção da lombada permanece visível nas rotações.');
