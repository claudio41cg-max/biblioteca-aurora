import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const index=read('index.html');
const importer=read('aurora-novos-formatos.js');
const imported=read('aurora-importados.js');
const formats=read('aurora-formatos.js');
const worker=read('sw.js');
const css=read('aurora-estante.css');

assert.match(index,/id="audioCoverLinkDialog"/);
assert.match(index,/id="audioCoverTarget"/);
assert.match(index,/id="audioCoverPreview"/);
assert.match(index,/id="audioCoverApplyButton"/);
assert.match(index,/aurora-novos-formatos\.js\?v=12/);
assert.match(index,/aurora-importados\.js\?v=33/);
assert.match(importer,/formats\.readAllRecords\('books'\)/);
assert.match(importer,/book\?\.format==='audio'/);
assert.match(importer,/formats\.updateBookArt\(id,current=>/);
assert.match(importer,/current\.cover=selectedAudioCoverData/);
assert.match(importer,/current\.coverSource='custom'/);
assert.match(importer,/current\.customCover=true/);
assert.match(importer,/current\.coverCheckedVersion=52/);
assert.match(importer,/current\.editionArtVersion=1/);
assert.match(importer,/aurora:book-cover-changed/);
assert.match(importer,/O áudio, as partes e o progresso foram preservados/);
assert.match(importer,/Usar na próxima importação/);
assert.match(imported,/aurora:book-cover-changed/);
assert.match(imported,/Object\.assign\(book,/);
assert.match(imported,/showEdition\(button,book\)/);
assert.match(formats,/function updateBookArt\(id,update\)/);
assert.match(css,/\.audio-cover-dialog/);
assert.match(css,/\.audio-cover-preview/);
assert.match(worker,/const CACHE = 'libria-v143'/);
assert.match(worker,/const HOME = '\.\/index\.html\?v=143'/);

const block=importer.match(/const applyCoverToExisting=async\(\)=>\{([\s\S]*?)\n  \};/);
assert.ok(block,'O fluxo de vincular capa a livro existente deve estar implementado');
assert.doesNotMatch(block[1],/current\.(?:data|audioParts|mime)\s*=/,'Vincular capa não pode substituir os arquivos de áudio');
assert.doesNotMatch(block[1],/formats\.saveRecord\('progress'/,'Vincular capa não pode alterar o progresso de leitura');

new Function(importer);
new Function(imported);
console.log('LIBRIA v143: vínculo de capa existente, preservação do áudio e atualização da estante verificados.');
