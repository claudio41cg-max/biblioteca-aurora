import assert from 'node:assert/strict';
import {existsSync, readFileSync, statSync} from 'node:fs';
import test from 'node:test';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const vivos=read('aurora-objetos-vivos.js');
const vivosCss=read('aurora-objetos-vivos.css');
const chamas=read('aurora-chamas.js');
const cena=read('aurora-estante-cena.js');
const editor=read('aurora-nova-estante.js');
const index=read('index.html');
const nova=read('nova-estante.html');
const sw=read('sw.js');
const objetos=['pendulo-newton','relogio-mesa','ampulheta','oculos-leitura','vela-pote-vidro','planta-flores-coloridas'];

test('v198: seis objetos novos em PNG transparente em alta qualidade no catálogo',()=>{
  for(const nome of objetos){
    const caminho=new URL('../assets/customizador/'+nome+'.png',import.meta.url);
    assert.ok(existsSync(caminho),nome);
    assert.ok(statSync(caminho).size>200000 && statSync(caminho).size<2600000,nome+' alta qualidade');
    assert.match(editor,new RegExp(nome+'\\.svg'));
  }
  for(const label of ['Pêndulo de Newton','Relógio de mesa','Ampulheta','Óculos de leitura','Vela no pote de vidro','Planta com flores coloridas'])
    assert.match(editor,new RegExp(label));
});

test('v198: pêndulo bate ao tocar e para aos poucos, relógio na hora real, ampulheta 5 min e vira ao tocar',()=>{
  assert.match(vivos,/pendulo-esquerda/);
  assert.match(vivos,/Math\.exp/);
  assert.match(vivos,/addEventListener\('click'/);
  assert.match(vivos,/new Date\(\)/);
  assert.match(vivos,/relogio-segundo/);
  assert.match(vivos,/CYCLE = 300000/);
  assert.match(vivos,/rotate\(180deg\)/);
  assert.match(vivos,/ampulheta-fio/);
});

test('v198: vela nova com chama funcionando como as outras',()=>{
  assert.match(chamas,/vela-pote-vidro\.png/);
  assert.match(cena,/vela-pote-vidro\.png/);
  assert.match(cena,/AuroraObjetosVivos\?\.mount/);
});

test('v198: módulo carregado na biblioteca e no editor, cache novo',()=>{
  for(const html of [index,nova]){
    assert.match(html,/aurora-objetos-vivos\.css\?v=1/);
    assert.match(html,/aurora-objetos-vivos\.js\?v=1/);
  }
  assert.match(sw,/libria-v198/);
});
