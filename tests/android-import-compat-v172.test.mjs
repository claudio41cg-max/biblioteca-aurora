import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const index=read('index.html');
const reader=read('meus-livros.html');
const idHelper=read('libria-id.js');
const formats=read('aurora-novos-formatos.js');
const pdfImport=read('aurora-pdf-import.js');
const pdfReader=read('meus-livros.html');
const pdfHelper=read('libria-pdf-worker.js');
const pdfLoader=read('libria-pdf-loader.js');
const pdfWorker=read('vendor/pdf.worker.min.js');
const sw=read('sw.js');
const manifest=JSON.parse(read('manifest.webmanifest'));

assert.match(index,/libria-id\.js\?v=1/);
assert.ok(index.indexOf('libria-id.js')<index.indexOf('aurora-novos-formatos.js'));
assert.match(index,/libria-pdf-loader\\.js\\?v=1/);
assert.doesNotMatch(index,/vendor\\/pdf\\.min\\.js|libria-pdf-worker\\.js/);
assert.match(pdfLoader,/vendor\\/pdf\\.min\\.js/);
assert.match(pdfLoader,/libria-pdf-worker\\.js\\?v=7/);
assert.match(pdfImport,/await window\\.LibriaLoadPdf\\(\\)/);
assert.match(reader,/libria-id\.js\?v=1/);
assert.doesNotMatch(formats,/crypto\.randomUUID\(\)/);
assert.doesNotMatch(pdfImport,/crypto\.randomUUID\(\)/);
assert.doesNotMatch(pdfReader,/crypto\.randomUUID\(\)/);
assert.match(formats,/window\.LibriaId\.create\(\)/);
assert.match(pdfImport,/window\.LibriaId\.create\(\)/);
assert.match(pdfReader,/window\.LibriaId\.create\(\)/);

const idContext={window:{},crypto:{getRandomValues(bytes){for(let i=0;i<bytes.length;i++)bytes[i]=i+1;return bytes;}}};
runInNewContext(idHelper,idContext);
const generatedId=idContext.window.LibriaId.create();
assert.match(generatedId,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);

assert.doesNotMatch(pdfHelper,/new Function|eval\(/);
assert.match(pdfHelper,/document\.createElement\('script'\)/);
assert.match(pdfHelper,/globalThis\.pdfjsWorker/);
const actualWorkerContext={};
runInNewContext(pdfWorker,actualWorkerContext);
assert.ok(actualWorkerContext.pdfjsWorker?.WorkerMessageHandler,'PDF.js UMD must publish WorkerMessageHandler globally');
assert.ok(actualWorkerContext['pdfjs-dist/build/pdf.worker']?.WorkerMessageHandler);

// Simula o carregamento real do worker local no WebView.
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
runInNewContext(pdfHelper,browserContext);
await browserContext.LibriaPDFWorkerReady;
assert.ok(browserContext.pdfjsWorker?.WorkerMessageHandler);
assert.equal(browserContext.pdfjsLib.GlobalWorkerOptions.workerSrc,
  'https://example.test/biblioteca/vendor/pdf.worker.min.js?v=3.11.174');

assert.match(index,/libria-pdf-worker\.js\?v=7/);
assert.match(index,/aurora-novos-formatos\.js\?v=21/);
assert.match(index,/aurora-pdf-import\.js\?v=20/);
assert.match(pdfReader,/libria-pdf-worker\.js\?v=7/);
assert.match(sw,/const CACHE = 'libria-v179'/);
assert.match(sw,/pdf\.worker\.min\.js\?v=3\.11\.174&fallback=4/);
assert.equal(manifest.start_url,'./index.html?v=179');
new Function(pdfLoader);
console.log('LIBRIA: importação PDF/EPUB compatível com Android sem execução dinâmica de código.');
