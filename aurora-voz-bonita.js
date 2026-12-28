/* LIBRIA v204 — voz bonita gratuita (Antonio pt-BR / Aria en-US) com emoção.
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

  /* v203: velocidade e estilo guardados no aparelho. Padrão mais calmo
     (0,9x) porque a leitura estava rápida demais para o Claudio. */
  function getSpeed() {
    try { var v = parseFloat(localStorage.getItem('libria-voz-velocidade')); if (v >= 0.7 && v <= 1.3) return v; } catch (e) {}
    return 0.9;
  }
  function setSpeed(v) {
    v = Math.max(0.7, Math.min(1.3, Math.round(v * 10) / 10));
    try { localStorage.setItem('libria-voz-velocidade', String(v)); } catch (e) {}
    return v;
  }
  var ESTILOS = {
    normal:  {label:'Normal',   rate:0,   pitch:0,   volume:0,  pause:1},
    romance: {label:'Romance',  rate:-9,  pitch:5,   volume:-7, pause:1.5},
    drama:   {label:'Drama',    rate:-8,  pitch:-5,  volume:-4, pause:1.6},
    terror:  {label:'Terror',   rate:-15, pitch:-13, volume:-9, pause:1.9},
    acao:    {label:'Ação',     rate:11,  pitch:4,   volume:10, pause:0.7},
    comedia: {label:'Comédia',  rate:6,   pitch:11,  volume:4,  pause:0.9},
    misterio:{label:'Mistério', rate:-11, pitch:-9,  volume:-8, pause:1.8}
  };
  function getStyleChoice() {
    try { var v = localStorage.getItem('libria-voz-estilo'); if (v === 'auto' || ESTILOS[v]) return v; } catch (e) {}
    return 'auto';
  }
  function setStyleChoice(v) {
    if (v !== 'auto' && !ESTILOS[v]) v = 'auto';
    try { localStorage.setItem('libria-voz-estilo', v); } catch (e) {}
    return v;
  }
  /* v204: estilos de VOZ (timbre/interpretação), além do estilo do livro.
     Romance sensual = lento, suave, grave e respirado; grossa forte =
     tom bem baixo e volume; bonita suave; cinema = narrador grave. */
  var ESTILOS_VOZ = {
    natural:{label:'Voz: natural', rate:0, pitch:0, volume:0, pause:1},
    sensual:{label:'Voz: romance sensual', rate:-12, pitch:-8, volume:-6, pause:1.6},
    grossa:{label:'Voz: grossa e forte', rate:-4, pitch:-22, volume:14, pause:1.1},
    bonita:{label:'Voz: bonita e suave', rate:-6, pitch:6, volume:-3, pause:1.25},
    cinema:{label:'Voz: narrador de cinema', rate:-8, pitch:-14, volume:6, pause:1.4}
  };
  function getVoiceStyle(){try{var v=localStorage.getItem('libria-voz-estilo-voz');if(ESTILOS_VOZ[v])return v;}catch(e){}return 'natural';}
  function setVoiceStyle(v){if(!ESTILOS_VOZ[v])v='natural';try{localStorage.setItem('libria-voz-estilo-voz',v);}catch(e){}return v;}
  var PISTAS_ESTILO = [
    ['terror', /(terror|fantasma|assombra|pesadelo|morto-vivo|sangue|grito na|escuridão total|horror|ghost|haunted|nightmare|blood)/],
    ['acao', /(correu|correndo|tiro|tiros|explos|lutou|luta|persegui|fugiu|fuga|batalha|guerra|chase|ran|gun|explosion|fight|battle|escape)/],
    ['comedia', /(engraçad|engracad|gargalhada|palhaço|palhaco|confusão divertida|funny|hilarious|clown)/],
    ['romance', /(romance|meu amor|coração|coracao|beijo|beijou|apaixonad|amava|amor da|querida|querido|love|heart|kiss|beloved|darling)/],
    ['misterio', /(mistério|misterio|segredo|desapareceu|desaparecid|investig|detetive|pista|mystery|secret|disappeared|detective|clue)/],
    ['drama', /(lágrima|lagrima|chorou|saudade|família|familia|passado|morreu|perda|sofrimento|tears|cried|family|past|died|loss)/]
  ];
  function detectStyle(text, hint) {
    var h = String(hint || '').toLowerCase();
    for (var i = 0; i < PISTAS_ESTILO.length; i++) if (h.indexOf(PISTAS_ESTILO[i][0]) >= 0) return PISTAS_ESTILO[i][0];
    if (/romance|amor/.test(h)) return 'romance';
    var low = ' ' + String(text || '').toLowerCase() + ' ';
    var best = 'normal', bestScore = 0;
    PISTAS_ESTILO.forEach(function (pair) {
      var m = low.match(new RegExp(pair[1].source, 'g'));
      var score = m ? m.length : 0;
      if (score > bestScore) { bestScore = score; best = pair[0]; }
    });
    return best;
  }
  function resolveStyle(text, options) {
    options = options || {};
    var choice = options.style || getStyleChoice();
    if (choice !== 'auto' && ESTILOS[choice]) return choice;
    return detectStyle(text, options.styleHint || options.genre || options.title || '');
  }
  /* Vozes gratuitas do Edge: narrador, mulher e homem no diálogo. */
  var VOZES = {
    'pt-BR': {narrador:'pt-BR-AntonioNeural', mulher:'pt-BR-FranciscaNeural', homem:'pt-BR-AntonioNeural' /* Donato não responde no Edge gratuito: Antonio mais grave */},
    'en-US': {narrador:'en-US-AriaNeural', mulher:'en-US-AriaNeural', homem:'en-US-ChristopherNeural'}
  };
  function voiceFor(lang, speaker) {
    var v = VOZES[lang] || VOZES['pt-BR'];
    return v[speaker] || v.narrador;
  }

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


  /* v203: diálogo com duas vozes. Travessão/aspas = fala; a atribuição
     (disse ela, respondeu João, perguntou a mãe...) diz quem fala.
     Sem pista, alterna mulher/homem (A/B) entre falas seguidas. */
  var NOMES_MULHER = ' maria ana julia júlia fernanda camila beatriz larissa mariana alice laura helena sofia valentina isabella manuela giovanna alice auburn kate eleanor clara rosa lucia lúcia teresa marta joana rita carla paula renata aline bruna debora débora patricia patrícia vanessa tatiane aline ';
  var NOMES_HOMEM = ' joao joão pedro lucas gabriel rafael felipe bruno carlos paulo marcos andre andré ricardo fernando rodrigo thiago tiago vinicius vinícius eduardo leonardo gustavo henrique owen james john michael david robert william thomas george henry jack ';
  function speakerGender(text) {
    var low = ' ' + String(text || '').toLowerCase().replace(/[^a-zà-ÿ ]+/g, ' ') + ' ';
    if (/ (ela|senhora|menina|mulher|mãe|mae|filha|irmã|irma|moça|moca|garota|esposa|namorada|she|her|mother|girl|woman|sister|daughter) /.test(low)) return 'mulher';
    if (/ (ele|senhor|menino|homem|pai|filho|irmão|irmao|moço|moco|garoto|marido|namorado|he|him|father|boy|man|brother|son) /.test(low)) return 'homem';
    var words = low.split(' ');
    for (var i = 0; i < words.length; i++) {
      if (NOMES_MULHER.indexOf(' ' + words[i] + ' ') >= 0) return 'mulher';
      if (NOMES_HOMEM.indexOf(' ' + words[i] + ' ') >= 0) return 'homem';
    }
    return null;
  }
  var VERBOS_FALA = /(disse|respondeu|perguntou|exclamou|sussurrou|gritou|falou|murmurou|continuou|acrescentou|repetiu|pediu|ordenou|chamou|said|replied|asked|exclaimed|whispered|shouted|murmured|continued|added)/;
  function isDialogue(sentence) {
    var t = String(sentence || '').trim();
    return /^[—–-]\s/.test(t) || /^["“«]/.test(t) || /["“][^"”]{2,}["”]/.test(t);
  }
  function spokenOf(sentence, dialogue) {
    var t = String(sentence || '').trim();
    if (dialogue) t = t.replace(/^[—–-]\s*/, '').replace(/^["“«]\s*/, '').replace(/\s*["”»]\s*$/, '');
    return t;
  }
  /* Divide em trechos {text(original), spoken, speaker, emotion} sem perder
     palavras: a soma dos text é o texto inteiro, para o destaque andar certo. */
  function segmentText(text, styleName) {
    var clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    var sentences = clean.match(/[^.!?…]+[.!?…]+["'”)]*\s*|[^.!?…]+$/g) || [clean];
    var parts = [];
    sentences.forEach(function (sentence) {
      var t = sentence.trim();
      /* "— Vou ficar — respondeu Owen." = fala + atribuição do narrador */
      var m = t.match(/^([—–-]\s*.+?)\s+[—–-]\s+((?:ela|ele|\S+)\s+)?(disse|respondeu|perguntou|exclamou|sussurrou|gritou|falou|murmurou|continuou|acrescentou|repetiu|pediu|ordenou|chamou|said|replied|asked|exclaimed|whispered|shouted|murmured|continued|added)\b.*$/i);
      if (m && m[1].length > 3) {
        parts.push({text: m[1].trim(), dialogue: true, attribution: false});
        parts.push({text: t.slice(m[1].length).trim(), dialogue: false, attribution: true});
        return;
      }
      /* "— ela perguntou." é atribuição, não fala */
      var soAtribuicao = /^[—–-]\s*(ela|ele|she|he)?\s*(disse|respondeu|perguntou|exclamou|sussurrou|gritou|falou|murmurou|continuou|acrescentou|repetiu|pediu|ordenou|chamou|said|replied|asked)\b/i.test(t);
      parts.push({text: t, dialogue: isDialogue(t) && !soAtribuicao,
        attribution: soAtribuicao || (VERBOS_FALA.test(t.toLowerCase()) && !isDialogue(t))});
    });
    /* atribuição logo depois da fala revela o falante da fala anterior */
    var lastDialogueGender = null, alternate = 'mulher';
    parts.forEach(function (part, i) {
      if (!part.dialogue) { part.speaker = 'narrador'; return; }
      var gender = null;
      var next = parts[i + 1], prev = parts[i - 1];
      if (next && next.attribution) gender = speakerGender(next.text);
      if (!gender && prev && prev.attribution) gender = speakerGender(prev.text);
      if (!gender) gender = speakerGender(part.text.replace(/^[^,]{0,60},/, ''));
      if (!gender) { gender = alternate; }
      alternate = gender === 'mulher' ? 'homem' : 'mulher';
      lastDialogueGender = gender;
      part.speaker = gender;
    });
    var segments = [], current = null;
    function flush() { if (current && current.text.trim()) segments.push(current); current = null; }
    parts.forEach(function (part) {
      var emotion = analyzeEmotion(part.text);
      var canMerge = current && current.speaker === part.speaker &&
        current.emotion.name === emotion.name &&
        (current.text.length + 1 + part.text.length) <= CHUNK;
      if (canMerge) {
        current.text += ' ' + part.text;
        current.spoken += ' ' + spokenOf(part.text, part.dialogue);
      } else {
        flush();
        current = {text: part.text, spoken: spokenOf(part.text, part.dialogue), speaker: part.speaker, emotion: emotion};
        while (current.spoken.length > CHUNK) {
          var cut = current.spoken.lastIndexOf(' ', CHUNK);
          if (cut < 120) cut = CHUNK;
          var head = current.spoken.slice(0, cut), rest = current.spoken.slice(cut).trim();
          var ratio = head.length / current.spoken.length;
          var textCut = Math.max(1, Math.floor(current.text.length * ratio));
          var headText = current.text.slice(0, textCut), restText = current.text.slice(textCut).trim();
          segments.push({text: headText, spoken: head, speaker: current.speaker, emotion: current.emotion});
          current = {text: restText || rest, spoken: rest, speaker: current.speaker, emotion: current.emotion};
        }
      }
    });
    flush();
    return segments;
  }
  /* Prosody final = emoção do momento + estilo do livro + velocidade dele. */
  function finalProsody(emotion, styleName, speed, speaker, voiceStyle) {
    var st = ESTILOS[styleName] || ESTILOS.normal;
    var vs = ESTILOS_VOZ[voiceStyle] || ESTILOS_VOZ.natural;
    var rate = emotion.rate + st.rate + vs.rate + Math.round((speed - 1) * 100);
    var pitch = emotion.pitch + st.pitch + vs.pitch;
    if (speaker === 'homem') pitch -= 14; /* homem: Antonio bem mais grave que o narrador */
    if (speaker === 'mulher') pitch += 2;
    return {
      rate: Math.max(-35, Math.min(35, rate)),
      pitch: Math.max(-40, Math.min(40, pitch)),
      volume: Math.max(-50, Math.min(50, emotion.volume + st.volume + vs.volume)),
      pause: Math.round(emotion.pause * st.pause * vs.pause)
    };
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

  function fetchAudio(chunk, lang, emotion, extra) {
    extra = extra || {};
    emotion = emotion || analyzeEmotion(chunk);
    var voice = extra.voice || voiceFor(lang, extra.speaker || 'narrador');
    var pro = extra.prosody || finalProsody(emotion, extra.style || 'normal', extra.speed || getSpeed(), extra.speaker);
    var key = hash('v204|' + (extra.voiceStyle || getVoiceStyle()) + '|' + lang + '|' + voice + '|' + (extra.style || 'normal') + '|' +
      (extra.speed || getSpeed()) + '|' + emotion.name + '|' + pro.rate + ',' + pro.pitch + ',' + pro.volume + '|' + chunk);
    return cacheGet(key).then(function (cached) {
      if (cached) return cached;
      if (navigator.onLine === false) throw new Error('offline');
      var controller = ('AbortController' in window) ? new AbortController() : null;
      var timer = controller ? setTimeout(function () { controller.abort(); }, 25000) : null;
      return fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: chunk, lang: lang, voice: voice, emotion: emotion.name, prosody: { rate: pro.rate, pitch: pro.pitch, volume: pro.volume } }),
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
  var paused = false;
  var stateListeners = [];
  function notifyState(){var st=paused?'paused':(speaking?'playing':'idle');stateListeners.forEach(function(f){try{f(st);}catch(e){}});}
  function onState(f){stateListeners.push(f);try{f(paused?'paused':(speaking?'playing':'idle'));}catch(e){}}
  function waitWhilePaused(my){return new Promise(function(resolve){(function check(){if(my!==session||!paused){resolve();return;}setTimeout(check,120);})();});}
  function pause(){
    if(!speaking||paused)return false;
    paused=true;
    if(audioEl){try{audioEl.pause();}catch(e){}}
    if('speechSynthesis' in window){try{speechSynthesis.pause();}catch(e){}}
    notifyState();return true;
  }
  function resume(){
    if(!speaking||!paused)return false;
    paused=false;
    if(audioEl){try{var p=audioEl.play();if(p&&p.catch)p.catch(function(){});}catch(e){}}
    if('speechSynthesis' in window){try{speechSynthesis.resume();}catch(e){}}
    notifyState();return true;
  }

  function stop() {
    session++;
    speaking = false;
    paused = false;
    if (audioEl) { try { audioEl.pause(); audioEl.removeAttribute('src'); audioEl.load(); } catch (e) {} audioEl = null; }
    if ('speechSynthesis' in window) { try { speechSynthesis.cancel(); } catch (e) {} }
    notifyState();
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
        if (my !== session || paused) return;
        if (onProgress && el.duration && isFinite(el.duration) && el.duration > 0) {
          onProgress(Math.min(1, el.currentTime / el.duration));
        }
      }
      el.onloadedmetadata = tick;
      timer = setInterval(tick, 70);
      el.onended = function () { clearInterval(timer); if (onProgress) onProgress(1); resolve(); };
      el.onerror = function () { clearInterval(timer); reject(new Error('audio')); };
      if (paused) { /* pausou buscando o trecho: espera retomar no mesmo ponto */ }
      var p = paused ? Promise.resolve() : el.play();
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
          if (paused) { started += 90; return; }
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
    var left = ms || 0;
    return new Promise(function (resolve) {
      (function tick() {
        if (my !== session || left <= 0) { resolve(); return; }
        if (!paused) left -= 60;
        setTimeout(tick, 60);
      })();
    }).then(function () { return my === session; });
  }

  /* speak(text, {lang, style, styleHint, onend, onword, onchunk}) — fila de
     trechos com emoção, estilo do livro, velocidade dele e duas vozes no
     diálogo. Busca o próximo trecho enquanto toca o atual. */
  function speak(text, options) {
    options = options || {};
    stop();
    var styleName = resolveStyle(text, options);
    var speed = options.speed || getSpeed();
    var voiceStyle = options.voiceStyle || getVoiceStyle();
    var segments = segmentText(text, styleName);
    if (!segments.length) { if (options.onend) options.onend(); return; }
    var lang = options.lang || detectLang(text);
    var my = ++session;
    speaking = true;
    paused = false;
    notifyState();
    var allWords = wordsOf(text);
    segments.forEach(function (seg) {
      seg.prosody = finalProsody(seg.emotion, styleName, speed, seg.speaker, voiceStyle);
      seg.voice = voiceFor(lang, seg.speaker);
    });
    var starts = [], acc = 0;
    segments.forEach(function (seg) { starts.push(acc); acc += wordsOf(seg.text).length; });
    var lastWord = -1;
    function emitWord(globalIndex) {
      if (globalIndex === lastWord || !options.onword) return;
      lastWord = globalIndex;
      try { options.onword(globalIndex, allWords.length); } catch (e) {}
    }
    function fetchSeg(seg) {
      return fetchAudio(seg.spoken, lang, seg.emotion, {
        voice: seg.voice, speaker: seg.speaker, style: styleName, speed: speed, voiceStyle: voiceStyle, prosody: seg.prosody
      }).catch(function () { return null; });
    }
    var nextFetch = fetchSeg(segments[0]);
    var index = 0;
    function step() {
      if (my !== session) return;
      if (index >= segments.length) {
        speaking = false;
        paused = false;
        notifyState();
        if (options.onend) options.onend();
        return;
      }
      var current = nextFetch;
      var seg = segments[index];
      var segWords = wordsOf(seg.text);
      var startWord = starts[index];
      index++;
      nextFetch = index < segments.length ? fetchSeg(segments[index]) : Promise.resolve(null);
      if (options.onchunk) { try { options.onchunk(seg.emotion, seg.spoken, seg); } catch (e) {} }
      function onProgress(progress) {
        if (my !== session) return;
        var local = wordAtProgress(segWords, progress);
        if (local >= 0) emitWord(Math.min(allWords.length - 1, startWord + local));
      }
      var androidEmotion = {rate: seg.prosody.rate, pitch: seg.prosody.pitch, volume: seg.prosody.volume};
      current.then(function (b64) {
        return waitWhilePaused(my).then(function () { return b64; });
      }).then(function (b64) {
        if (my !== session) return null;
        if (b64) return playB64(b64, 1, my, onProgress).catch(function () { return speakAndroid(seg.spoken, lang, 1, androidEmotion, onProgress); });
        return speakAndroid(seg.spoken, lang, 1, androidEmotion, onProgress);
      }).then(function () {
        if (my !== session) return;
        return sleep(seg.prosody.pause, my);
      }).then(function () { step(); }, function () { step(); });
    }
    step();
  }

  function prefetch(text, options) {
    options = options || {};
    var styleName = resolveStyle(text, options);
    var speed = options.speed || getSpeed();
    var voiceStyle = options.voiceStyle || getVoiceStyle();
    var segments = segmentText(text, styleName).slice(0, 3);
    if (!segments.length) return Promise.resolve();
    var lang = options.lang || detectLang(text);
    return Promise.all(segments.map(function (seg) {
      return fetchAudio(seg.spoken, lang, seg.emotion, {
        voice: voiceFor(lang, seg.speaker), speaker: seg.speaker, style: styleName, speed: speed, voiceStyle: voiceStyle,
        prosody: finalProsody(seg.emotion, styleName, speed, seg.speaker, voiceStyle)
      }).catch(function () { return null; });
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


  /* Painel enxuto da voz: velocidade −/+ e estilo do livro, guardados no
     aparelho. Os leitores chamam mountControls(botãoAutomático). */
  function mountControls(anchor) {
    if (!anchor || !anchor.after || anchor.dataset.libriaVozPainel) return null;
    anchor.dataset.libriaVozPainel = '1';
    var box = document.createElement('div');
    box.className = 'libria-voz-painel';
    var minus = document.createElement('button'); minus.type = 'button'; minus.textContent = '−'; minus.title = 'Voz mais devagar';
    var label = document.createElement('span'); label.className = 'libria-voz-vel';
    var plus = document.createElement('button'); plus.type = 'button'; plus.textContent = '+'; plus.title = 'Voz mais rápida';
    var select = document.createElement('select'); select.title = 'Estilo do livro';
    [['auto','Estilo: automático'],['romance','Romance'],['drama','Drama'],['terror','Terror'],['acao','Ação'],['comedia','Comédia'],['misterio','Mistério'],['normal','Normal']]
      .forEach(function (pair) {
        var opt = document.createElement('option'); opt.value = pair[0]; opt.textContent = pair[1]; select.appendChild(opt);
      });
    var voiceSelect = document.createElement('select'); voiceSelect.title = 'Estilo da voz';
    Object.keys(ESTILOS_VOZ).forEach(function (key) {
      var opt = document.createElement('option'); opt.value = key; opt.textContent = ESTILOS_VOZ[key].label; voiceSelect.appendChild(opt);
    });
    voiceSelect.addEventListener('change', function () { setVoiceStyle(voiceSelect.value); paint(); });
    function paint() {
      label.textContent = 'Velocidade ' + getSpeed().toFixed(1).replace('.', ',') + 'x';
      select.value = getStyleChoice();
      voiceSelect.value = getVoiceStyle();
    }
    minus.addEventListener('click', function () { setSpeed(getSpeed() - 0.1); paint(); });
    plus.addEventListener('click', function () { setSpeed(getSpeed() + 0.1); paint(); });
    select.addEventListener('change', function () { setStyleChoice(select.value); paint(); });
    box.appendChild(minus); box.appendChild(label); box.appendChild(plus); box.appendChild(select); box.appendChild(voiceSelect);
    anchor.after(box);
    paint();
    return box;
  }

  /* v204: controle flutuante sobre a folha — play/pausa + parar.
     Aparece ao tocar na folha, ao começar a narração e ao mudar de
     estado; some sozinho em ~3s sem uso; toque na folha traz de volta.
     Não bloqueia virar folha: só os dois botões recebem toque. */
  function mountFloating(host, handlers) {
    handlers = handlers || {};
    if (!host || host.dataset.libriaVozFloat) return null;
    host.dataset.libriaVozFloat = '1';
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    var bar = document.createElement('div');
    bar.className = 'libria-voz-float';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Controle da leitura em voz alta');
    var playBtn = document.createElement('button');
    playBtn.type = 'button'; playBtn.className = 'libria-voz-float-play';
    playBtn.setAttribute('aria-label', 'Ouvir ou pausar a leitura');
    var stopBtn = document.createElement('button');
    stopBtn.type = 'button'; stopBtn.className = 'libria-voz-float-stop';
    stopBtn.textContent = '■'; stopBtn.title = 'Parar a leitura';
    stopBtn.setAttribute('aria-label', 'Parar a leitura');
    bar.appendChild(playBtn); bar.appendChild(stopBtn);
    host.appendChild(bar);
    var hideTimer = null;
    function paint() {
      playBtn.textContent = paused ? '▶' : (speaking ? '❚❚' : '▶');
      playBtn.title = paused ? 'Continuar a leitura' : (speaking ? 'Pausar a leitura' : 'Ouvir a leitura');
    }
    function show() {
      bar.classList.add('libria-voz-float-on');
      paint();
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(function () { bar.classList.remove('libria-voz-float-on'); }, 3000);
    }
    function hide() { if (hideTimer) clearTimeout(hideTimer); bar.classList.remove('libria-voz-float-on'); }
    playBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (paused) resume();
      else if (speaking) pause();
      else if (handlers.onPlay) handlers.onPlay();
      show();
    });
    stopBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (handlers.onStop) handlers.onStop(); else stop();
      show();
    });
    /* toque na folha traz o controle; arrastar para virar folha não é
       bloqueado (só escuta, sem preventDefault) */
    host.addEventListener('pointerdown', function (ev) {
      if (bar.contains(ev.target)) return;
      if (speaking || paused || handlers.alwaysShow) show();
    }, {passive: true});
    onState(function () { paint(); if (speaking || paused) show(); });
    paint();
    return {show: show, hide: hide, element: bar};
  }

  window.LibriaVoz = {
    speak: speak,
    stop: stop,
    prefetch: prefetch,
    getAuto: getAuto,
    setAuto: setAuto,
    highlightWords: highlightWords,
    mountControls: mountControls,
    mountFloating: mountFloating,
    pause: pause,
    resume: resume,
    onState: onState,
    getVoiceStyle: getVoiceStyle,
    setVoiceStyle: setVoiceStyle,
    get paused() { return paused; },
    getSpeed: getSpeed,
    setSpeed: setSpeed,
    getStyleChoice: getStyleChoice,
    setStyleChoice: setStyleChoice,
    detectStyle: detectStyle,
    _segmentText: segmentText,
    _voiceFor: voiceFor,
    _finalProsody: finalProsody,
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
      '.libria-voz-auto[aria-pressed="true"]{background:#7a4a12;color:#ffe9bd}' +
      '.libria-voz-painel{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0}' +
      '.libria-voz-painel button{min-width:36px;min-height:36px;border-radius:10px;font-size:18px}' +
      '.libria-voz-painel select{min-height:36px;border-radius:10px;max-width:170px}' +
      '.libria-voz-vel{font-size:13px;white-space:nowrap}' +
      '.libria-voz-float{position:absolute;left:50%;bottom:18px;transform:translate(-50%,12px);z-index:30;display:flex;gap:10px;padding:8px 10px;border-radius:999px;background:rgba(32,20,5,.82);box-shadow:0 6px 24px rgba(0,0,0,.35);opacity:0;pointer-events:none;transition:opacity .35s,transform .35s}' +
      '.libria-voz-float-on{opacity:1;pointer-events:auto;transform:translate(-50%,0)}' +
      '.libria-voz-float button{width:52px;height:52px;border-radius:50%;border:0;font-size:20px;background:#ffe9bd;color:#201405;cursor:pointer}' +
      '.libria-voz-float-stop{background:rgba(255,233,189,.25)!important;color:#ffe9bd!important;font-size:16px!important}';
    (document.head || document.documentElement).appendChild(style);
  } catch (e) {}
})();
