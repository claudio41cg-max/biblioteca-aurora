import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const source=read('libria-book-geometry.js');
const context={window:{},Math};
runInNewContext(source,context);
const geometry=context.window.AuroraBookGeometry;
assert.ok(geometry,'shared physical book geometry API must load');
const shortPdf={format:'pdf',total:100};
const longPdf={format:'pdf',total:1000};
assert.ok(geometry.webglThickness(longPdf)>geometry.webglThickness(shortPdf));
assert.ok(geometry.cssHalfDepth(longPdf)>geometry.cssHalfDepth(shortPdf));
assert.ok(geometry.shelfWidth(longPdf)>geometry.shelfWidth(shortPdf));
assert.ok(geometry.webglThickness(shortPdf)>=.40&&geometry.webglThickness(longPdf)<=.76);
assert.ok(geometry.cssHalfDepth(shortPdf)>=27&&geometry.cssHalfDepth(longPdf)<=44);

const shortAudio={format:'audio',total:12000,audioPartsCount:20};
const longAudio={format:'audio',total:12000,audioPartsCount:265};
assert.ok(geometry.webglThickness(longAudio)>geometry.webglThickness(shortAudio));
assert.ok(geometry.cssHalfDepth(longAudio)>geometry.cssHalfDepth(shortAudio));
assert.ok(geometry.shelfWidth(longAudio)>geometry.shelfWidth(shortAudio));
// O tamanho do arquivo não é interpretado como número de páginas do audiolivro.
assert.ok(geometry.webglThickness(longAudio)<.60);
assert.ok(geometry.cssHalfDepth(longAudio)<39);
assert.ok(geometry.shelfWidth(longAudio)<=40);
assert.ok(geometry.coverScale(shortPdf)<geometry.coverScale(longPdf));
assert.ok(geometry.catalogDepth(58)<=29);
console.log('LIBRIA v177: volumes variam por páginas/partes, com espessura moderada e sem usar bytes como páginas.');
