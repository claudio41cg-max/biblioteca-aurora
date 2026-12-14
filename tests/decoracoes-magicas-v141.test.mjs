import {strict as assert} from 'node:assert';
import {readFileSync,statSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const studio=readFileSync(new URL('../aurora-nova-estante.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../nova-estante.html',import.meta.url),'utf8');
const worker=readFileSync(new URL('../sw.js',import.meta.url),'utf8');

const assets=[
  ['Coruja mensageira','coruja-mensageira.png',328,720],
  ['Chapéu de bruxo','chapeu-bruxo.png',719,720],
  ['Poções mágicas','pocoes-magicas.png',720,600],
  ['Caldeirão mágico','caldeirao-magico.png',720,566],
  ['Ampulheta celestial','ampulheta-celestial.png',409,720]
];

for(const [name,file,width,height] of assets){
  const path='assets/customizador/'+file;
  const data=read(path);
  assert.equal(data.toString('hex',0,8),'89504e470d0a1a0a',path+' deve ser PNG');
  assert.equal(data.readUInt32BE(16),width,path+' largura original preservada');
  assert.equal(data.readUInt32BE(20),height,path+' altura original preservada');
  assert.equal(data[25],6,path+' deve preservar canal alfa RGBA');
  assert(statSync(new URL('../'+path,import.meta.url)).size<650000,path+' deve manter tamanho adequado para celular');
  assert(studio.includes("{name:'"+name+"',src:'./"+path+"'}"),name+' deve aparecer na bandeja de decoração');
  assert(worker.includes('async function asset(request)')&&worker.includes('await cache.put(request, response.clone())'),name+' deve ser armazenada sob demanda');
}

assert.match(html,/aurora-nova-estante\.js\?v=33/);
assert.match(worker,/libria-v179/);
new Function(studio);
console.log('LIBRIA v143: cinco decorações mágicas, transparência, dimensões e cache offline validados.');
