/* LIBRIA-BOOK — preparação resiliente do PDF.js para Android/PWA.
   Em navegadores Android que não conseguem iniciar Web Workers, carrega o
   handler UMD no contexto principal para o fallback oficial do PDF.js. */
(() => {
  'use strict';
  const workerURL = new URL('./vendor/pdf.worker.min.js?v=3.11.174&fallback=4', document.baseURI).href;
  window.LibriaPDFWorkerReady = (async () => {
    if (!window.pdfjsLib) throw new Error('A biblioteca PDF.js não foi carregada.');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = workerURL;
    const getHandler = () =>
      globalThis.pdfjsWorker?.WorkerMessageHandler ||
      window.pdfjsWorker?.WorkerMessageHandler ||
      globalThis['pdfjs-dist/build/pdf.worker']?.WorkerMessageHandler ||
      window['pdfjs-dist/build/pdf.worker']?.WorkerMessageHandler ||
      null;
    if (getHandler()) return true;

    // Verifica primeiro a resposta HTTP para não executar uma página HTML de erro
    // como se fosse o bundle JavaScript do Worker.
    const response = await fetch(workerURL, {cache:'no-store', credentials:'same-origin'});
    const contentType = response.headers.get('content-type') || 'desconhecido';
    if (!response.ok) {
      throw new Error('O servidor não entregou o PDF Worker (HTTP ' + response.status + ').');
    }
    const source = await response.text();
    if (!source.includes('WorkerMessageHandler') || !source.includes('webpackUniversalModuleDefinition')) {
      const preview = source.slice(0,100).replace(/\s+/g,' ').trim() || 'resposta vazia';
      throw new Error('A URL do PDF Worker respondeu, mas não trouxe o JavaScript esperado. Tipo: ' + contentType + '. Início da resposta: ' + preview);
    }

    // Executa o bundle UMD isolando exports/module/define. Assim o PDF.js
    // escolhe a exportação global (globalThis.pdfjsWorker) em vez de CommonJS.
    // new Function também propaga SyntaxError/CSP como erro explícito, sem onload falso.
    try {
      const executeWorker = new Function('exports','module','define', source);
      executeWorker(undefined, undefined, undefined);
    } catch (error) {
      throw new Error('O Android recebeu o Worker, mas não conseguiu executá-lo: ' + (error?.message || String(error)));
    }
    const handler = getHandler();
    if (!handler) {
      const globals = Object.keys(window).filter(key => /pdfjs|worker|module|exports/i.test(key)).join(', ') || 'nenhum global PDF/Worker';
      throw new Error('O bundle PDF.js foi executado, mas não publicou WorkerMessageHandler. Globais: ' + globals);
    }
    if (!globalThis.pdfjsWorker) globalThis.pdfjsWorker = {};
    if (!globalThis.pdfjsWorker.WorkerMessageHandler) {
      globalThis.pdfjsWorker.WorkerMessageHandler = handler;
    }
    return true;
  })();
})();
