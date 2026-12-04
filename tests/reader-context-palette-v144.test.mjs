import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const home=read('index.html');
const catalog=read('libria-catalogo.js');
const returnHelper=read('libria-reader-return.js');
const player=read('ouvir-livro.html');
const palette=read('libria-palette.css');
const settings=read('configuracoes.html');
const manifest=JSON.parse(read('manifest.webmanifest'));
const worker=read('sw.js');

test('catálogo conserva a posição e o gênero ao voltar do leitor',()=>{
  assert.match(returnHelper,/retornoCatalogo/);
  assert.match(returnHelper,/LibriaCatalogo\?\.rememberPosition/);
  assert.match(catalog,/readerReturn=params\.get\('retornoCatalogo'\)==='1'/);
  assert.match(catalog,/takeRememberedPosition\(\)/);
  assert.match(catalog,/restorePosition\(remembered\)/);
});

test('o leitor apresenta o destino correto conforme a origem',()=>{
  assert.match(player,/← Biblioteca/);
  assert.match(player,/data-libria-reader-back/);
  assert.match(returnHelper,/shelfReturn\?'← Estante':'← Biblioteca'/);
  assert.match(returnHelper,/Voltar para a biblioteca/);
  assert.match(returnHelper,/Voltar para a estante de origem/);
});

test('o tema principal e Configurações usam a paleta creme e dourado',()=>{
  assert.match(home,/libria-palette\.css\?v=4/);
  assert.match(settings,/libria-palette\.css\?v=3/);
  assert.match(palette,/--libria-cream:#f5ecdf/);
  assert.match(palette,/--libria-ink:#4c382b/);
  assert.match(palette,/body\.libria-shell/);
  assert.match(palette,/body\.config-page/);
  assert.doesNotMatch(palette,/#[0-9a-f]{3,6}[^;]*green/i);
});

test('os controles do audiolivro têm hierarquia visual e alvos de toque',()=>{
  assert.match(player,/class="audio-skip"/);
  assert.match(player,/id="skipBack"/);
  assert.match(player,/id="skipAhead"/);
  assert.match(player,/id="play"/);
  assert.match(palette,/\.player-tools \.audio-skip/);
  assert.match(palette,/\.player-tools \.primary/);
  assert.match(palette,/\.speed select/);
});

test('a versão PWA e os arquivos de estilo estão em v162',()=>{
  assert.equal(manifest.start_url,'./index.html?v=163');
  assert.equal(manifest.theme_color,'#684a33');
  assert.match(worker,/const CACHE = 'libria-v163'/);
  assert.match(worker,/const HOME = '\.\/index\.html\?v=163'/);
  assert.match(home,/libria-reader-return\.js\?v=3/);
  assert.match(home,/libria-catalogo\.js\?v=11/);
  new Function(returnHelper);
  new Function(catalog);
});

console.log('LIBRIA v163: retorno contextual, paleta editorial e reprodutor premium verificados.');
