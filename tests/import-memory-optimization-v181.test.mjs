import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const importer=read('aurora-novos-formatos.js');
const pdf=read('aurora-pdf-import.js');
const backup=read('aurora-backup-acervo.js');
test('EPUB e áudio fazem pré-verificação de espaço e guardam o arquivo como Blob',()=>{
  assert.match(importer,/async function checkImportStorage\(file\)/);
  assert.match(importer,/await checkImportStorage\(file\)/);
  assert.match(importer,/const storedData=file\.slice\(0,file\.size,mime\)/);
  assert.match(importer,/const data=format==='epub'\?storedData:await file\.slice\(0,metadataWindow,mime\)\.arrayBuffer\(\)/);
  assert.match(importer,/const fingerprintInput=file\.size<=25\*1024\*1024\?data:undefined/);
  assert.match(importer,/if\(index===0\)details=await formats\.audioMetadata\(await file\.slice\(0,Math\.min\(file\.size,25\*1024\*1024\),mime\)\.arrayBuffer\(\),file\.name\)/);
});
test('PDF verifica o espaço e o limite antes de abrir o arquivo inteiro',()=>{
  assert.match(pdf,/async function checkPdfStorage\(file\)/);
  assert.match(pdf,/await checkPdfStorage\(file\)/);
  assert.match(pdf,/file\.size>600\*1024\*1024/);
  assert.ok(pdf.indexOf('await checkPdfStorage(file)')<pdf.indexOf('const data=await file.arrayBuffer()'));
});
test('backup percorre livros por cursor e entrega Blobs diretamente ao JSZip',()=>{
  assert.match(backup,/function readEach\(db,store,onValue\)/);
  assert.match(backup,/openCursor\(\)/);
  assert.match(backup,/await readEach\(db,'books'/);
  assert.match(backup,/if\(value instanceof Blob\)/);
  assert.match(backup,/zip\.file\(path,value/);
  assert.doesNotMatch(backup,/zip\.file\(path,await value\.arrayBuffer\(\)/);
  assert.match(backup,/navigator\.storage\?\.estimate/);
  assert.match(backup,/libria-backup-last-export-v1/);
});
new Function(importer);new Function(pdf);new Function(backup);
console.log('Importação e backup: limites, pré-checagem de espaço, leitura parcial de metadados e cursores verificados.');
