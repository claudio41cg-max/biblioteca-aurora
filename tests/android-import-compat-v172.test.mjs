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
const pdfWorker=read('vendor/pdf.worker.min.js');
const sw=read('sw.js');
const manifest=JSON.parse(read('manifest.webmanifest'));

assert.match(index,/libria-id\.js\?v=1/);
assert.ok(index.indexOf('libria-id.js')<index.indexOf('aurora-novos-formatos.js'));
assert.ok(index.indexOf('vendor/pdf.min.js')<index.indexOf('libria-pdf-worker.js'));
assert.ok(index.indexOf('libria-pdf-worker.js')<index.indexOf('aurora-pdf-import.js'));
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

assert.match(pdfHelper,/new Function\('exports','module','define', source\)/);
assert.match(pdfHelper,/executeWorker\(undefined, undefined, undefined\)/);
assert.match(pdfHelper,/globalThis\.pdfjsWorker/);
const workerContext={};
runInNewContext("new Function('exports','module','define', source)(undefined,undefined,undefined);",{source:pdfWorker,...workerContext});
const actualWorkerContext={};
runInNewContext("new Function('exports','module','define', source)(undefined,undefined,undefined);",Object.assign(actualWorkerContext,{source:pdfWorker}));
assert.ok(actualWorkerContext.pdfjsWorker?.WorkerMessageHandler,'PDF.js UMD must publish WorkerMessageHandler to the global object');
assert.ok(actualWorkerContext['pdfjs-dist/build/pdf.worker']?.WorkerMessageHandler);

// Executa o helper real com uma resposta HTTP simulada no contexto Android.
// Isso verifica a sequência completa: fetch do worker, execução UMD e exportação.
const browserContext = {
  document: {baseURI:'https://example.test/biblioteca/'},
  pdfjsLib: {GlobalWorkerOptions:{}},
  fetch: async url => ({
    ok:true,
    status:200,
    headers:{get:()=> 'application/javascript; charset=utf-8'},
    text:async()=>pdfWorker
  }),
  URL,
  console
};
browserContext.window=browserContext;
runInNewContext(pdfHelper,browserContext);
await browserContext.LibriaPDFWorkerReady;
assert.ok(browserContext.pdfjsWorker?.WorkerMessageHandler);
assert.equal(browserContext.pdfjsLib.GlobalWorkerOptions.workerSrc,
  'https://example.test/biblioteca/vendor/pdf.worker.min.js?v=3.11.174&fallback=4');

assert.match(index,/libria-pdf-worker\.js\?v=6/);
assert.match(index,/aurora-novos-formatos\.js\?v=18/);
assert.match(index,/aurora-pdf-import\.js\?v=17/);
assert.match(pdfReader,/libria-pdf-worker\.js\?v=6/);
assert.match(sw,/const CACHE = 'libria-v171'/);
assert.match(sw,/pdf\.worker\.min\.js\?v=3\.11\.174&fallback=4/);
assert.equal(manifest.start_url,'./index.html?v=171');
console.log('LIBRIA: importação PDF/EPUB compatível com Android sem crypto.randomUUID e com PDF.js UMD verificado.');
