import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const editor=read('aurora-nova-estante.js');
const css=read('aurora-nova-estante.css');
const html=read('nova-estante.html');
const worker=read('sw.js');
const manifest=JSON.parse(read('manifest.webmanifest'));
const pkg=JSON.parse(read('package.json'));

const toolsBlock=editor.match(/const tools=\[([\s\S]*?)\n  \];/)?.[1]||'';
const order=[...toolsBlock.matchAll(/\{id:'([^']+)',label:'([^']+)'/g)].map(match=>match[1]);
assert.deepEqual(order.slice(0,5),['tema','fundo','madeira','secao','temas']);
assert.match(toolsBlock,/id:'temas',label:'Temas'/);
assert.doesNotMatch(toolsBlock,/id:'natal'/);

const categories=editor.match(/const themeCategories=\[([\s\S]*?)\n  \];/)?.[1]||'';
for(const id of ['natal','professor','medico','advocacia'])assert.ok(categories.includes("id:'"+id+"'"),'Categoria ausente: '+id);
assert.match(categories,/id:'natal',[\s\S]*?available:true/);
const professorCategory=categories.split('\n').find(line=>line.includes("id:'professor'"));assert.ok(professorCategory?.includes('available:true'),'Professor deve estar disponível');
for(const id of ['medico','advocacia']){const categoryLine=categories.split('\n').find(line=>line.includes("id:'"+id+"'"));assert.ok(categoryLine?.includes('available:false'),'Categoria futura deve ficar marcada como em breve: '+id);}

const natalItems=editor.match(/    natal:\[([\s\S]*?)\n    \]/)?.[1]||'';
for(const asset of ['natal-arvore.png','natal-papai-noel.png','natal-rena.png','natal-boneco-de-neve.png','natal-presentes.png','natal-lanterna.png'])assert.ok(natalItems.includes(asset),'Enfeite ausente: '+asset);

assert.match(editor,/function renderThemeTray\(\)/);
assert.match(editor,/if\(!activeThemeCategory\)/);
assert.match(editor,/activeThemeCategory=category\.id/);
assert.match(editor,/renderDecorTray\(activeThemeCategory\)/);
assert.match(editor,/function renderDecorTray\(category=activeTool\)/);
assert.match(editor,/const items=decorItems\[category\]\|\|\[\]/);
assert.match(editor,/else if\(activeTool==='temas'\)renderThemeTray\(\)/);
assert.match(editor,/activeThemeCategory=null;activeTool=id/);
assert.doesNotMatch(editor,/function applyDecorTheme\(/);
assert.doesNotMatch(editor,/const decorThemes=/);

assert.match(css,/\.theme-category-card/);
assert.match(css,/\.theme-back-button/);
assert.match(css,/\.theme-category-preview/);
assert.match(editor,/className='tool-button theme-category-card'/);
assert.match(editor,/className='theme-category-preview'/);
assert.match(editor,/\(decorItems\[category\.id\]\|\|\[\]\)\.slice\(0,6\)/);
const themeTray=editor.match(/  function renderThemeTray\(\)\{([\s\S]*?)\n  \}\n  function renderTray/ )?.[1]||'';
assert.ok(themeTray,'renderização interna de Temas deve existir');
assert.doesNotMatch(themeTray,/Escolha uma categoria|Escolha os enfeites|Todos os temas/);
assert.match(themeTray,/className='tool-button theme-back-button'/);
assert.match(themeTray,/aria-label','Voltar aos temas'/);
assert.ok(!editor.includes("picker.innerHTML='<span>Colocar na prateleira</span>'"));
assert.match(html,/aurora-nova-estante\.js\?v=33/);
assert.match(html,/aurora-nova-estante\.css\?v=20/);
assert.match(worker,/const CACHE = 'libria-v189'/);
assert.match(worker,/const EDITOR = '\.\/nova-estante\.html\?v=189'/);
for(const asset of ['natal-arvore.png','natal-papai-noel.png','natal-rena.png','natal-boneco-de-neve.png','natal-presentes.png','natal-lanterna.png'])assert.ok(worker.includes('async function asset(request)')&&worker.includes('await cache.put(request, response.clone())'),'enfeite armazenado sob demanda: '+asset);
assert.equal(manifest.start_url,'./index.html?v=189');
assert.ok(pkg.scripts['test:catalogo'].includes('tests/temas-prontos-estante-v166.test.mjs'));
new Function(editor);
console.log('LIBRIA: categorias de temas, navegação Natal e seleção individual verificados.');
