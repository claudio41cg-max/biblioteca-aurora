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
    await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = workerURL;
      script.async = true;
      script.onload = () => {
        if (window.pdfjsWorker?.WorkerMessageHandler) resolve();
        else reject(new Error('O mecanismo local de leitura PDF não foi inicializado.'));
      };
      script.onerror = () => reject(new Error('Não foi possível carregar o mecanismo local de leitura PDF.'));
      (document.head || document.documentElement).appendChild(script);
    });
    return true;
  })();
})();
