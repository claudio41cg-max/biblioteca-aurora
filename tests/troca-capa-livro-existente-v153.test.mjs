import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const index=read('index.html');
const viewer=read('aurora-sala-3d.js');
const css=read('aurora-sala-3d.css');
const imported=read('aurora-importados.js');
const audioImporter=read('aurora-novos-formatos.js');
const worker=read('sw.js');
const html=read('index.html');
const manifest=JSON.parse(read('manifest.webmanifest'));

for(const id of [
  'auroraShowChangeCover','auroraShowCoverFile','auroraShowCoverDialog',
  'auroraShowCoverPreview','auroraShowCoverCancel','auroraShowCoverApply'
])assert.match(index,new RegExp('id="'+id+'"'),'controle '+id+' presente');

assert.match(viewer,/coverableFormats=new Set\(\['pdf','epub','audio'\]\)/);
assert.match(viewer,/coverFileInput\?\.addEventListener\('change'/);
assert.match(viewer,/AuroraFormats\.blobToData\(file\)/);
assert.match(viewer,/AuroraEditionArt\.splitWrap\(data,0,false\)/);
assert.match(viewer,/formats\.readRecord\('books',id\)/);
assert.match(viewer,/formats\.updateBookArt\(id,current=>/);
assert.match(viewer,/current\.cover=frontCover/);
assert.match(viewer,/current\.coverSource='custom'/);
assert.match(viewer,/current\.originalEditionArt=\{/,'a arte original precisa ser guardada antes da personalização');
assert.match(viewer,/auroraShowRestoreOriginalArt/,'o usuário pode restaurar a edição original');
assert.match(viewer,/original\.cover/,'a restauração usa a cópia original salva');
assert.match(viewer,/current\.customCover=true/);
assert.match(viewer,/current\.ratio=ratio/);
assert.match(viewer,/current\.back=faces\.back/);
assert.match(viewer,/current\.spine=faces\.spine/);
assert.match(viewer,/current\.spineAspect=faces\.spineAspect/);
assert.match(viewer,/current\.artLayout=layout/);
assert.match(viewer,/aurora:book-cover-changed/);
assert.match(viewer,/aurora:book-selected/);
assert.doesNotMatch(viewer,/current\.data\s*=/,'o arquivo original não pode ser substituído');
assert.doesNotMatch(viewer,/current\.audioParts\s*=/,'as partes de áudio não podem ser substituídas');
assert.doesNotMatch(viewer,/saveRecord\(['"]progress/,'o progresso não pode ser gravado nem alterado');
assert.doesNotMatch(viewer,/localStorage\.setItem/,'a troca não deve modificar preferências ou livros TXT');
assert.match(imported,/aurora:book-cover-changed/);
assert.match(imported,/current\.originalEditionArt=\{\.\.\.saved/,'a recuperação automática preserva faces originais mesmo após capa personalizada');
assert.match(imported,/originalArtCheckedVersion/,'livros já personalizados também verificam a arte original uma vez');
assert.match(imported,/detail\.customCover/,'a estante sincroniza o estado ao restaurar a arte original');
assert.match(html,/id="auroraShowRestoreOriginalArt"/);
assert.match(imported,/showEdition\(button,book\)/,'a lombada da estante deve receber a atualização');
assert.match(css,/\.aurora-change-cover/);
assert.match(css,/min-height:46px/);
assert.match(audioImporter,/book\?\.format==='audio'/,'o fluxo próprio de audiolivros continua separado');
assert.match(index,/id="audioCoverLinkDialog"/,'o diálogo de audiolivros existente permanece');
assert.match(index,/aurora-sala-3d\.css\?v=12/);
assert.match(index,/aurora-sala-3d\.js\?v=46/);
assert.match(worker,/const CACHE = 'libria-v180'/);
assert.match(worker,/const HOME = '\.\/index\.html\?v=180'/);
assert.equal(manifest.start_url,'./index.html?v=179');

new Function(viewer);
console.log('LIBRIA v154: troca direta de capa PDF/EPUB/audiolivro, prévia, sincronização da estante e preservação do arquivo/progresso verificadas.');
