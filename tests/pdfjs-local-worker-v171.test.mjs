import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const index=read('index.html');
const importer=read('aurora-pdf-import.js');
const imported=read('aurora-importados.js');
const reader=read('meus-livros.html');
const helper=read('libria-pdf-worker.js');
const loader=read('libria-pdf-loader.js');
const worker=read('sw.js');
const manifest=JSON.parse(read('manifest.webmanifest'));
const license=read('vendor/PDFJS-LICENSE.md');
const pdfjs=read('vendor/pdf.min.js');
const pdfWorker=read('vendor/pdf.worker.min.js');

assert.doesNotMatch(index,/vendor\\/pdf\\.min\\.js/);
assert.match(index,/libria-pdf-loader\\.js\\?v=1/);
assert.match(loader,/vendor\\/pdf\\.min\\.js\\?v=3\\.11\\.174/);
assert.match(loader,/libria-pdf-worker\\.js\\?v=7/);
assert.doesNotMatch(index,/cdnjs\.cloudflare\.com\/ajax\/libs\/pdf\.js/);
assert.match(index,/libria-id\.js\?v=1/);
assert.doesNotMatch(index,/libria-pdf-worker\\.js/);
assert.match(index,/aurora-novos-formatos\.js\?v=21/);
assert.match(index,/aurora-pdf-import\.js\?v=21/);
assert.match(index,/aurora-importados\.js\?v=44/);
assert.ok(index.indexOf('libria-pdf-loader.js')<index.indexOf('aurora-pdf-import.js'));
assert.match(importer,/await window\\.LibriaLoadPdf\\(\\)/);
assert.match(imported,/window\\.LibriaLoadPdf/);
assert.match(importer,/await window\.LibriaPDFWorkerReady/);
assert.match(importer,/vendor\/pdf\.worker\.min\.js\?v=3\.11\.174/);
assert.match(imported,/await window\.LibriaPDFWorkerReady/);
assert.match(imported,/vendor\/pdf\.worker\.min\.js\?v=3\.11\.174/);
assert.match(reader,/\.\/vendor\/pdf\.min\.js\?v=3\.11\.174/);
assert.match(reader,/libria-id\.js\?v=1/);
assert.match(reader,/libria-pdf-worker\.js\?v=7/);
assert.match(reader,/await window\.LibriaPDFWorkerReady/);
assert.match(reader,/vendor\/pdf\.worker\.min\.js\?v=3\.11\.174/);
assert.doesNotMatch(helper,/new Function|eval\(/);
assert.match(helper,/document\.createElement\('script'\)/);
assert.match(helper,/globalThis\.pdfjsWorker/);
assert.match(worker,/const CACHE = 'libria-v179'/);
assert.doesNotMatch(worker,/fallback=3|fallback=4/);
assert.equal(manifest.start_url,'./index.html?v=179');
assert.match(license,/PDF\.js 3\.11\.174/);
assert.match(license,/Apache License 2\.0/);
assert.ok(pdfjs.length>250000,'PDF.js local distribution must be complete');
assert.ok(pdfWorker.length>900000,'matching PDF worker local distribution must be complete');
assert.match(pdfjs,/pdfjsLib/);
assert.match(pdfWorker,/WorkerMessageHandler/);

// O bundle UMD deve publicar o manipulador global sem eval ou new Function.
const workerContext={};
runInNewContext(pdfWorker,workerContext);
assert.ok(workerContext.pdfjsWorker?.WorkerMessageHandler,'PDF.js must publish WorkerMessageHandler globally');
assert.ok(workerContext['pdfjs-dist/build/pdf.worker']?.WorkerMessageHandler);

// Simula o carregamento real do script local no WebView Android.
const browserContext={
  document:{
    baseURI:'https://example.test/biblioteca/',
    querySelector:()=>null,
    createElement:()=>({dataset:{},async:false,src:'',onload:null,onerror:null})
  },
  pdfjsLib:{GlobalWorkerOptions:{}},
  URL,console
};
browserContext.window=browserContext;
browserContext.document.head={append(script){
  runInNewContext(pdfWorker,browserContext);
  script.onload?.();
}};
runInNewContext(helper,browserContext);
await browserContext.LibriaPDFWorkerReady;
assert.ok(browserContext.pdfjsWorker?.WorkerMessageHandler);
assert.equal(browserContext.pdfjsLib.GlobalWorkerOptions.workerSrc,
  'https://example.test/biblioteca/vendor/pdf.worker.min.js?v=3.11.174');
new Function(helper);
new Function(loader);
new Function(loader);
new Function(importer);
new Function(imported);
console.log('LIBRIA: PDF.js UMD worker, script clássico Android, importação e cache PWA verificados.');
