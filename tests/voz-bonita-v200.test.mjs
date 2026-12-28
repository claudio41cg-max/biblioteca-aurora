import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const voz = read('aurora-voz-bonita.js');
const epub = read('aurora-epub-reader.js');
const estante = read('aurora-estante.js');
const pdf = read('meus-livros.html');
const index = read('index.html');
const lerEpub = read('ler-epub.html');
const sw = read('sw.js');

function loadVoz(extra = {}) {
  const sandbox = {
    window: {},
    navigator: {onLine: true},
    console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, Math, JSON, Error, Date,
    localStorage: {getItem: () => null, setItem() {}},
    document: {createElement: () => ({style: {}, classList: {toggle() {}}, appendChild() {}}),
      createTextNode: t => ({text: t}), head: {appendChild() {}}, documentElement: {appendChild() {}}},
    fetch: extra.fetch || (() => Promise.reject(new Error('sem rede no teste'))),
    Audio: extra.Audio || class { play() { return Promise.resolve(); } pause() {} },
    SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
  };
  sandbox.window = sandbox;
  sandbox.speechSynthesis = extra.speechSynthesis || {speak() {}, cancel() {}};
  vm.createContext(sandbox);
  vm.runInContext(voz, sandbox);
  return sandbox.window.LibriaVoz;
}

test('v200: detecta português e inglês', () => {
  const v = loadVoz();
  assert.equal(v._detectLang('Ele estava em casa quando ela chegou e não viu o que tinha sobre a mesa.'), 'pt-BR');
  assert.equal(v._detectLang('He was at home when she arrived and did not see what was on the table.'), 'en-US');
  assert.equal(v._detectLang('Capítulo um'), 'pt-BR');
});

test('v200: quebra texto longo em trechos curtos por frases', () => {
  const v = loadVoz();
  const text = Array.from({length: 40}, (_, i) => `Esta é a frase número ${i} do livro que ele está lendo agora.`).join(' ');
  const chunks = v._chunkText(text);
  assert.ok(chunks.length > 2);
  assert.ok(chunks.every(c => c.length <= 560));
  assert.equal(chunks.join(' '), text);
  assert.equal(v._chunkText('   ').length, 0);
});

test('v200: com internet busca só o trecho, toca voz bonita e guarda cache', async () => {
  const calls = [];
  let played = 0;
  class FakeAudio {
    constructor(src) { this.src = src; }
    play() { played++; setTimeout(() => this.onended && this.onended(), 0); return Promise.resolve(); }
    pause() {}
  }
  const v = loadVoz({
    Audio: FakeAudio,
    fetch: (url, opts) => {
      calls.push(JSON.parse(opts.body));
      return Promise.resolve({ok: true, json: () => Promise.resolve({audio: 'QUJD', format: 'mp3'})});
    },
    speechSynthesis: {speak() { throw new Error('Android não devia falar'); }, cancel() {}},
  });
  await new Promise(resolve => v.speak('Ele estava em casa. Ela chegou depois.', {onend: resolve}));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].lang, 'pt-BR');
  assert.ok(calls[0].text.length <= 1200);
  assert.equal(played, 1);
  assert.match(voz, /indexedDB\.open/);
  assert.match(voz, /MAX_BYTES/);
});

test('v200: sem voz bonita cai para o Android só como reserva', async () => {
  const spoken = [];
  const v = loadVoz({
    fetch: () => Promise.reject(new Error('offline')),
    speechSynthesis: {
      speak(u) { spoken.push(u.text); setTimeout(() => u.onend && u.onend(), 0); },
      cancel() {},
    },
  });
  await new Promise(resolve => v.speak('Ele estava em casa quando ela chegou.', {onend: resolve}));
  assert.equal(spoken.length, 1);
});

test('v200: leitores usam a voz bonita e mantêm os mesmos botões', () => {
  for (const src of [epub, estante, pdf]) assert.match(src, /LibriaVoz\.speak/);
  for (const src of [epub, estante, pdf]) assert.match(src, /LibriaVoz\?\.stop/);
  assert.match(epub, /♫ Ouvir o texto/);
  assert.match(pdf, /♫ Ouvir o texto/);
  assert.match(index, /aurora-voz-bonita\.js\?v=2/);
  assert.match(lerEpub, /aurora-voz-bonita\.js\?v=2/);
  assert.match(pdf, /aurora-voz-bonita\.js\?v=2/);
  assert.match(sw, /libria-v201/);
  // botões removidos na v195 não voltam
  assert.doesNotMatch(index, /Clássicos gratuitos e legais/);
});
