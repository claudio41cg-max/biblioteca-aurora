import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const simples=read('aurora-editar-simples.js');
const objetos=read('aurora-ajustar-objetos.js');
const livro=read('aurora-medidas-livro.js');
const editor=read('aurora-nova-estante.js');
const cena=read('aurora-estante-cena.js');
const html=read('nova-estante.html');
const sw=read('sw.js');

test('v197: uma tela só, sem travar o resto nem concluir tarefa no meio',()=>{
  assert.doesNotMatch(objetos,/inert/);
  assert.doesNotMatch(livro,/inert|medidas-sessao|medidas-estante-aberta/);
  assert.doesNotMatch(objetos,/Pronto/);
  assert.match(livro,/scheduleSave/);
  assert.match(livro,/keepSession:true/);
  assert.match(objetos,/api\(\)\.commit/);
});

test('v197: tocar/arrastar nunca abre painel; só o botão Ajustar abre',()=>{
  assert.match(simples,/editarSimplesAjustar/);
  assert.match(simples,/textContent = 'Ajustar'/);
  assert.match(objetos,/selectOnly/);
  assert.doesNotMatch(objetos,/if\(tapped\)open/);
  assert.match(livro,/painel = false/);
  assert.match(livro,/mostrarAjustar\('livro'/);
  assert.match(objetos,/mostrarAjustar\('objeto'/);
});

test('v197: arrastar livre para cima, baixo, lados e outra prateleira',()=>{
  assert.match(editor,/Livre: cima, baixo, lados e outra prateleira/);
  assert.doesNotMatch(editor,/onBoard\(item\)\?0:/);
  assert.match(cena,/Altura livre/);
});

test('v197: sem botões redondos colados no objeto e barra mínima',()=>{
  assert.doesNotMatch(editor,/object-size-controls/);
  for(const label of ['Frente','Trás','Excluir','Mais'])assert.match(objetos,new RegExp(label));
});

test('v197: tocar de novo no mesmo lugar pega o que está atrás',()=>{
  assert.match(simples,/elementsFromPoint/);
  assert.match(simples,/AuroraEditarSimples/);
  assert.match(html,/aurora-editar-simples\.js\?v=2/);
  assert.match(sw,/libria-v197/);
});
