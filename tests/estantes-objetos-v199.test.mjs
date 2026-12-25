import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const cena = read('aurora-estante-cena.js');
const chamas = read('aurora-chamas.js');
const minhas = read('aurora-minhas-estantes.js');
const editor = read('aurora-nova-estante.js');
const index = read('index.html');
const nova = read('nova-estante.html');
const sw = read('sw.js');

test('v199: objeto na estante não derruba as prateleiras (sem reatribuir const)', () => {
  // O laço guardava o item em const e depois fazia item = {...}:
  // TypeError em qualquer estante com objeto, sobrando só a parede.
  assert.doesNotMatch(cena, /for \(const item of/);
  assert.match(cena, /for \(const savedItem of/);
  assert.match(cena, /const item = \{\.\.\.savedItem/);
  // Um objeto com problema continua como imagem simples.
  assert.match(cena, /Objeto da estante sem animação/);
});

test('v199: chama da vela nova funciona com .svg e sem receita não quebra', () => {
  assert.match(chamas, /replace\(\/\\\.svg\$\/, '\.png'\)/);
  assert.match(chamas, /if \(!recipe\) return;/);
});

test('v199: exibição e editor nunca ficam só com a parede', () => {
  assert.match(minhas, /shelf-board/);
  assert.match(minhas, /objects\.length/);
  assert.match(editor, /Livros do editor indisponíveis/);
  assert.match(editor, /try\{paint\(\);\}/);
});

test('v199: cache e scripts novos na biblioteca e no editor', () => {
  assert.match(sw, /libria-v199/);
  assert.match(index, /aurora-estante-cena\.js\?v=14/);
  assert.match(index, /aurora-minhas-estantes\.js\?v=12/);
  assert.match(nova, /aurora-estante-cena\.js\?v=14/);
  assert.match(nova, /aurora-nova-estante\.js\?v=36/);
});
