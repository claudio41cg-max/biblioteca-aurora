/* Navegação de retorno ao contexto de origem dos leitores LIBRIA-BOOK. */
(() => {
  'use strict';
  const KEY='libria-reader-origin-shelf-v1';
  const currentURL=()=>new URL(location.href);
  function currentShelf(){
    const url=currentURL();
    if(url.searchParams.get('estantes')!=='1')return null;
    return {shelfId:url.searchParams.get('estante')||'',x:Number(window.scrollX)||0,y:Number(window.scrollY)||0,savedAt:Date.now()};
  }
  function decorate(target){
    const origin=currentShelf();
    if(!origin)return String(target);
    const url=new URL(String(target),location.href);
    if(url.origin!==location.origin)return String(target);
    try{sessionStorage.setItem(KEY,JSON.stringify(origin));}catch{}
    url.searchParams.set('retornoEstante','1');
    if(origin.shelfId)url.searchParams.set('estanteOrigem',origin.shelfId);
    else url.searchParams.delete('estanteOrigem');
    return url.href;
  }
  function backURL(){
    const params=new URLSearchParams(location.search);
    if(params.get('retornoEstante')!=='1')return './index.html?v=138';
    const target=new URL('./index.html',location.href);
    target.searchParams.set('v','138');
    target.searchParams.set('estantes','1');
    const shelfId=params.get('estanteOrigem');
    if(shelfId)target.searchParams.set('estante',shelfId);
    else target.searchParams.delete('estante');
    return target.href;
  }
  function restoreShelfPosition(){
    const url=currentURL();
    if(url.pathname.split('/').pop()!=='index.html'||url.searchParams.get('estantes')!=='1')return;
    let saved=null;
    try{saved=JSON.parse(sessionStorage.getItem(KEY)||'null');}catch{}
    if(!saved||typeof saved.shelfId!=='string')return;
    if((url.searchParams.get('estante')||'')!==saved.shelfId)return;
    try{sessionStorage.removeItem(KEY);}catch{}
    requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo(Number(saved.x)||0,Number(saved.y)||0)));
  }
  function apply(){
    if(new URLSearchParams(location.search).get('retornoEstante')==='1')
      document.querySelectorAll('[data-libria-reader-back]').forEach(link=>{link.href=backURL();});
    restoreShelfPosition();
  }
  window.LibriaReaderReturn={decorate,backURL,restoreShelfPosition};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply,{once:true});
  else apply();
  window.addEventListener('pageshow',event=>{if(event.persisted)restoreShelfPosition();});
})();
