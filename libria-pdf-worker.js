/* LIBRIA-BOOK — preparação do PDF.js para Android/PWA.
   O bundle local é carregado como script clássico, sem execução dinâmica de código.
   Assim, o WorkerMessageHandler fica disponível para o fallback oficial do PDF.js
   mesmo em WebViews que bloqueiam execução dinâmica de código. */
(() => {
  'use strict';
  const workerURL = new URL('./vendor/pdf.worker.min.js?v=3.11.174', document.baseURI).href;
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

    const existing = document.querySelector('script[data-libria-pdf-worker]');
    if (existing?.dataset.loaded === 'true') {
      throw new Error('O PDF Worker foi carregado, mas não publicou o manipulador esperado.');
    }
    if (existing) {
      await new Promise((resolve, reject) => {
        existing.addEventListener('load', resolve, {once:true});
        existing.addEventListener('error', () => reject(new Error('Não foi possível carregar o PDF Worker local.')), {once:true});
      });
    } else {
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.async = true;
        script.dataset.libriaPdfWorker = 'true';
        script.onload = () => {
          script.dataset.loaded = 'true';
          resolve();
        };
        script.onerror = () => reject(new Error('Não foi possível carregar o PDF Worker local. Confira se o aplicativo terminou de atualizar.'));
        script.src = workerURL;
        document.head.append(script);
      });
    }

    const handler = getHandler();
    if (!handler) {
      throw new Error('O PDF Worker foi carregado, mas o Android não disponibilizou o mecanismo de leitura.');
    }
    if (!globalThis.pdfjsWorker) globalThis.pdfjsWorker = {};
    if (!globalThis.pdfjsWorker.WorkerMessageHandler) {
      globalThis.pdfjsWorker.WorkerMessageHandler = handler;
    }
    return true;
  })();
})();
