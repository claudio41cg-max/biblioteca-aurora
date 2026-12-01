/* Navegação de retorno ao contexto exato de origem dos leitores LIBRIA-BOOK. */
(() => {
  'use strict';
  const KEY='libria-reader-origin-shelf-v1';
  const CATALOG_POSITION_KEY='libria-catalog-position-session-v1';
  const APP_VERSION='144';
  const currentURL=()=>new URL(location.href);
  const isHome=url=>{
    const leaf=url.pathname.split('/').pop();
    return (!leaf||leaf==='index.html')&&url.searchParams.get('estantes')!=='1';
  };
  function currentShelf(){
    const url=currentURL();
    if(url.searchParams.get('estantes')!=='1')return null;
    return {
      type:'shelf',
      shelfId:url.searchParams.get('estante')||'',
      x:Number(window.scrollX)||0,
      y:Number(window.scrollY)||0,
      savedAt:Date.now()
    };
  }
  function decorate(target){
    const url=new URL(String(target),location.href);
    if(url.origin!==location.origin)return String(target);
    const shelf=currentShelf();
    if(shelf){
      try{sessionStorage.setItem(KEY,JSON.stringify(shelf));}catch{}
      url.searchParams.set('retornoEstante','1');
      url.searchParams.delete('retornoCatalogo');
      if(shelf.shelfId)url.searchParams.set('estanteOrigem',shelf.shelfId);
      else url.searchParams.delete('estanteOrigem');
      return url.href;
    }
    const source=currentURL();
    if(isHome(source)){
      // Registra gênero, filtros, paginação por gênero e posição antes de abrir o leitor.
      try{window.LibriaCatalogo?.rememberPosition?.();}catch(error){console.warn('Não foi possível guardar a posição do catálogo:',error);}
      try{sessionStorage.setItem(KEY,JSON.stringify({type:'catalog',savedAt:Date.now()}));}catch{}
      url.searchParams.set('retornoCatalogo','1');
      url.searchParams.delete('retornoEstante');
      url.searchParams.delete('estanteOrigem');
    }
    return url.href;
  }
  function backURL(){
    const params=new URLSearchParams(location.search);
    const target=new URL('./index.html',location.href);
    target.searchParams.set('v',APP_VERSION);
    if(params.get('retornoEstante')==='1'){
      target.searchParams.set('estantes','1');
      const shelfId=params.get('estanteOrigem');
      if(shelfId)target.searchParams.set('estante',shelfId);
      else target.searchParams.delete('estante');
      return target.href;
    }
    if(params.get('retornoCatalogo')==='1')target.searchParams.set('retornoCatalogo','1');
    return target.href;
  }
  function restoreShelfPosition(){
    const url=currentURL();
    if(url.pathname.split('/').pop()!=='index.html')return;
    let saved=null;
    try{saved=JSON.parse(sessionStorage.getItem(KEY)||'null');}catch{}
    if(saved?.type==='catalog'){
      if(url.searchParams.get('retornoCatalogo')==='1')try{sessionStorage.removeItem(KEY);}catch{}
      return;
    }
    if(url.searchParams.get('estantes')!=='1'||!saved)return;
    if(typeof saved.shelfId!=='string')return;
    if((url.searchParams.get('estante')||'')!==saved.shelfId)return;
    try{sessionStorage.removeItem(KEY);}catch{}
    requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo(Number(saved.x)||0,Number(saved.y)||0)));
  }
  function apply(){
    const params=new URLSearchParams(location.search);
    const shelfReturn=params.get('retornoEstante')==='1';
    const catalogReturn=params.get('retornoCatalogo')==='1';
    document.querySelectorAll('[data-libria-reader-back]').forEach(link=>{
      link.href=backURL();
      link.textContent=shelfReturn?'← Estante':'← Biblioteca';
      link.setAttribute('aria-label',shelfReturn?'Voltar para a estante de origem':'Voltar para a biblioteca');
    });
    restoreShelfPosition();
  }
  window.LibriaReaderReturn={decorate,backURL,restoreShelfPosition};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply,{once:true});
  else apply();
  window.addEventListener('pageshow',event=>{if(event.persisted)restoreShelfPosition();});
})();