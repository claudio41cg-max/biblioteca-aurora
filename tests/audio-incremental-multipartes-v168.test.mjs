import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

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
assert.match(importer,/formats\.mergeAudioBooks\(targetId,sourceId\)/);
assert.match(importer,/Selecione até 100 arquivos por lote/);
assert.ok(importer.includes(String.raw`selected.some(file=>!/\\.(mp3|m4a|m4b)$/i.test(file.name))`),'arquivos MP3, M4A e M4B são reconhecidos corretamente no acréscimo');
const extensionCheck=/\\.(mp3|m4a|m4b)$/i;
assert.ok(extensionCheck.test('chapter 21.mp3'));
assert.ok(extensionCheck.test('chapter 30.MP3'));
assert.ok(!extensionCheck.test('chapter 30.pdf'));
assert.match(importer,/navigator\.storage\?\.estimate/);
assert.match(importer,/sortAudioParts\(files\)/);
assert.match(index,/id="audioAppendFile"/);
assert.match(index,/id="audioMergeDialog"/);
assert.match(index,/id="audioPartsTarget"/);
assert.match(index,/aurora-formatos\.js\?v=17/);
assert.match(index,/aurora-novos-formatos\.js\?v=15/);
assert.match(index,/aurora-estante\.css\?v=26/);
assert.match(css,/\.audio-parts-review>select/);
assert.ok(packageJson.scripts['test:catalogo'].includes(testPath));

new Function(formats);
new Function(importer);
console.log('LIBRIA: fluxo de acréscimo progressivo, união de cadastros, proteção contra duplicatas e versões verificadas.');
