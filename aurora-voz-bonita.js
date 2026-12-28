/* LIBRIA v202 — voz bonita gratuita (Antonio pt-BR / Aria en-US) com emoção.
   v200: voz bonita como padrão.
   Com internet: busca só o trecho tocado, toca e guarda no aparelho (IndexedDB).
   Sem internet: toca o que já está guardado. Voz do Android só de reserva,
   quando o trecho não está guardado e não dá para buscar. Livro nunca sai
   inteiro: só frases do trecho que a pessoa apertou para ouvir. */
(function () {
  'use strict';
  var ENDPOINT = 'https://meu-ingles-livid.vercel.app/api/edge-tts';
  var DB = 'libria-voz-cache-v1';
  var STORE = 'trechos';
  var MAX_BYTES = 40 * 1024 * 1024;
  var MAX_ENTRIES = 400;
  var CHUNK = 320; /* trecho curto: a emoção muda frase a frase */

  var PT = ' o a os as um uma uns umas de do da dos das em no na nos nas por pelo pela para com sem que e é foi ser são está estão não mais muito já como quando onde ele ela eles elas seu sua meu minha ao aos à às isso esse essa este esta também depois antes sobre entre até mas ou se lhe lhes me te nos vos eu você vocês nós era eram tinha têm há ';
  var EN = ' the of and a an in is it you that he was for on are as with his they i at be this have from or one had by word but not what all were we when your can said there use each which she do how their if will up other about out many then them these so some her would make like him into time has look two more write go see number no way could people my than first water been call who oil its now find long down day did get come made may part ';

  function detectLang(text) {
    var words = ' ' + String(text || '').toLowerCase().replace(/[^a-zà-ÿ']+/g, ' ') + ' ';
    var pt = 0, en = 0, list = words.split(' ');
    for (var i = 0; i < list.length; i++) {
      if (!list[i]) continue;
      if (PT.indexOf(' ' + list[i] + ' ') >= 0) pt++;
      if (EN.indexOf(' ' + list[i] + ' ') >= 0) en++;
    }
    if (/[ãõçáéíóúâêôà]/.test(words)) pt += 3;
    return en > pt + 2 ? 'en-US' : 'pt-BR';
  }

  function chunkText(text) {
    var clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    var sentences = clean.match(/[^.!?…]+[.!?…]+["'”)]*\s*|[^.!?…]+$/g) || [clean];
    var chunks = [], current = '';
    function push(s) { if (s.trim()) chunks.push(s.trim()); }
    sentences.forEach(function (sentence) {
      var s = sentence.trim();
      while (s.length > CHUNK) {
        var cut = s.lastIndexOf(' ', CHUNK);
        if (cut < 120) cut = CHUNK;
        if (current) { push(current); current = ''; }
        push(s.slice(0, cut));
        s = s.slice(cut).trim();
      }
      /* emoção diferente = trecho novo, para a voz mudar junto com o livro */
      var mudaEmocao = current && analyzeEmotion(current).name !== analyzeEmotion(s).name;
      if (current && ((current.length + 1 + s.length) > CHUNK || mudaEmocao)) { push(current); current = s; }
      else current = current ? current + ' ' + s : s;
    });
    push(current);
    return chunks;
  }


  /* Emoção por trecho, análise local (só o trecho sai do aparelho).
     rate/pitch/volume em % (pitch em Hz no SSML do Edge), pause = respiro
     depois do trecho. Diálogo, pergunta e exclamação mudam a interpretação;
     palavras do texto empurram para tristeza, alegria, raiva, medo, ternura
     ou suspense. */
  var EMOCOES = {
    neutro:   {rate:0,   pitch:0,   volume:0,   pause:120},
    dialogo:  {rate:3,   pitch:6,   volume:2,   pause:180},
    pergunta: {rate:-2,  pitch:14,  volume:2,   pause:320},
    exclamacao:{rate:8,  pitch:16,  volume:12,  pause:300},
    suspense: {rate:-14, pitch:-8,  volume:-6,  pause:650},
    triste:   {rate:-16, pitch:-14, volume:-10, pause:550},
    alegria:  {rate:10,  pitch:14,  volume:8,   pause:200},
    raiva:    {rate:12,  pitch:-6,  volume:18,  pause:220},
    medo:     {rate:6,   pitch:18,  volume:-4,  pause:420},
    ternura:  {rate:-10, pitch:4,   volume:-8,  pause:450}
  };
  var PISTAS = [
    ['triste', /(^|[^a-zà-ÿ])(triste|chorou|chorando|lágrima|lagrima|morreu|morte|luto|saudade|sozinho|sozinha|adeus|perdeu|dor no peito|sad|cry|cried|tears|died|death|alone|goodbye|grief)/],
    ['alegria', /(^|[^a-zà-ÿ])(feliz|alegria|sorriu|sorriso|riu|risada|maravilha|viva|parabéns|parabens|comemor|happy|joy|smiled|laugh|wonderful|hurray)/],
    ['raiva', /(^|[^a-zà-ÿ])(gritou|gritando|raiva|ódio|odio|furios|berrou|maldito|cala a boca|angry|shouted|screamed|furious|hate)/],
    ['medo', /(^|[^a-zà-ÿ])(medo|terror|pavor|assustad|tremendo|apavorad|afraid|fear|terror|terrified|trembling|scared)/],
    ['ternura', /(^|[^a-zà-ÿ])(meu amor|querida|querido|abraçou|abracou|beijou|carinho|suavemente|meu filho|minha filha|my love|darling|hugged|kissed|gently|sweetheart)/],
    ['suspense', /(^|[^a-zà-ÿ])(de repente|subitamente|silêncio|silencio|escuridão|escuridao|atrás dele|atras dele|não se mexeu|nao se mexeu|suddenly|silence|darkness|behind him|behind her|froze)/]
  ];
  function analyzeEmotion(text) {
    var t = String(text || '');
    var low = ' ' + t.toLowerCase() + ' ';
    var name = 'neutro';
    for (var i = 0; i < PISTAS.length; i++) {
      if (PISTAS[i][1].test(low)) { name = PISTAS[i][0]; break; }
    }
    if (/\.\.\.|…/.test(t) && name === 'neutro') name = 'suspense';
    if (/^\s*[—–-]\s|["“”«»]/.test(t) && name === 'neutro') name = 'dialogo';
    if (/\?\s*["'”)]*\s*$/.test(t.trim())) name = name === 'neutro' || name === 'dialogo' ? 'pergunta' : name;
    if (/!\s*["'”)]*\s*$/.test(t.trim())) {
      if (name === 'neutro' || name === 'dialogo') name = 'exclamacao';
      else if (name === 'alegria' || name === 'raiva' || name === 'medo') { /* mantém, só intensifica abaixo */ }
    }
    var caps = t.replace(/[^A-Za-zÀ-ÿ]/g, '');
    var shouting = caps.length > 8 && caps === caps.toUpperCase();
    if (shouting) name = 'raiva';
    var base = EMOCOES[name] || EMOCOES.neutro;
    var out = {name: name, rate: base.rate, pitch: base.pitch, volume: base.volume, pause: base.pause};
    if (/!/.test(t) && (name === 'alegria' || name === 'raiva' || name === 'medo')) {
      out.rate += 4; out.volume += 6; out.pitch += name === 'raiva' ? -2 : 4;
    }
    return out;
  }

  function hash(str) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16) + (h1 >>> 0).toString(16) + '-' + str.length;
  }

  var dbPromise = null;
  function openDb() {
    if (!('indexedDB' in window)) return Promise.resolve(null);
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve) {
      try {
        var req = indexedDB.open(DB, 1);
        req.onupgradeneeded = function () {
          if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { resolve(null); };
        req.onblocked = function () { resolve(null); };
      } catch (e) { resolve(null); }
    });
    return dbPromise;
  }

  function cacheGet(key) {
    return openDb().then(function (db) {
      if (!db) return null;
      return new Promise(function (resolve) {
        try {
          var req = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
          req.onsuccess = function () { resolve(req.result && req.result.audio ? req.result.audio : null); };
          req.onerror = function () { resolve(null); };
        } catch (e) { resolve(null); }
      });
    });
  }

  function cachePut(key, audio) {
    return openDb().then(function (db) {
      if (!db || !audio) return;
      try {
        var tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put({ audio: audio, bytes: Math.floor(audio.length * 3 / 4), saved_at: Date.now() }, key);
        tx.oncomplete = function () { prune(db); };
      } catch (e) { /* cache é bônus: nunca quebra a leitura */ }
    });
  }

  function prune(db) {
    try {
      var store = db.transaction(STORE, 'readwrite').objectStore(STORE);
      var req = store.getAll();
      var keysReq = store.getAllKeys();
      var done = 0, values = null, keys = null;
      function check() {
        if (++done < 2 || !values || !keys) return;
        var total = values.reduce(function (sum, v) { return sum + (v.bytes || 0); }, 0);
        if (total <= MAX_BYTES && values.length <= MAX_ENTRIES) return;
        var order = values.map(function (v, i) { return { key: keys[i], at: v.saved_at || 0, bytes: v.bytes || 0 }; })
          .sort(function (a, b) { return a.at - b.at; });
        var tx = db.transaction(STORE, 'readwrite');
        var s2 = tx.objectStore(STORE);
        var count = values.length;
        for (var i = 0; i < order.length && (total > MAX_BYTES || count > MAX_ENTRIES); i++) {
          s2.delete(order[i].key); total -= order[i].bytes; count--;
        }
      }
      req.onsuccess = function () { values = req.result || []; check(); };
      keysReq.onsuccess = function () { keys = keysReq.result || []; check(); };
    } catch (e) { /* idem */ }
  }

  function fetchAudio(chunk, lang, emotion) {
    emotion = emotion || analyzeEmotion(chunk);
    var key = hash('v201|' + lang + '|' + emotion.name + '|' + emotion.rate + ',' + emotion.pitch + ',' + emotion.volume + '|' + chunk);
    return cacheGet(key).then(function (cached) {
      if (cached) return cached;
      if (navigator.onLine === false) throw new Error('offline');
      var controller = ('AbortController' in window) ? new AbortController() : null;
      var timer = controller ? setTimeout(function () { controller.abort(); }, 25000) : null;
      return fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: chunk, lang: lang, emotion: emotion.name, prosody: { rate: emotion.rate, pitch: emotion.pitch, volume: emotion.volume } }),
        signal: controller ? controller.signal : undefined
      }).then(function (res) {
        if (timer) clearTimeout(timer);
        if (!res.ok) throw new Error('voz-indisponivel');
        return res.json();
      }).then(function (data) {
        if (!data || !data.audio) throw new Error('voz-indisponivel');
        cachePut(key, data.audio);
        return data.audio;
      }).catch(function (err) {
        if (timer) clearTimeout(timer);
        throw err;
      });
    });
  }

  var session = 0;
  var audioEl = null;
  var speaking = false;

  function stop() {
    session++;
    speaking = false;
    if (audioEl) { try { audioEl.pause(); audioEl.removeAttribute('src'); audioEl.load(); } catch (e) {} audioEl = null; }
    if ('speechSynthesis' in window) { try { speechSynthesis.cancel(); } catch (e) {} }
  }

  /* Palavras do texto inteiro, para o destaque acompanhar a narração. */
  function wordsOf(text) {
    var out = [], re = /\S+/g, m;
    var clean = String(text || '');
    while ((m = re.exec(clean))) out.push({word: m[0], start: m.index, end: m.index + m[0].length});
    return out;
  }
  /* Peso de cada palavra no tempo: tamanho + respiro da pontuação. */
  function wordWeight(word) {
    var w = Math.max(2, word.length);
    if (/[.!?…]["'”)]*$/.test(word)) w += 7;
    else if (/[,;:]["'”)]*$/.test(word)) w += 3;
    return w;
  }
  function wordAtProgress(words, progress) {
    if (!words.length) return -1;
    var total = 0, weights = words.map(function (w) { var x = wordWeight(w.word); total += x; return x; });
    var target = Math.max(0, Math.min(0.999, progress)) * total, acc = 0;
    for (var i = 0; i < weights.length; i++) { acc += weights[i]; if (target < acc) return i; }
    return words.length - 1;
  }

  function playB64(b64, rate, my, onProgress) {
    return new Promise(function (resolve, reject) {
      var el = new Audio('data:audio/mpeg;base64,' + b64);
      audioEl = el;
      el.playbackRate = rate || 1;
      var timer = null;
      function tick() {
        if (my !== session) return;
        if (onProgress && el.duration && isFinite(el.duration) && el.duration > 0) {
          onProgress(Math.min(1, el.currentTime / el.duration));
        }
      }
      el.onloadedmetadata = tick;
      timer = setInterval(tick, 70);
      el.onended = function () { clearInterval(timer); if (onProgress) onProgress(1); resolve(); };
      el.onerror = function () { clearInterval(timer); reject(new Error('audio')); };
      var p = el.play();
      if (p && p.catch) p.catch(function (e) { clearInterval(timer); reject(e); });
      if (my !== session) { try { el.pause(); } catch (e) {} clearInterval(timer); resolve(); }
    });
  }

  function speakAndroid(chunk, lang, rate, emotion, onProgress) {
    return new Promise(function (resolve) {
      if (!('speechSynthesis' in window)) { resolve(); return; }
      var u = new SpeechSynthesisUtterance(chunk);
      u.lang = lang;
      u.rate = Math.max(0.5, Math.min(1.8, (rate || 1) * (1 + (emotion ? emotion.rate : 0) / 100)));
      if (emotion) {
        u.pitch = Math.max(0.5, Math.min(1.8, 1 + emotion.pitch / 60));
        u.volume = Math.max(0.2, Math.min(1, 1 + emotion.volume / 100));
      }
      var words = wordsOf(chunk);
      var estMs = Math.max(600, chunk.length * 68 / u.rate);
      var started = Date.now(), timer = null;
      if (onProgress) {
        timer = setInterval(function () {
          onProgress(Math.min(0.98, (Date.now() - started) / estMs));
        }, 90);
      }
      u.onboundary = function (ev) {
        if (!onProgress || typeof ev.charIndex !== 'number') return;
        var idx = 0;
        for (var i = 0; i < words.length; i++) if (words[i].start <= ev.charIndex) idx = i;
        onProgress(words.length ? (idx + 0.5) / words.length : 0);
      };
      function done() { if (timer) clearInterval(timer); if (onProgress) onProgress(1); resolve(); }
      u.onend = done;
      u.onerror = done;
      speechSynthesis.speak(u);
    });
  }

  function sleep(ms, my) {
    return new Promise(function (resolve) {
      if (!ms) { resolve(); return; }
      setTimeout(resolve, ms);
    }).then(function () { return my === session; });
  }

  /* speak(text, {rate, lang, onend, onword(wordIndex,totalWords), onchunk}) —
     fila de trechos com emoção, um de cada vez, já buscando o próximo
     enquanto toca o atual. onword estima a palavra atual pela duração do
     áudio, para o leitor destacar nas letras. */
  function speak(text, options) {
    options = options || {};
    stop();
    var chunks = chunkText(text);
    if (!chunks.length) { if (options.onend) options.onend(); return; }
    var lang = options.lang || detectLang(text);
    var rate = options.rate || 1;
    var my = ++session;
    speaking = true;
    var allWords = wordsOf(text);
    var emotions = chunks.map(analyzeEmotion);
    /* posição (em palavras) onde cada trecho começa no texto inteiro */
    var starts = [], cursor = 0, searchFrom = 0;
    var flat = String(text || '');
    chunks.forEach(function (chunk) {
      var at = flat.indexOf(chunk.slice(0, Math.min(40, chunk.length)), searchFrom);
      if (at < 0) at = searchFrom;
      var count = 0;
      while (count < allWords.length && allWords[count].start < at) count++;
      starts.push(count);
      cursor = count + wordsOf(chunk).length;
      searchFrom = at + chunk.length;
    });
    var lastWord = -1;
    function emitWord(globalIndex) {
      if (globalIndex === lastWord || !options.onword) return;
      lastWord = globalIndex;
      try { options.onword(globalIndex, allWords.length); } catch (e) {}
    }
    var nextFetch = fetchAudio(chunks[0], lang, emotions[0]).catch(function () { return null; });
    var index = 0;
    function step() {
      if (my !== session) return;
      if (index >= chunks.length) {
        speaking = false;
        if (options.onend) options.onend();
        return;
      }
      var current = nextFetch;
      var chunk = chunks[index];
      var emotion = emotions[index];
      var chunkWords = wordsOf(chunk);
      var startWord = starts[index];
      index++;
      nextFetch = index < chunks.length
        ? fetchAudio(chunks[index], lang, emotions[index]).catch(function () { return null; })
        : Promise.resolve(null);
      if (options.onchunk) { try { options.onchunk(emotion, chunk); } catch (e) {} }
      function onProgress(progress) {
        if (my !== session) return;
        var local = wordAtProgress(chunkWords, progress);
        if (local >= 0) emitWord(Math.min(allWords.length - 1, startWord + local));
      }
      current.then(function (b64) {
        if (my !== session) return null;
        if (b64) return playB64(b64, rate, my, onProgress).catch(function () { return speakAndroid(chunk, lang, rate, emotion, onProgress); });
        return speakAndroid(chunk, lang, rate, emotion, onProgress); /* reserva: offline/sem cache */
      }).then(function () {
        if (my !== session) return;
        return sleep(emotion.pause, my);
      }).then(function () { step(); }, function () { step(); });
    }
    step();
  }

  /* Busca e guarda os primeiros trechos de um texto (próxima página),
     sem tocar nada. */
  function prefetch(text, options) {
    options = options || {};
    var chunks = chunkText(text).slice(0, 3);
    if (!chunks.length) return Promise.resolve();
    var lang = options.lang || detectLang(text);
    return Promise.all(chunks.map(function (chunk) {
      return fetchAudio(chunk, lang, analyzeEmotion(chunk)).catch(function () { return null; });
    })).then(function () {});
  }

  /* Modo automático guardado no aparelho (vale para todos os leitores). */
  function getAuto() {
    try { return localStorage.getItem('libria-voz-automatico') === '1'; } catch (e) { return false; }
  }
  function setAuto(on) {
    try { localStorage.setItem('libria-voz-automatico', on ? '1' : '0'); } catch (e) {}
    return !!on;
  }

  /* Destaque palavra a palavra num elemento de texto (TXT, PDF adaptado):
     envolve as palavras em spans e acende a atual + a frase dela. */
  function highlightWords(element, text) {
    if (!element) return {setWord: function () {}, clear: function () {}};
    var original = element.textContent;
    var words = wordsOf(text);
    element.textContent = '';
    var spans = [], pos = 0, flat = String(text || '');
    words.forEach(function (w) {
      if (w.start > pos) element.appendChild(document.createTextNode(flat.slice(pos, w.start)));
      var span = document.createElement('span');
      span.className = 'libria-voz-w';
      span.textContent = w.word;
      element.appendChild(span);
      spans.push(span);
      pos = w.end;
    });
    if (pos < flat.length) element.appendChild(document.createTextNode(flat.slice(pos)));
    var current = -1;
    return {
      setWord: function (index) {
        if (index === current) return;
        current = index;
        /* frase atual: da última pontuação forte até a próxima */
        var from = index, to = index;
        while (from > 0 && !/[.!?…]["'”)]*$/.test(words[from - 1].word)) from--;
        while (to < words.length - 1 && !/[.!?…]["'”)]*$/.test(words[to].word)) to++;
        /* Linha inteira marcada (padrão Kindle/Speechify: frase/linha com
           fundo suave + palavra atual sublinhada, sem bolinha). A marcação
           é só visual: o texto falado nunca muda. */
        var top = spans[index] ? spans[index].offsetTop : -1;
        spans.forEach(function (span, i) {
          span.classList.toggle('libria-voz-frase', i >= from && i <= to);
          span.classList.toggle('libria-voz-linha', top >= 0 && Math.abs(span.offsetTop - top) < 3);
          span.classList.toggle('libria-voz-atual', i === index);
        });
        var el = spans[index];
        if (el && el.scrollIntoView) {
          try { el.scrollIntoView({block: 'nearest', behavior: 'smooth'}); } catch (e) {}
        }
      },
      clear: function () { element.textContent = original; }
    };
  }

  window.LibriaVoz = {
    speak: speak,
    stop: stop,
    prefetch: prefetch,
    getAuto: getAuto,
    setAuto: setAuto,
    highlightWords: highlightWords,
    analyzeEmotion: analyzeEmotion,
    get speaking() { return speaking; },
    _detectLang: detectLang,
    _chunkText: chunkText,
    _wordsOf: wordsOf,
    _wordAtProgress: wordAtProgress,
    _hash: hash
  };

  /* Estilo do destaque, injetado uma vez (vale nos três leitores). */
  try {
    var style = document.createElement('style');
    style.textContent =
      '.libria-voz-w{border-radius:3px;transition:background .15s}' +
      '.libria-voz-frase{background:rgba(255,213,79,.18)}' +
      '.libria-voz-linha{background:rgba(255,213,79,.45)}' +
      '.libria-voz-atual{background:rgba(255,167,38,.55);color:#201405;box-shadow:inset 0 -3px 0 #e65100}' +
      /* Faixa da linha inteira atrás do texto — nunca bolinha/ponto. */
      '.libria-voz-overlay{position:absolute;pointer-events:none;z-index:8;border-radius:4px;' +
      'background:rgba(255,213,79,.42);transition:top .12s linear}' +
      '.libria-voz-palavra{position:absolute;pointer-events:none;z-index:9;border-radius:2px;' +
      'background:#e65100;transition:left .12s linear,width .12s linear}' +
      '.libria-voz-auto[aria-pressed="true"]{background:#7a4a12;color:#ffe9bd}';
    (document.head || document.documentElement).appendChild(style);
  } catch (e) {}
})();
