/* PDF.js é carregado somente quando a pessoa importa ou recupera um PDF. */
(() => {
  'use strict';
  let loading=null;
  function appendScript(src){
    return new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=src;
      script.async=true;
      script.onload=resolve;
      script.onerror=()=>reject(new Error('Não foi possível carregar '+src));
      document.head.append(script);
    });
  }
  window.LibriaLoadPdf=()=>{
    if(window.pdfjsLib&&window.LibriaPDFWorkerReady)return window.LibriaPDFWorkerReady;
    if(!loading){
      loading=(async()=>{
        if(!window.pdfjsLib)await appendScript('./vendor/pdf.min.js?v=3.11.174');
        if(!window.LibriaPDFWorkerReady)await appendScript('./libria-pdf-worker.js?v=7');
        await window.LibriaPDFWorkerReady;
        return window.pdfjsLib;
      })().catch(error=>{loading=null;throw error;});
    }
    return loading;
  };
})();
