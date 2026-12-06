/* Link único de instalação do LIBRIA com o catálogo Notion já conectado.
   O endereço viaja apenas no fragmento (#), não é enviado ao servidor.
   Ao abrir este link no navegador, o catálogo fica salvo neste aparelho.
   Depois, a instalação PWA usa a mesma origem e mantém a configuração local. */
(()=>{
  'use strict';
  const params=new URLSearchParams(location.hash.slice(1));
  const incoming=params.get('notion');
  if(!incoming)return;
  const KEY='aurora-private-notion-link-v1';
  try{
    const url=new URL(incoming);
    const host=url.hostname.toLowerCase();
    const validHost=host==='notion.so'||host==='notion.com'||
      host.endsWith('.notion.so')||host.endsWith('.notion.com')||
      host.endsWith('.notion.site');
    if(url.protocol!=='https:'||url.username||url.password||!validHost){
      throw new Error('O link de convite não contém um endereço válido do Notion.');
    }
    localStorage.setItem(KEY,url.href);
    history.replaceState(null,'',location.pathname+location.search);
    window.dispatchEvent(new CustomEvent('libria:notion-connected',{detail:{source:'invite-link'}}));
  }catch(error){
    console.warn('LIBRIA: não foi possível conectar o catálogo recebido pelo link.',error);
    history.replaceState(null,'',location.pathname+location.search);
  }
})();
