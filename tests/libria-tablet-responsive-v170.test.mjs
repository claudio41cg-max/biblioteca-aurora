import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const css=read('libria-tablet.css');
const index=read('index.html');
const editor=read('nova-estante.html');
const pdf=read('meus-livros.html');
const epub=read('ler-epub.html');
const epubReader=read('aurora-epub-reader.js');
const audio=read('ouvir-livro.html');
const online=read('ler-online.html');
const worker=read('sw.js');
const manifest=JSON.parse(read('manifest.webmanifest'));

assert.match(css,/@media \(min-width: 600px\)/);
assert.match(css,/orientation: portrait/);
assert.match(css,/orientation: landscape/);
assert.match(css,/repeat\(5, minmax\(0, 1fr\)\)/);
assert.match(css,/\.libria-home-book-grid/);
assert.match(css,/\.shelf-canvas/);
assert.match(css,/\.audio-book-stage/);
assert.match(css,/\.epub-reader \.reader-stage/);
assert.match(css,/\.reader \.viewport/);

for(const [name,html] of [['catálogo',index],['editor de estantes',editor],['PDF',pdf],['EPUB',epub],['audiolivro',audio],['leitor online',online]]){
  assert.ok(html.includes('libria-tablet.css?v=1'),'CSS tablet ausente em '+name);
}
assert.match(epubReader,/usePortrait:innerWidth<700\|\|window\.matchMedia\?\.\('\(orientation: portrait\)'\)\.matches===true/);
assert.match(epubReader,/const widthLimit=document\.body\.classList\.contains\('reader-fullscreen'\)\?availableWidth:Math\.min\(availableWidth,520\)/);
assert.match(epubReader,/Math\.min\(widthLimit,availableHeight\*ratio\)/);
assert.match(pdf,/const portraitLayout = mobile \|\| window\.matchMedia\?\.\('\(orientation: portrait\)'\)\.matches === true/);
assert.match(pdf,/usePortrait:portraitLayout/);
assert.match(pdf,/Math\.min\(540,innerWidth-36\)/);
assert.match(worker,/const CACHE = 'libria-v171'/);
assert.match(worker,/index\.html\?v=171/);
assert.match(worker,/nova-estante\.html\?v=171/);
assert.equal(manifest.start_url,'./index.html?v=171');
console.log('LIBRIA: breakpoints tablet, catálogo, estantes, PDF/EPUB, audiolivro, orientação vertical/horizontal e cache PWA verificados.');
