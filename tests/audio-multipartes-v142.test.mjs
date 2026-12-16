import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const index=read('index.html');
const importer=read('aurora-novos-formatos.js');
const formatsSource=read('aurora-formatos.js');
const player=read('aurora-audiobook.js');
const reader=read('ouvir-livro.html');
const worker=read('sw.js');
const shelf=read('aurora-sala-3d.js');
const css=read('aurora-estante.css');

assert.match(index,/<input id="audioFile"[^>]*multiple/);
assert.match(index,/id="audioPartsDialog"/);
assert.match(index,/id="audioPartsTitle"/);
assert.match(index,/id="audioPartsList"/);
assert.match(importer,/formats\.sortAudioParts\(files\)/);
assert.match(importer,/audioParts:parts/);
assert.match(importer,/audioPartsFingerprint\(parts\)/);
assert.ok(importer.includes('partes como 1 audiolivro'));
assert.match(importer,/data-audio-move/);
assert.match(player,/Array\.isArray\(book\.audioParts\)/);
assert.match(player,/audio\.addEventListener\('ended'/);
assert.match(player,/partIndex/);
assert.ok(player.includes("window.addEventListener('pageshow'"));
assert.ok(player.includes('event.persisted'));
assert.match(player,/Audiolivro atualizado/);
assert.match(player,/partsCount:parts\.length/);
assert.match(player,/formats\.saveRecord\('progress'/);
assert.match(reader,/id="audioPart"/);
assert.match(reader,/aurora-audiobook\.js\?v=7/);
assert.ok(shelf.includes('ouvir-livro.html?livro=')&&shelf.includes('&v=2'));
assert.match(worker,/const CACHE = 'libria-v192'/);
assert.match(worker,/async function asset\(request\)/);
assert.match(worker,/await cache\.put\(request, response\.clone\(\)\)/);
assert.match(worker,/somente quando a pessoa abre esses recursos/);
assert.match(css,/\.audio-parts-dialog/);
new Function(importer);
new Function(player);

const context={
  window:{},
  TextDecoder,TextEncoder,Blob,Uint8Array,ArrayBuffer,
  indexedDB:{},
  document:{body:null,getElementById:()=>null}
};
vm.runInNewContext(formatsSource,context);
const api=context.window.AuroraFormats;
const sorted=api.sortAudioParts([
  {name:'Livro - Parte 10.mp3'},
  {name:'Livro - Parte 2.mp3'},
  {name:'Livro - Parte 1.mp3'}
]);
assert.deepEqual(Array.from(sorted,item=>item.name),[
  'Livro - Parte 1.mp3','Livro - Parte 2.mp3','Livro - Parte 10.mp3'
]);
assert.equal(api.audioPartsTitle('A História - Parte 01.mp3'),'A História');
assert.equal(api.audioPartsTitle('A_Historia_02.mp3'),'A Historia');
console.log('LIBRIA v143: seleção múltipla, ordem natural, agrupamento e reprodução contínua verificados.');
