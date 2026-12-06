import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const core=read('aurora-estante-exemplares.js');
const editor=read('aurora-medidas-livro.js');
const shelfCss=read('aurora-estante-exemplares.css');
const editorCss=read('aurora-medidas-livro.css');
const html=read('nova-estante.html');

test('ajustes da estante reduzem os livros, permitem trocar de prateleira e girar nos dois sentidos',()=>{
  assert.doesNotThrow(()=>new Function(core),'o motor de exemplares mantém sintaxe válida');
  assert.doesNotThrow(()=>new Function(editor),'o painel de ajustes mantém sintaxe válida');

  assert.match(core,/section:new Map\(\)/);
  assert.match(core,/function previewSection\(/);
  assert.match(core,/draft\.section\.size/);
  assert.match(core,/getSection,previewSection/);

  assert.match(editor,/id="medidas-prateleira"/);
  assert.match(editor,/Number\(event\.target\.value\)/);
  assert.match(editor,/data-action="rotate-left"/);
  assert.match(editor,/data-action="rotate-right"/);

  assert.match(shelfCss,/calc\(var\(--book-width,42px\) \* \.9\)/);
  assert.match(shelfCss,/height:min\(70\.2%,140px\)/);
  assert.match(shelfCss,/flex-basis:24px/);
  assert.match(shelfCss,/width:53px/);
  assert.match(editorCss,/\.medidas-mover-prateleira/);
  assert.match(editorCss,/\.medidas-rotacao/);

  assert.match(html,/aurora-estante-exemplares\.css\?v=10/);
  assert.match(html,/aurora-medidas-livro\.css\?v=8/);
  assert.match(html,/aurora-medidas-livro\.js\?v=7/);
});
