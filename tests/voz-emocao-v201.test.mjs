import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const voz = read('aurora-voz-bonita.js');
const epub = read('aurora-epub-reader.js');
const estante = read('aurora-estante.js');
const pdf = read('meus-livros.html');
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
      createElement: () => ({style: {}, classList: {toggle() {}}, appendChild() {}}),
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

test('v201: emoção conforme o trecho (pt e en)', () => {
  const v = loadVoz();
  assert.equal(v.analyzeEmotion('Ele abriu a porta e entrou na sala.').name, 'neutro');
  assert.equal(v.analyzeEmotion('— Você vem comigo?').name, 'pergunta');
  assert.equal(v.analyzeEmotion('Corre, corre!').name, 'exclamacao');
  assert.equal(v.analyzeEmotion('Ela chorou a noite inteira, com saudade dele.').name, 'triste');
  assert.equal(v.analyzeEmotion('Ele sorriu, feliz da vida, e riu alto.').name, 'alegria');
  assert.equal(v.analyzeEmotion('— Cala a boca! — ele gritou, furioso.').name, 'raiva');
  assert.equal(v.analyzeEmotion('Ela estava tremendo de medo na escuridão.').name, 'medo');
  assert.equal(v.analyzeEmotion('— Meu amor, vem cá — ela disse e o abraçou.').name, 'ternura');
  assert.equal(v.analyzeEmotion('De repente, um silêncio...').name, 'suspense');
  assert.equal(v.analyzeEmotion('She cried all night, alone and sad.').name, 'triste');
  assert.equal(v.analyzeEmotion('Suddenly, silence...').name, 'suspense');
  const triste = v.analyzeEmotion('Ela chorou de saudade.');
  const alegria = v.analyzeEmotion('Ele sorriu feliz!');
  assert.ok(triste.rate < 0 && triste.pitch < 0, 'tristeza desacelera e abaixa o tom');
  assert.ok(alegria.rate > 0 && alegria.pitch > 0, 'alegria acelera e sobe o tom');
});

test('v201: prosody da emoção vai no pedido e entra na chave do cache', async () => {
  const calls = [];
  class FakeAudio {
    play() { setTimeout(() => this.onended && this.onended(), 0); return Promise.resolve(); }
    pause() {}
  }
  const v = loadVoz({
    Audio: FakeAudio,
    fetch: (url, opts) => {
      calls.push(JSON.parse(opts.body));
      return Promise.resolve({ok: true, json: () => Promise.resolve({audio: 'QUJD'})});
    },
  });
  await new Promise(resolve => v.speak('Ela chorou de saudade. Ele sorriu feliz!', {onend: resolve}));
  assert.equal(calls.length, 2, 'um trecho por frase, emoção muda no meio');
  assert.equal(calls[0].emotion, 'triste');
  assert.ok(calls[0].prosody.rate < 0 && calls[0].prosody.pitch < 0);
  assert.equal(calls[1].emotion, 'alegria');
  assert.ok(calls[1].prosody.rate > calls[0].prosody.rate, 'alegria mais rápida que tristeza (v203: padrão 0,9x)');
  assert.match(voz, /'v204\|' \+ \(extra\.voiceStyle/);
});

test('v201: onword acompanha as palavras durante a narração', async () => {
  class FakeAudio {
    constructor() { this.duration = 1; this.currentTime = 0; }
    play() {
      const step = () => {
        this.currentTime += 0.1;
        if (this.currentTime >= 1) { this.onended && this.onended(); return; }
        setTimeout(step, 30);
      };
      setTimeout(step, 30);
      return Promise.resolve();
    }
    pause() {}
  }
  const v = loadVoz({
    Audio: FakeAudio,
    fetch: () => Promise.resolve({ok: true, json: () => Promise.resolve({audio: 'QUJD'})}),
  });
  const seen = [];
  const text = 'Um dois três quatro cinco seis sete oito nove dez.';
  await new Promise(resolve => v.speak(text, {onend: resolve, onword: i => seen.push(i)}));
  assert.ok(seen.length >= 3, 'destaque anda: ' + seen.join(','));
  assert.equal(seen[seen.length - 1], 9, 'termina na última palavra');
  assert.ok(seen.every((n, i) => i === 0 || n > seen[i - 1]), 'só avança');
});

test('v201: modo automático guardado no aparelho', () => {
  const v = loadVoz();
  assert.equal(v.getAuto(), false);
  v.setAuto(true);
  assert.equal(v.getAuto(), true);
  v.setAuto(false);
  assert.equal(v.getAuto(), false);
});

test('v201: leitores têm automático, destaque e virar folha sem parar', () => {
  for (const src of [epub, estante, pdf]) {
    assert.match(src, /Automático: ligado/);
    assert.match(src, /getAuto\(\)/);
    assert.match(src, /prefetch/);
  }
  assert.match(epub, /computeWordBoxes/);
  assert.match(epub, /onword:showWord/);
  assert.match(epub, /if\(speech\)startNarration\(\)/);
  assert.doesNotMatch(epub, /remember\(\);stopSpeech\(\);\n        \}\);/);
  assert.match(estante, /highlightWords/);
  assert.match(estante, /wasSpeaking/);
  assert.match(pdf, /highlightWords/);
  assert.match(pdf, /pdfWordOverlay/);
  assert.match(pdf, /if\(pdfSpeech&&session\.page!==before\)void startPdfNarration\(\)/);
  assert.match(sw, /libria-v204/);
});
