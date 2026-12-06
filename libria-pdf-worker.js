/* LIBRIA-BOOK — preparação resiliente do PDF.js para Android/PWA.
   Em navegadores Android que não conseguem iniciar Web Workers, carrega o
   handler UMD no contexto principal para o fallback oficial do PDF.js. */
(() => {
  'use strict';
  const workerURL = new URL('./vendor/pdf.worker.min.js?v=3.11.174&fallback=1', document.baseURI).href;
  window.LibriaPDFWorkerReady = (async () => {
    if (!window.pdfjsLib) throw new Error('A biblioteca PDF.js não foi carregada.');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = workerURL;
    const isAndroid = /Android/i.test(navigator.userAgent || '');
    if (!isAndroid || window.pdfjsWorker?.WorkerMessageHandler) return true;
    const getHandler = () =>
      window.pdfjsWorker?.WorkerMessageHandler ||
      window['pdfjs-dist/build/pdf.worker']?.WorkerMessageHandler ||
      globalThis.pdfjsWorker?.WorkerMessageHandler ||
      null;
    await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = workerURL;
      script.async = true;
      script.onload = () => {
        const handler = getHandler();
        if (handler) {
          // PDF.js 3.11.174 procura especificamente globalThis.pdfjsWorker.
          // Alguns WebViews Android expõem primeiro o nome UMD completo.
          if (!globalThis.pdfjsWorker) globalThis.pdfjsWorker = {};
          if (!globalThis.pdfjsWorker.WorkerMessageHandler) {
            globalThis.pdfjsWorker.WorkerMessageHandler = handler;
          }
          resolve();
        } else {
          const globals = Object.keys(window).filter(key => /pdfjs|worker/i.test(key)).join(', ') || 'nenhum global PDF/Worker';
          reject(new Error('O arquivo do Worker carregou, mas não exportou WorkerMessageHandler. Globais encontrados: ' + globals));
        }
      };
      script.onerror = () => reject(new Error('O navegador bloqueou ou não conseguiu executar o Worker local: ' + script.src));
      (document.head || document.documentElement).appendChild(script);
    });
    return true;
  })();
})();
