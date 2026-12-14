/* Diagnóstico local e somente leitura do LIBRIA-BOOK. Não altera o acervo. */
(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const button=$('runHealthDiagnostics');
  const status=$('healthStatus');
  const results=$('healthResults');
  if(!button||!results)return;
  const formatBytes=value=>{
    const bytes=Math.max(0,Number(value)||0);
    if(bytes<1024)return bytes+' B';
    const units=['KB','MB','GB','TB'];
    let size=bytes/1024,index=0;
    while(size>=1024&&index<units.length-1){size/=1024;index++;}
    return size.toFixed(size>=100?0:1)+' '+units[index];
  };
  const row=(label,state,detail)=>{
    const item=document.createElement('li');
    item.className='health-row health-'+state;
    const indicator=document.createElement('span');
    indicator.className='health-indicator';indicator.setAttribute('aria-hidden','true');
    const copy=document.createElement('span');copy.className='health-copy';
    const title=document.createElement('strong');title.textContent=label;
    const description=document.createElement('small');description.textContent=detail;
    copy.append(title,description);item.append(indicator,copy);results.append(item);
  };
  function countDatabase(){
    return new Promise((resolve,reject)=>{
      if(!window.indexedDB){resolve({available:false,books:0,progress:0});return;}
      let created=false;
      const request=indexedDB.open('aurora-pdf-library');
      request.onupgradeneeded=()=>{
        created=true;
        try{request.transaction.abort();}catch{}
      };
      request.onerror=()=>{
        if(created){resolve({available:true,exists:false,books:0,progress:0});return;}
        reject(request.error||new Error('Não foi possível consultar o IndexedDB.'));
      };
      request.onsuccess=()=>{
        const db=request.result;
        if(!db.objectStoreNames.contains('books')&&!db.objectStoreNames.contains('progress')){
          db.close();resolve({available:true,exists:false,books:0,progress:0});return;
        }
        const stores=['books','progress'].filter(name=>db.objectStoreNames.contains(name));
        const tx=db.transaction(stores,'readonly');
        const output={available:true,exists:true,books:0,progress:0};
        for(const name of stores){
          const count=tx.objectStore(name).count();
          count.onsuccess=()=>{output[name]=Number(count.result)||0;};
          count.onerror=()=>reject(count.error||new Error('Falha ao contar '+name+'.'));
        }
        tx.oncomplete=()=>{db.close();resolve(output);};
        tx.onerror=()=>{db.close();reject(tx.error||new Error('Falha ao consultar o acervo local.'));};
        tx.onabort=()=>{db.close();reject(tx.error||new Error('Consulta do acervo interrompida.'));};
      };
    });
  }
  async function inspectStorage(){
    if(!navigator.storage?.estimate)return null;
    const estimate=await navigator.storage.estimate();
    const usage=Number(estimate.usage)||0,quota=Number(estimate.quota)||0;
    return {usage,quota,available:Math.max(0,quota-usage),percent:quota>0?Math.min(100,usage/quota*100):0};
  }
  async function inspectPwa(){
    const cacheNames=await caches.keys();
    const versions=cacheNames.map(name=>({name,number:Number(name.match(/^libria-v(\d+)$/)?.[1]||0)}))
      .filter(item=>item.number>0).sort((a,b)=>b.number-a.number);
    const cache=versions.length?await caches.open(versions[0].name):null;
    let pageFlipCached=false;
    if(cache){
      const request=new Request(new URL('./vendor/page-flip.browser.js?v=1',location.href));
      pageFlipCached=Boolean(await cache.match(request,{ignoreSearch:true}));
    }
    let pageFlipAvailable=pageFlipCached;
    if(!pageFlipAvailable){
      try{
        const response=await fetch('./vendor/page-flip.browser.js?v=1',{method:'HEAD',cache:'no-store'});
        pageFlipAvailable=response.ok;
      }catch{}
    }
    const registration=await navigator.serviceWorker?.getRegistration?.().catch(()=>null);
    return {
      version:versions[0]?.name||'sem cache LIBRIA',
      controlled:Boolean(navigator.serviceWorker?.controller),
      workerState:registration?.active?.state||'não registrado',
      pageFlipCached,pageFlipAvailable
    };
  }
  function lastBackup(){
    try{
      const saved=JSON.parse(localStorage.getItem('libria-backup-last-export-v1')||'null');
      return saved?.at?{date:new Date(saved.at),size:Number(saved.size)||0}:null;
    }catch{return null;}
  }
  async function run(){
    button.disabled=true;results.replaceChildren();status.textContent='Verificando armazenamento, acervo e cache local…';
    try{
      const [db,storage,pwa]=await Promise.all([countDatabase(),inspectStorage(),inspectPwa()]);
      if(!db.available)row('Banco de livros','warn','IndexedDB não está disponível neste navegador.');
      else if(!db.exists)row('Banco de livros','info','Ainda não há banco local criado neste perfil.');
      else row('Acervo local','ok',db.books+' livro(s) e '+db.progress+' registro(s) de progresso no IndexedDB.');
      if(storage){
        const detail=formatBytes(storage.usage)+' usados de '+formatBytes(storage.quota)+'; '+formatBytes(storage.available)+' disponíveis ('+storage.percent.toFixed(1)+'% utilizado).';
        row('Armazenamento do aparelho',storage.percent>=90?'warn':'ok',detail);
      }else row('Armazenamento do aparelho','info','Este navegador não informa a estimativa de espaço.');
      row('Service Worker',pwa.controlled?'ok':'warn',pwa.controlled?'A página está sob controle do Service Worker.':'A página ainda não está controlada pelo Service Worker; reabra após a instalação.');
      row('Cache PWA',pwa.version==='sem cache LIBRIA'?'warn':'ok',pwa.version+' · estado do worker: '+pwa.workerState+'.');
      row('PageFlip local',pwa.pageFlipCached?'ok':pwa.pageFlipAvailable?'info':'warn',
        pwa.pageFlipCached?'Biblioteca 2.0.7 encontrada no cache offline.':pwa.pageFlipAvailable?'Arquivo local disponível; ainda não aparece no cache ativo.':'Arquivo local indisponível. Atualize o aplicativo com internet.');
      const backup=lastBackup();
      row('Último backup',backup?'ok':'info',backup?'Registrado em '+backup.date.toLocaleString('pt-BR')+' · '+formatBytes(backup.size)+'.':'Nenhum backup criado por esta versão foi registrado neste aparelho.');
      status.textContent='Diagnóstico concluído. A verificação é somente leitura; nenhum livro ou progresso foi alterado.';
    }catch(error){
      status.textContent='Não foi possível concluir o diagnóstico: '+(error?.message||String(error));
      row('Diagnóstico','error',error?.message||String(error));
    }finally{button.disabled=false;}
  }
  button.addEventListener('click',run);
})();
