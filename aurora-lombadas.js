/* Arte da edição em alta resolução na estante e no visor 3D. */
(() => {
  'use strict';
  const hash=value=>Array.from(String(value||'')).reduce((seed,char)=>(Math.imul(seed,31)+char.charCodeAt(0))>>>0,7);
  function luminance(rgb){
    const lin=c=>{const x=c/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;};
    return .2126*lin(rgb[0])+.7152*lin(rgb[1])+.0722*lin(rgb[2]);
  }
  const contrast=(a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
  const lightInk=[255,245,220],darkInk=[38,24,16];
  // A cor da capa é parte da identidade da edição. Não clarear ou escurecer
  // toda a lombada só para alcançar uma razão de contraste fixa.
  function modelFromProfile(profile){
    const light=profile.reduce((sum,row)=>sum+contrast(row,lightInk),0)/profile.length;
    const dark=profile.reduce((sum,row)=>sum+contrast(row,darkInk),0)/profile.length;
    const useDark=dark>light;
    return {rows:profile,ink:useDark?'#261810':'#fff5dc',dark:useDark,origin:'cover'};
  }
  const artCache=new Map(),LIMIT=45;
  function remember(cache,key,value){
    if(cache.size>=LIMIT)cache.delete(cache.keys().next().value);
    cache.set(key,value);return value;
  }
  function fitLegacyTitle(button){
    const node=button.querySelector('.spine-title');
    if(!node)return;
    let font=parseFloat(getComputedStyle(node).fontSize)||11;
    while(font>8.5&&(node.scrollHeight>node.clientHeight+1||node.scrollWidth>node.clientWidth+1)){
      font-=.5;node.style.fontSize=font+'px';
    }
  }
  function isHarryPotter(button,title){
    const raw=[title,button.dataset.rawTitle,button.dataset.title].filter(Boolean).join(' ');
    const normalized=raw.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    return /harry\s*potter/.test(normalized) || /harrypotter/.test(normalized);
  }
  async function renderSpine(button){
    if(button.dataset.lombada)return;
    const cover=button.querySelector('.shelf-book-cover img')?.getAttribute('src')||'';
    if(button.dataset.realSpine==='true'||button.dataset.coverDerived!=='true'||!cover){
      button.dataset.lombada='original';
      fitLegacyTitle(button);
      return;
    }
    const w=button.offsetWidth,h=button.offsetHeight;
    if(w<=8||h<=40)return;
    button.dataset.lombada='pending';
    const titleNode=button.querySelector('.spine-title');
    const title=titleNode?.textContent?.trim()||button.dataset.rawTitle||'';
    const author=button.dataset.author || window.AuroraBookInfo?.find(title)?.author || '';
    const coverSource=button.dataset.coverSource;
    // Resolução suficiente para a lombada em tela, sem renderizar cinco vezes
    // a resolução física de todos os livros no celular.
    const dpr=Math.min(2.5,Math.max(1.25,window.devicePixelRatio||1),2048/h);
    // Piloto exclusivo de Harry Potter: mesma matriz 512×1920 usada pelo
    // acabamento da lombada no livro 3D, mas aplicada como textura 2D na estante.
    // Os demais títulos continuam com a resolução e o tratamento atuais.
    const harryPotter=isHarryPotter(button,title);
    const renderWidth=harryPotter?512:Math.round(w*dpr);
    const renderHeight=harryPotter?1920:Math.round(h*dpr);
    const aspect=w/h;
    const key=JSON.stringify([w,h,dpr,renderWidth,renderHeight,aspect,title,author,coverSource]);
    const stillCurrent=()=>button.isConnected && button.dataset.realSpine!=='true' &&
      button.dataset.coverSource===coverSource && button.querySelector('.shelf-book-cover img')?.getAttribute('src')===cover;
    try{
      let art=artCache.get(key);
      if(art?.cover!==cover){
        const image=new Image();
        image.decoding='async';
        image.crossOrigin='anonymous';
        image.src=cover;
        await image.decode();
        if(!stillCurrent())return;
        const surfaces=window.AuroraEditionSurfaces;
        const canvas=surfaces.spineCanvas(surfaces.sampleProfile(image),{title,author,coverSource},
          renderWidth,renderHeight,aspect,image);
        art=remember(artCache,key,{cover,url:canvas.toDataURL('image/webp',.97)});
      }
      if(!stillCurrent())return;
      if(button.offsetWidth!==w||button.offsetHeight!==h){
        delete button.dataset.lombada;
        schedule();
        return;
      }
      button.style.backgroundImage='url('+JSON.stringify(art.url)+')';
      button.style.backgroundSize='100% 100%';
      button.style.backgroundPosition='center';
      button.dataset.spineCrisp='true';
      if(titleNode){
        titleNode.style.color='transparent';
        titleNode.style.textShadow='none';
        titleNode.style.background='none';
      }
      button.dataset.lombada='1';
    }catch(error){
      if(!stillCurrent())return;
      button.dataset.lombada='photo';
      delete button.dataset.spineCrisp;
      button.style.backgroundImage='url('+JSON.stringify(cover)+')';
      if(titleNode){
        titleNode.style.color='';titleNode.style.background='';titleNode.style.textShadow='';
      }
      fitLegacyTitle(button);
      console.warn('Lombada mantida no estilo anterior:',error);
    }
  }
  const library=document.getElementById('library') || document.getElementById('shelfScene');
  if(!library)return;
  let scheduled=false,running=false;
  const queue=[];
  const queued=new WeakSet();
  const observer=typeof IntersectionObserver==='function'
    ?new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting)continue;
        observer.unobserve(entry.target);
        enqueue(entry.target);
      }
    },{rootMargin:'220px 0px'})
    :null;
  function enqueue(button){
    if(!button||button.dataset.lombada||queued.has(button))return;
    queued.add(button);
    queue.push(button);
    runQueue();
  }
  function runQueue(){
    if(running||!queue.length)return;
    running=true;
    const next=async()=>{
      const button=queue.shift();
      try{if(button?.isConnected)await renderSpine(button);}
      finally{
        if(button)queued.delete(button);
        running=false;
        if(button?.isConnected&&!button.dataset.lombada&&button.offsetWidth>8&&button.offsetHeight>40)observeBook(button);
        if(queue.length)runQueue();
      }
    };
    if(typeof requestIdleCallback==='function')requestIdleCallback(()=>{void next();},{timeout:900});
    else requestAnimationFrame(()=>{void next();});
  }
  function observeBook(button){
    if(!button||button.dataset.lombada||queued.has(button))return;
    if(observer)observer.observe(button);
    else enqueue(button);
  }
  // A chamada externa também entra na fila; nunca cria várias texturas grandes
  // em paralelo durante a montagem de uma estante.
  function enhance(button){observeBook(button);return Promise.resolve();}
  function processAll(){
    for(const button of library.querySelectorAll('.book-spine:not([data-lombada])'))observeBook(button);
  }
  function schedule(){
    if(scheduled)return;
    scheduled=true;
    requestAnimationFrame(()=>{scheduled=false;processAll();});
  }
  new MutationObserver(schedule).observe(library,{childList:true,subtree:true});
  new MutationObserver(records=>{
    for(const record of records){
      const button=record.target.closest?.('.book-spine');
      if(button){
        delete button.dataset.lombada;
        delete button.dataset.spineCrisp;
      }
    }
    schedule();
  }).observe(library,{attributes:true,subtree:true,attributeFilter:['src','data-cover-derived','data-cover-source','data-real-spine']});
  document.addEventListener('aurora:shelves-drawn',schedule);
  document.addEventListener('aurora:library-data',schedule);
  window.addEventListener('resize',()=>{
    for(const button of library.querySelectorAll('.book-spine[data-spine-crisp]')){
      delete button.dataset.lombada;delete button.dataset.spineCrisp;
    }
    schedule();
  });
  window.AuroraLombadas={enhance,processAll,isHarryPotter,hash,luminance,contrast,sampleProfile:window.AuroraEditionSurfaces.sampleProfile,modelFromProfile};
  schedule();
})();