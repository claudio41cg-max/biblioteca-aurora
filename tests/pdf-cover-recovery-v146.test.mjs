import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const importer=read('aurora-importados.js');
const index=read('index.html');
const worker=read('sw.js');
const manifest=JSON.parse(read('manifest.webmanifest'));
const source=importer.slice(importer.indexOf('  function needsEdition(book){'),importer.indexOf('  async function recoverEdition(button,book){'));
assert.ok(source.includes('function needsEdition(book){'));
const needsEdition=new Function(source+'; return needsEdition;')();

testMissingCoverAlwaysRetriesEvenIfOldVersionMarkedItChecked();
function testMissingCoverAlwaysRetriesEvenIfOldVersionMarkedItChecked(){
  assert.equal(needsEdition({format:'pdf',cover:'',coverSource:'unknown',coverCheckedVersion:53,editionArtVersion:1}),true);
  assert.equal(needsEdition({format:'pdf',cover:'',coverSource:'original',coverCheckedVersion:54,editionArtVersion:1}),true);
  assert.equal(needsEdition({format:'epub',cover:'',coverSource:'unknown',coverCheckedVersion:53,editionArtVersion:1}),true);
  assert.equal(needsEdition({format:'audio',cover:'',coverSource:'original',coverCheckedVersion:52,editionArtVersion:1}),true);
  assert.equal(needsEdition({format:'pdf',cover:'data:image/jpeg;base64,real',coverSource:'generated',coverCheckedVersion:53,editionArtVersion:1}),true);
  assert.equal(needsEdition({format:'pdf',cover:'data:image/jpeg;base64,real',coverSource:'original',coverCheckedVersion:54,editionArtVersion:1}),true);
  assert.equal(needsEdition({format:'pdf',cover:'data:image/jpeg;base64,real',coverSource:'original',coverCheckedVersion:55,editionArtVersion:1,spineCheckedVersion:1}),false);
  assert.equal(needsEdition({format:'pdf',cover:'data:image/jpeg;base64,real',coverSource:'generated',coverCheckedVersion:55,editionArtVersion:1,spineCheckedVersion:1}),false);
  assert.equal(needsEdition({format:'pdf',cover:'data:image/jpeg;base64,custom',coverSource:'custom',customCover:true,coverCheckedVersion:0,spineCheckedVersion:1}),false);
  assert.equal(needsEdition({format:'pdf',cover:'data:image/jpeg;base64,custom',coverSource:'custom',customCover:true,coverCheckedVersion:55,editionArtVersion:1}),true,
    'uma capa personalizada não impede a primeira busca pela lombada original');
  assert.equal(needsEdition({format:'pdf',cover:'data:image/jpeg;base64,custom',coverSource:'custom',customCover:true,coverCheckedVersion:55,editionArtVersion:1,spineCheckedVersion:1}),false,
    'depois da auditoria, não repete a leitura do PDF sem necessidade');
}

assert.match(importer,/coverSource:book\.coverSource\|\|'unknown'/);
assert.match(importer,/if\(!art\.cover\)/);
assert.match(importer,/current\.coverCheckedVersion=current\.format==='pdf'\?55:current\.format==='epub'\?54:52/);
assert.match(importer,/await recoverEdition\(button,book\)/);
assert.ok(importer.includes('if(window.AuroraShelfViewer?.open)window.AuroraShelfViewer.open(button,book);'));
assert.match(importer,/if\(changed\)\{\s*if\(button\?\.isConnected\)showEdition\(button,book\)/);
assert.match(importer,/current\.spineCheckedVersion=1/);
assert.match(index,/aurora-importados\.js\?v=43/);
assert.match(index,/manifest\.webmanifest\?v=171/);
assert.match(worker,/const CACHE = 'libria-v171'/);
assert.match(worker,/const HOME = '\.\/index\.html\?v=171'/);
assert.equal(manifest.start_url,'./index.html?v=171');
new Function(importer);
console.log('LIBRIA v165: livros PDF sem capa persistida são reprocessados antes da abertura 3D; capas personalizadas permanecem intactas.');
