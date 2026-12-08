import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const editor=read('aurora-nova-estante.js');
const html=read('nova-estante.html');
const worker=read('sw.js');
const manifest=JSON.parse(read('manifest.webmanifest'));
const pkg=JSON.parse(read('package.json'));

const toolsBlock=editor.match(/const tools=\[([\s\S]*?)\n  \];/)?.[1]||'';
assert.ok(toolsBlock,'a barra inferior de ferramentas deve continuar configurada');
const order=[...toolsBlock.matchAll(/\{id:'([^']+)',label:'([^']+)'/g)].map(match=>match[1]);
assert.deepEqual(order.slice(0,5),['tema','fundo','madeira','secao','temas'],
  'Adicionar prateleiras deve vir imediatamente depois de Estantes, Fundo e Madeira');
assert.match(toolsBlock,/id:'foto',label:'Foto'/);
assert.match(toolsBlock,/id:'secao',label:'Adicionar prateleiras'/);
assert.match(toolsBlock,/id:'temas',label:'Temas'/);
assert.match(toolsBlock,/id:'camadas',label:'Camadas'/);
assert.doesNotMatch(toolsBlock,/id:'luz'|label:'Iluminação'/,'Iluminação não deve aparecer como ferramenta inferior duplicada');
assert.doesNotMatch(toolsBlock,/id:'livro'|label:'Livro'/,'Livro não deve aparecer como ferramenta inferior duplicada');
assert.doesNotMatch(toolsBlock,/Adicionar seção/,'o rótulo antigo não deve aparecer na barra');

assert.match(editor,/else if\(activeTool==='secao'\)[\s\S]*?Adicionar prateleira/);
assert.match(editor,/Remover última/);
assert.match(editor,/Crie uma prateleira primeiro na ferramenta “Adicionar prateleiras”/);

// Os comandos superiores permanecem funcionais: + abre a escolha de livros,
// enquanto a engrenagem abre o diálogo de ajustes com os controles de luz.
assert.match(html,/id="importTrigger"/);
assert.match(html,/id="editorSettingsButton"/);
assert.match(editor,/\$\('importTrigger'\)\.addEventListener\('click',\(\)=>window\.AuroraEditorImport\?\.open\(\)\)/);
assert.match(editor,/\$\('editorSettingsButton'\)\.addEventListener\('click',[\s\S]*?\$\('settingsDialog'\)\.showModal\(\)/);
assert.match(html,/id="lightRange"/);
assert.match(html,/id="ledLightRange"/);
assert.match(html,/id="finishButton"/);

assert.match(html,/aurora-nova-estante\.js\?v=33/);
assert.match(worker,/const CACHE = 'libria-v171'/);
assert.match(worker,/const EDITOR = '\.\/nova-estante\.html\?v=171'/);
assert.equal(manifest.start_url,'./index.html?v=171');
assert.ok(pkg.scripts['test:catalogo'].includes('tests/barra-estante-sem-duplicados-v164.test.mjs'));
new Function(editor);
console.log('LIBRIA v165: ferramentas inferiores sem duplicação, atalhos superiores preservados e cache atualizado.');
