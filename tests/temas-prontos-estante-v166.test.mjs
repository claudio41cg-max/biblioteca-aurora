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
assert.match(editor,/else if\(activeTool==='temas'\)renderThemeTray\(\)/);

const presets=editor.match(/const decorThemes=\[([\s\S]*?)\n  \];/)?.[1]||'';
for(const id of ['natalino','romantico','classico','moderno'])assert.ok(presets.includes("id:'"+id+"'"),'Tema ausente: '+id);
assert.match(editor,/function applyDecorTheme\(preset\)/);
assert.match(editor,/state\.objects=state\.objects\.filter\(item=>!item\.themePresetId\)/);
assert.match(editor,/themePresetId:preset\.id/);
assert.match(editor,/state\.objects\.push\(/);
assert.match(editor,/function renderThemeTray\(\)/);
assert.match(editor,/button\.addEventListener\('click',\(\)=>applyDecorTheme\(preset\)\)/);
assert.match(editor,/state\.wallTones=\{\.\.\.\(state\.wallTones\|\|\{\}\),\[preset\.wall\]:preset\.wallTone\}/);
assert.match(editor,/state\.shelfModel='classic'/);
assert.match(css,/\.theme-preset-card/);
assert.match(css,/\.theme-preset-preview/);

assert.match(html,/aurora-nova-estante\.js\?v=29/);
assert.match(html,/aurora-nova-estante\.css\?v=17/);
assert.match(worker,/const CACHE = 'libria-v166'/);
assert.match(worker,/const EDITOR = '\.\/nova-estante\.html\?v=166'/);
assert.match(worker,/arvore-natalina\.svg/);
assert.match(worker,/presentes-natalinos\.svg/);
assert.equal(manifest.start_url,'./index.html?v=166');
assert.ok(pkg.scripts['test:catalogo'].includes('tests/temas-prontos-estante-v166.test.mjs'));
assert.match(read('assets/customizador/arvore-natalina.svg'),/<svg/);
assert.match(read('assets/customizador/presentes-natalinos.svg'),/<svg/);
new Function(editor);
console.log('LIBRIA v166: botão Temas, quatro composições, aplicação e cache offline verificados.');
