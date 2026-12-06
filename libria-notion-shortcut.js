/* Abre o catálogo Notion diretamente a partir da biblioteca LIBRIA.
   O link é guardado por aparelho pela página de convite; nunca é enviado ao GitHub. */
(()=>{
  'use strict';
  const KEY='aurora-private-notion-link-v1';
  const validate=value=>{
    const url=new URL(String(value||'').trim());
    const host=url.hostname.toLowerCase();
    const allowed=host==='notion.so'||host==='notion.com'||
      host.endsWith('.notion.so')||host.endsWith('.notion.com')||
      host.endsWith('.notion.site');
    if(url.protocol!=='https:'||url.username||url.password||!allowed)
      throw new Error('Informe um endereço HTTPS válido do Notion.');
    return url.href;
  };
  const openNotion=event=>{
    event.preventDefault();
    let value='';
    try{value=localStorage.getItem(KEY)||'';}catch{}
    if(!value){
      value=window.prompt('Cole o endereço do seu catálogo do Notion para conectar ao LIBRIA:')||'';
      if(!value.trim())return;
      try{
        value=validate(value);
        localStorage.setItem(KEY,value);
      }catch(error){
        window.alert(error.message||'Não foi possível conectar esse endereço do Notion.');
        return;
      }
    }else{
      try{value=validate(value);}catch{
        try{localStorage.removeItem(KEY);}catch{}
        window.alert('O endereço salvo do Notion não é válido. Toque novamente e conecte o catálogo.');
        return;
      }
    }
    const link=document.createElement('a');
    link.href=value;
    link.target='_blank';
    link.rel='noopener noreferrer';
    link.style.display='none';
    document.body.append(link);
    link.click();
    link.remove();
  };
  document.querySelectorAll('[data-libria-notion]').forEach(link=>{
    link.addEventListener('click',openNotion);
  });
})();
