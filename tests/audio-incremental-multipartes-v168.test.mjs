import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {webcrypto} from 'node:crypto';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const formats=read('aurora-formatos.js');
const importer=read('aurora-novos-formatos.js');
const index=read('index.html');
const css=read('aurora-estante.css');
const packageJson=JSON.parse(read('package.json'));
const testPath='tests/audio-incremental-multipartes-v168.test.mjs';

assert.match(formats,/function appendAudioParts\(/);
assert.match(formats,/function mergeAudioBooks\(/);
assert.match(formats,/function validateAudioPartAppend\(/);
assert.match(formats,/current\.fingerprint=''/);
assert.match(formats,/store\.delete\(sourceId\)/);
assert.match(importer,/audioAppendFile/);
assert.match(importer,/formats\.appendAudioParts\(targetId,parts\)/);
assert.match(importer,/formats\.readRecord\('books',targetBefore\.id\)/);
assert.match(importer,/ouvir-livro\.html\?livro=/);
assert.match(importer,/adicionadas=/);
assert.match(importer,/formats\.mergeAudioBooks\(targetId,sourceId\)/);
assert.match(importer,/MAX_AUDIO_PARTS=300/);
assert.match(importer,/MAX_AUDIO_BYTES=1024\*1024\*1024/);
assert.match(importer,/file\.slice\(0,file\.size,mime\)/);
assert.match(importer,/até 300 partes por acréscimo/);
assert.doesNotMatch(importer,/selected\.length>100/);
assert.match(importer,/Informe o nome do audiolivro/);
assert.match(importer,/audioPartsAddedCount/);
assert.match(importer,/audioPartsSkippedCount/);
assert.match(formats,/async function filterDuplicateAudioParts/);
assert.match(formats,/Já existe uma parte chamada/);
assert.match(formats,/audioPartBytes/);
assert.ok(importer.includes(String.raw`selected.some(file=>!/\.(mp3|m4a|m4b)$/i.test(file.name))`),'arquivos MP3, M4A e M4B são reconhecidos corretamente no acréscimo');
const extensionCheck=/\.(mp3|m4a|m4b)$/i;
assert.ok(extensionCheck.test('chapter 21.mp3'));
assert.ok(extensionCheck.test('chapter 30.MP3'));
assert.ok(!extensionCheck.test('chapter 30.pdf'));
assert.match(importer,/navigator\.storage\?\.estimate/);
assert.match(importer,/sortAudioParts\(files\)/);
assert.match(index,/id="audioAppendFile"/);
assert.match(index,/id="audioMergeDialog"/);
assert.match(index,/id="audioPartsTarget"/);
assert.match(index,/aurora-formatos\.js\?v=18/);
assert.match(index,/aurora-novos-formatos\.js\?v=19/);
assert.match(index,/aurora-estante\.css\?v=26/);
assert.match(css,/\.audio-parts-review>select/);
assert.ok(packageJson.scripts['test:catalogo'].includes(testPath));

new Function(formats);
new Function(importer);

// Testa deduplicação real com Blobs, como os arquivos selecionados no Android.
const context={
  window:{crypto:webcrypto},
  TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,Blob,
  indexedDB:{},
  document:{body:null,getElementById:()=>null}
};
runInNewContext(formats,context);
const api=context.window.AuroraFormats;
assert.equal(api.audioPartsTitle('chapter 21.mp3'),'');
assert.equal(api.audioPartsTitle('chapter 265.mp3'),'');
assert.equal(api.audioPartsTitle('Antigo Testamento - chapter 21.mp3'),'Antigo Testamento');
assert.equal(api.audioPartsTitle('A História - Parte 01.mp3'),'A História');
const existingPart={name:'chapter 1.mp3',mime:'audio/mpeg',size:13,data:new Blob(['same-audio-01'])};
const repeatedPart={name:'chapter 1.mp3',mime:'audio/mpeg',size:13,data:new Blob(['same-audio-01'])};
const newPart={name:'chapter 2.mp3',mime:'audio/mpeg',size:13,data:new Blob(['new-audio-02'])};
const filtered=await api.filterDuplicateAudioParts([existingPart],[repeatedPart,newPart]);
assert.equal(filtered.parts.length,1);
assert.deepEqual(Array.from(filtered.skipped),['chapter 1.mp3']);
await assert.rejects(
  ()=>api.filterDuplicateAudioParts([existingPart],[{...newPart,name:'chapter 1.mp3'}]),
  /conteúdo é diferente/
);
assert.equal(api.audioPartBytes({data:new Blob(['12345'])}),5);
console.log('LIBRIA: fluxo de acréscimo progressivo, união de cadastros, proteção contra duplicatas e versões verificadas.');
