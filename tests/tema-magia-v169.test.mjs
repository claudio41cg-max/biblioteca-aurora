import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const editor=read('aurora-nova-estante.js');
const html=read('nova-estante.html');
const worker=read('sw.js');

const decoracao=editor.match(/    decoracao:\[([\s\S]*?)\n    \],/)?.[1]||'';
const magia=editor.match(/    magia:\[([\s\S]*?)\n    \],/)?.[1]||'';
const categories=editor.match(/const themeCategories=\[([\s\S]*?)\n  \];/)?.[1]||'';

for(const asset of ['coruja-mensageira.png','chapeu-bruxo.png','pocoes-magicas.png','caldeirao-magico.png','ampulheta-celestial.png']){
  assert.ok(magia.includes(asset),'O tema Magia precisa conter '+asset);
  assert.ok(!decoracao.includes(asset),'O item mágico não deve continuar em Decoração: '+asset);
  assert.ok(worker.includes('async function asset(request)')&&worker.includes('await cache.put(request, response.clone())'),'o recurso deve ser armazenado sob demanda: '+asset);
}
assert.ok(decoracao.includes('coracoes-dourados.webp'),'Corações dourados continuam em Decoração');
assert.match(categories,/id:'magia',label:'Magia',[^\n]*available:true/);
assert.match(editor,/renderDecorTray\(activeThemeCategory\)/);
assert.match(html,/aurora-nova-estante\.js\?v=33/);
new Function(editor);
console.log('LIBRIA: os cinco itens mágicos aparecem somente no tema Magia; Decoração e cache offline preservados.');
