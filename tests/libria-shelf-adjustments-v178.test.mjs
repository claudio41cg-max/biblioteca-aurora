import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const core=read('aurora-estante-exemplares.js');
const editor=read('aurora-medidas-livro.js');
const shelfCss=read('aurora-estante-exemplares.css');
const volume=read('aurora-volume-estante.js');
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
  assert.match(shelfCss,/flex-basis:18px/);
  assert.match(shelfCss,/flex-basis:28px/);
  assert.match(shelfCss,/flex-basis:40px/);
  assert.match(shelfCss,/width:18px/);
  assert.match(shelfCss,/width:28px/);
  assert.match(shelfCss,/width:40px/);
  assert.match(core,/const widths = \{fino:18,medio:28,grande:40\}/);
  assert.match(volume,/const viewAngle = yaw => yaw\*radians/);
  assert.match(editor,/Lombada: imagem original encontrada no arquivo/);
  assert.match(editor,/Lombada: reconstruída a partir da capa; não é foto original/);
  assert.match(editorCss,/\.medidas-origem-arte/);
  assert.match(editorCss,/white-space:pre-line/);
  assert.match(editorCss,/\.medidas-mover-prateleira/);
  assert.match(editorCss,/\.medidas-rotacao/);

  assert.match(html,/aurora-estante-exemplares\.css\?v=11/);
  assert.match(html,/aurora-volume-estante\.js\?v=4/);
  assert.match(html,/aurora-estante-exemplares\.js\?v=22/);
  assert.match(html,/aurora-medidas-livro\.css\?v=9/);
  assert.match(html,/aurora-medidas-livro\.js\?v=9/);
});
