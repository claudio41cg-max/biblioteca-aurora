/* LIBRIA v200 — voz bonita gratuita (Antonio pt-BR / Aria en-US) como padrão.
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
  var CHUNK = 550;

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
      if (current && (current.length + 1 + s.length) > CHUNK) { push(current); current = s; }
      else current = current ? current + ' ' + s : s;
    });
    push(current);
    return chunks;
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

  function fetchAudio(chunk, lang) {
    var key = hash(lang + '|' + chunk);
    return cacheGet(key).then(function (cached) {
      if (cached) return cached;
      if (navigator.onLine === false) throw new Error('offline');
      var controller = ('AbortController' in window) ? new AbortController() : null;
      var timer = controller ? setTimeout(function () { controller.abort(); }, 25000) : null;
      return fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: chunk, lang: lang }),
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

  function playB64(b64, rate, my) {
    return new Promise(function (resolve, reject) {
      var el = new Audio('data:audio/mpeg;base64,' + b64);
      audioEl = el;
      el.playbackRate = rate || 1;
      el.onended = function () { resolve(); };
      el.onerror = function () { reject(new Error('audio')); };
      var p = el.play();
      if (p && p.catch) p.catch(reject);
      if (my !== session) { try { el.pause(); } catch (e) {} resolve(); }
    });
  }

  function speakAndroid(chunk, lang, rate) {
    return new Promise(function (resolve) {
      if (!('speechSynthesis' in window)) { resolve(); return; }
      var u = new SpeechSynthesisUtterance(chunk);
      u.lang = lang; u.rate = rate || 1;
      u.onend = function () { resolve(); };
      u.onerror = function () { resolve(); };
      speechSynthesis.speak(u);
    });
  }

  /* speak(text, {rate, onend, onerror}) — fila de trechos, um de cada vez,
     já buscando o próximo enquanto toca o atual. */
  function speak(text, options) {
    options = options || {};
    stop();
    var chunks = chunkText(text);
    if (!chunks.length) { if (options.onend) options.onend(); return; }
    var lang = options.lang || detectLang(text);
    var rate = options.rate || 1;
    var my = ++session;
    speaking = true;
    var nextFetch = fetchAudio(chunks[0], lang).catch(function () { return null; });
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
      index++;
      nextFetch = index < chunks.length
        ? fetchAudio(chunks[index], lang).catch(function () { return null; })
        : Promise.resolve(null);
      current.then(function (b64) {
        if (my !== session) return null;
        if (b64) return playB64(b64, rate, my).catch(function () { return speakAndroid(chunk, lang, rate); });
        return speakAndroid(chunk, lang, rate); /* reserva: offline/sem cache */
      }).then(function () { step(); }, function () { step(); });
    }
    step();
  }

  window.LibriaVoz = {
    speak: speak,
    stop: stop,
    get speaking() { return speaking; },
    _detectLang: detectLang,
    _chunkText: chunkText,
    _hash: hash
  };
})();
