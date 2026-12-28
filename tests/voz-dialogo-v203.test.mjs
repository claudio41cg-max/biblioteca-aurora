import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const voz = read('aurora-voz-bonita.js');
const sw = read('sw.js');

function loadVoz(extra = {}) {
  const store = {};
  const sandbox = {
    navigator: {onLine: true},
    console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, Math, JSON, Error, Date,
    localStorage: {
      getItem: k => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
    },
    document: {
      createElement: () => ({style: {}, dataset: {}, classList: {toggle() {}}, appendChild() {}, addEventListener() {}}),
      createTextNode: t => ({text: t}),
      head: {appendChild() {}},
      documentElement: {appendChild() {}},
    },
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

test('v203: velocidade padrão mais calma, ajustável e guardada', () => {
  const v = loadVoz();
  assert.equal(v.getSpeed(), 0.9);
  assert.equal(v.setSpeed(0.7), 0.7);
  assert.equal(v.getSpeed(), 0.7);
  assert.equal(v.setSpeed(2), 1.3);
  const lenta = v._finalProsody(v.analyzeEmotion('Ele entrou.'), 'normal', 0.7, 'narrador');
  const rapida = v._finalProsody(v.analyzeEmotion('Ele entrou.'), 'normal', 1.3, 'narrador');
  assert.ok(lenta.rate < rapida.rate);
});

test('v203: estilo do livro muda a entonação', () => {
  const v = loadVoz();
  assert.equal(v.detectStyle('Meu amor, meu coração bateu forte com aquele beijo.'), 'romance');
  assert.equal(v.detectStyle('O fantasma apareceu no pesadelo, sangue na parede.'), 'terror');
  assert.equal(v.detectStyle('Ele correu, ouviu tiros e a explosão da batalha.'), 'acao');
  const e = v.analyzeEmotion('Ela abriu a porta devagar.');
  const romance = v._finalProsody(e, 'romance', 0.9, 'narrador');
  const terror = v._finalProsody(e, 'terror', 0.9, 'narrador');
  const acao = v._finalProsody(e, 'acao', 0.9, 'narrador');
  assert.ok(terror.rate < romance.rate && terror.pitch < romance.pitch && terror.pause > romance.pause);
  assert.ok(acao.rate > romance.rate && acao.volume > romance.volume);
  assert.equal(v.setStyleChoice('terror'), 'terror');
  assert.equal(v.getStyleChoice(), 'terror');
});

test('v203: diálogo homem/mulher com vozes diferentes', () => {
  const v = loadVoz();
  const text = 'Auburn olhou para ele. — Você vai ficar? — ela perguntou. — Vou ficar, meu amor — respondeu Owen. Ele sorriu.';
  const segs = v._segmentText(text, 'romance');
  const falas = segs.filter(s => s.speaker !== 'narrador');
  assert.ok(falas.length >= 2, JSON.stringify(segs));
  assert.equal(falas[0].speaker, 'mulher');
  assert.equal(falas[1].speaker, 'homem');
  assert.equal(v._voiceFor('pt-BR', 'mulher'), 'pt-BR-FranciscaNeural');
  assert.equal(v._voiceFor('pt-BR', 'homem'), 'pt-BR-AntonioNeural');
  assert.ok(v._finalProsody(v.analyzeEmotion('Vou ficar.'), 'romance', 0.9, 'homem').pitch < v._finalProsody(v.analyzeEmotion('Vou ficar.'), 'romance', 0.9, 'narrador').pitch - 8);
  assert.equal(v._voiceFor('pt-BR', 'narrador'), 'pt-BR-AntonioNeural');
  assert.equal(v._voiceFor('en-US', 'homem'), 'en-US-ChristopherNeural');
  assert.equal(segs.map(s => s.text).join(' ').replace(/\s+/g, ' '), text);
});

test('v203: speak pede voz/estilo/velocidade certos e destaca', async () => {
  const calls = [];
  class FakeAudio {
    constructor(src) { this.src = src; this.duration = 1; this.currentTime = 0; }
    play() { this.currentTime = 1; setTimeout(() => this.onended && this.onended(), 1); return Promise.resolve(); }
    pause() {}
    load() {}
    removeAttribute() {}
  }
  const v = loadVoz({
    Audio: FakeAudio,
    fetch: (url, opts) => {
      calls.push(JSON.parse(opts.body));
      return Promise.resolve({ok: true, json: () => Promise.resolve({audio: 'AAAA'})});
    },
  });
  v.setSpeed(0.8);
  v.setStyleChoice('romance');
  const words = [];
  await new Promise(resolve => {
    v.speak('— Você vai ficar? — ela perguntou. — Vou ficar — respondeu Owen.', {
      onword: i => words.push(i),
      onend: resolve,
    });
  });
  const voices = calls.map(c => c.voice);
  assert.ok(voices.includes('pt-BR-FranciscaNeural'), voices.join(','));
  assert.ok(calls.some(c => c.voice === 'pt-BR-AntonioNeural' && c.prosody.pitch < 0), JSON.stringify(calls));
  assert.ok(calls.every(c => c.prosody && typeof c.prosody.rate === 'number'));
  assert.ok(words.length > 0);
});

test('v203: versão publicada e painel nos leitores', () => {
  assert.match(sw, /libria-v203/);
  for (const f of ['aurora-epub-reader.js', 'aurora-estante.js', 'meus-livros.html']) {
    assert.match(read(f), /mountControls/, f);
  }
  assert.match(read('index.html'), /aurora-voz-bonita\.js\?v=4/);
});
