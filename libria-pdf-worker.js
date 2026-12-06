/* LIBRIA-BOOK — preparação resiliente do PDF.js para Android/PWA.
   Em navegadores Android que não conseguem iniciar Web Workers, carrega o
   handler UMD no contexto principal para o fallback oficial do PDF.js. */
(() => {
  'use strict';
  const workerURL = new URL('./vendor/pdf.worker.min.js?v=3.11.174&fallback=3', document.baseURI).href;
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

    // Executa a distribuição UMD verificada como script clássico via Blob.
    // Isso contorna diferenças de MIME/cache encontradas em alguns WebViews Android.
    await new Promise((resolve, reject) => {
      // Alguns WebViews expõem "exports" ou "module" no escopo global.
      // O UMD do PDF.js então escolhe CommonJS e não cria window.pdfjsWorker.
      // Isolamos esses identificadores para forçar a exportação global oficial.
      const isolatedUMD = '(function(exports,module,define){\n' + source + '\n})(undefined,undefined,undefined);';
      const blob = new Blob([isolatedUMD], {type:'text/javascript'});
      const blobURL = URL.createObjectURL(blob);
      const script = document.createElement('script');
      let settled = false;
      const finish = (error) => {
        if (settled) return;
        settled = true;
        URL.revokeObjectURL(blobURL);
        if (error) reject(error); else resolve();
      };
      script.src = blobURL;
      script.async = false;
      script.onload = () => {
        const handler = getHandler();
        if (!handler) {
          const globals = Object.keys(window).filter(key => /pdfjs|worker|module|exports/i.test(key)).join(', ') || 'nenhum global PDF/Worker';
          const umd = 'exports=' + typeof window.exports + ', module=' + typeof window.module + ', define=' + typeof window.define;
          finish(new Error('O JavaScript correto foi recebido (HTTP ' + response.status + ', ' + contentType + '), mas o Android não publicou WorkerMessageHandler. Globais: ' + globals + '. UMD: ' + umd));
          return;
        }
        if (!globalThis.pdfjsWorker) globalThis.pdfjsWorker = {};
        if (!globalThis.pdfjsWorker.WorkerMessageHandler) {
          globalThis.pdfjsWorker.WorkerMessageHandler = handler;
        }
        finish();
      };
      script.onerror = () => finish(new Error('O Android bloqueou a execução do PDF Worker local em Blob.'));
      (document.head || document.documentElement).appendChild(script);
    });
    return true;
  })();
})();
