import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const voz = read('aurora-voz-bonita.js');
const epub = read('aurora-epub-reader.js');
const pdf = read('meus-livros.html');
const sw = read('sw.js');

test('v202: sem bolinha — faixa da linha inteira + palavra sublinhada', () => {
  assert.match(voz, /libria-voz-linha/);
  assert.match(voz, /offsetTop/);
  assert.match(voz, /box-shadow:inset 0 -3px 0/);
  assert.doesNotMatch(voz, /border-radius:50%/);
  assert.match(epub, /vozLines/);
  assert.match(epub, /line\.w\*scaleX/);
  assert.match(epub, /libria-voz-palavra/);
  assert.match(pdf, /lineItems/);
  assert.match(sw, /libria-v202/);
});

test('v202: marcação é só visual, texto falado intacto', () => {
  // speak recebe o texto puro; highlightWords não altera o texto original
  assert.match(voz, /element\.textContent = original/);
  assert.doesNotMatch(voz, /speak\(.*libria-voz/);
});
