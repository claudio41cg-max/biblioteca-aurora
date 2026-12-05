import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const formatsSource=read('aurora-formatos.js');
const importer=read('aurora-novos-formatos.js');
const index=read('index.html');
const css=read('aurora-estante.css');
const packageJson=JSON.parse(read('package.json'));

class FakeTransaction {
  constructor(records){this.records=records;this.pending=0;this.aborted=false;this.completed=false;}
  objectStore(){
    return {
      get:id=>{
        const request={result:undefined,onsuccess:null,onerror:null};
        this.pending++;
        queueMicrotask(()=>{
          if(this.aborted)return;
          request.result=this.records.get(id);
          request.onsuccess?.();
          this.pending--;
          this.completeIfReady();
        });
        return request;
      },
      put:item=>{if(!this.aborted)this.records.set(item.id,item);},
      delete:id=>{if(!this.aborted)this.records.delete(id);}
    };
  }
  completeIfReady(){
    if(this.pending||this.aborted||this.completed)return;
    this.completed=true;
    queueMicrotask(()=>this.oncomplete?.());
  }
  abort(){
    if(this.aborted||this.completed)return;
    this.aborted=true;
    queueMicrotask(()=>this.onabort?.());
  }
}
class FakeDatabase {
  constructor(records){this.records=records;}
  transaction(){return new FakeTransaction(this.records);}
  close(){}
}
const bytes=value=>new TextEncoder().encode(value).buffer;
const part=(name,value)=>({name,mime:'audio/mpeg',size:value.length,data:bytes(value)});
const records=new Map();
records.set('main',{
  id:'main',name:'A Bíblia — Novo Testamento',format:'audio',mime:'audio/mpeg',
  data:bytes('um'),audioParts:[part('chapter 001.mp3','um')],
  audioPartsCount:1,total:130,created:1,cover:'capa-principal'
});
records.set('other',{
  id:'other',name:'Bíblia — lote 2',format:'audio',mime:'audio/mpeg',
  data:bytes('tres'),audioParts:[part('chapter 003.mp3','tres')],
  audioPartsCount:1,total:130,created:2
});
const database=new FakeDatabase(records);
const indexedDB={open:()=>{const request={result:database};queueMicrotask(()=>request.onsuccess?.());return request;}};
const window={};
const document={body:null,getElementById:()=>null,head:{append(){}}};
vm.runInNewContext(formatsSource,{
  window,document,indexedDB,console,TextDecoder,TextEncoder,Uint8Array,ArrayBuffer,Blob,
  setTimeout,clearTimeout
});
const api=window.AuroraFormats;

const appended=await api.appendAudioParts('main',[part('chapter 002.mp3','dois')]);
assert.equal(appended.audioPartsCount,2);
assert.deepEqual(Array.from(appended.audioParts,p=>p.name),['chapter 001.mp3','chapter 002.mp3']);
assert.equal(appended.data.byteLength,2);
assert.equal(appended.cover,'capa-principal');

await assert.rejects(
  api.appendAudioParts('main',[part('chapter 002.mp3','duplicado')]),
  /já existe/
);
assert.equal(records.get('main').audioPartsCount,2,'uma duplicata não altera o cadastro');

const merged=await api.mergeAudioBooks('main','other');
assert.equal(merged.audioPartsCount,3);
assert.deepEqual(Array.from(merged.audioParts,p=>p.name),[
  'chapter 001.mp3','chapter 002.mp3','chapter 003.mp3'
]);
assert.equal(records.has('other'),false,'o cadastro de origem é removido após a união');
assert.equal(merged.cover,'capa-principal','a capa do cadastro mantido é preservada');

assert.match(importer,/audioAppendFile/);
assert.match(importer,/formats\.appendAudioParts\(targetId,parts\)/);
assert.match(importer,/formats\.mergeAudioBooks\(targetId,sourceId\)/);
assert.match(importer,/Selecione até 100 arquivos por lote/);
assert.match(index,/id="audioAppendFile"/);
assert.match(index,/id="audioMergeDialog"/);
assert.match(index,/id="audioPartsTarget"/);
assert.match(index,/aurora-formatos\.js\?v=17/);
assert.match(index,/aurora-novos-formatos\.js\?v=13/);
assert.match(index,/aurora-estante\.css\?v=26/);
assert.match(css,/\.audio-parts-review>select/);
assert.ok(packageJson.scripts['test:catalogo'].includes(path));

new Function(formatsSource);
new Function(importer);
console.log('LIBRIA: acrescentar lotes, unir cadastros, ordenar faixas e bloquear duplicatas verificados.');
