/* Um único volume WebGL acompanha todo o voo até o visor; não há navegação
   entre a estante e a inspeção. O leitor PDF permanece no arquivo existente. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const showcase=$('auroraShowcase');
  const scene=$('scene');
  const cssBook=$('book3d');
  const cover=$('cover3d');
  if(!showcase||!scene||!cssBook||!cover)return;
  const categoryIds=()=> {
    const entries=window.AuroraShelf?.categories?.length
      ?window.AuroraShelf.categories
      :window.LibriaGenres?.list()||[];
    return entries.map(item=>typeof item==='string'?item:item?.id).filter(Boolean);
  };
  let active=null;
  const actions=window.AuroraBookActions;
  const actionPanel=actions?.mount(showcase,()=>{
    if(!active?.finished||showcase.classList.contains('aurora-lab-demo'))return null;
    const {book,button,sourceButton}=active,source=book.format;
    return {session:active,source,id:source==='online'?sourceButton.dataset.bookId:book.id,title:sourceButton.dataset.rawTitle||book.name||book.title,key:actions.keyFor(sourceButton),personal:button.dataset.personalBookKey||''};
  },{
    cancelDrag:()=>{drag=null;},
    removePersonal:book=>window.AuroraEstanteExemplares.removeBook(book.personal,{animate:false}),
    done:(scope,book)=>{
      if(scope==='app'){
        if(active===book.session)close(true);
        history.replaceState(null,'',location.href);
        location.reload();
      }else if(active===book.session)close();
    }
  });
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
  const niceTitle=title=>window.AuroraTitles?.display(title)||String(title||'Livro sem título');
  const formatName={pdf:'PDF',epub:'EPUB',txt:'TXT',audio:'Audiolivro',online:'Leitura on-line',demo:'Demonstração'};
  const changeCoverButton=$('auroraShowChangeCover');
  const restoreOriginalButton=$('auroraShowRestoreOriginalArt');
  const coverFileInput=$('auroraShowCoverFile');
  const coverDialog=$('auroraShowCoverDialog');
  const coverPreview=$('auroraShowCoverPreview');
  const coverInfo=$('auroraShowCoverInfo');
  const coverLayoutSelect=$('auroraShowCoverLayout');
  const coverWrapAdjustments=$('auroraWrapAdjustments');
  const coverWrapLeftFold=$('auroraWrapLeftFold');
  const coverWrapRightFold=$('auroraWrapRightFold');
  const coverWrapLeftValue=$('auroraWrapLeftValue');
  const coverWrapRightValue=$('auroraWrapRightValue');
  const coverPreviewWrap=$('auroraCoverPreviewWrap');
  const coverApplyButton=$('auroraShowCoverApply');
  const coverStatus=$('auroraShowCoverStatus');
  let pendingCoverData='',pendingCoverRatio=.72,pendingCoverFaces=null,pendingCoverLayout='front',coverAnalysisToken=0,pendingWrapDefaultsFor='';
  const coverableFormats=new Set(['pdf','epub','audio']);
  function hasOriginalEditionArt(art){return Boolean(art&&(art.cover||art.back||art.spine));}
  function updateWrapGuides(){
    const left=Number(coverWrapLeftFold?.value)||45,right=Number(coverWrapRightFold?.value)||55;
    if(coverWrapLeftValue)coverWrapLeftValue.textContent=left.toFixed(1).replace('.0','')+'%';
    if(coverWrapRightValue)coverWrapRightValue.textContent=right.toFixed(1).replace('.0','')+'%';
    coverPreviewWrap?.style.setProperty('--wrap-left',left+'%');
    coverPreviewWrap?.style.setProperty('--wrap-right',right+'%');
  }
  function setWrapDefaults(imageRatio){
    if(pendingWrapDefaultsFor===pendingCoverData)return;
    const spineFraction=Math.min(.16,Math.max(.07,.195/Math.max(.8,imageRatio)));
    const left=(1-spineFraction)*50,right=(1+spineFraction)*50;
    if(coverWrapLeftFold)coverWrapLeftFold.value=String(Math.max(35,Math.min(49,left)));
    if(coverWrapRightFold)coverWrapRightFold.value=String(Math.max(51,Math.min(65,right)));
    pendingWrapDefaultsFor=pendingCoverData;
    updateWrapGuides();
  }
  function resetPendingCover(){
    coverAnalysisToken++;
    pendingCoverData='';pendingCoverRatio=.72;pendingCoverFaces=null;pendingCoverLayout='front';pendingWrapDefaultsFor='';
    if(coverFileInput)coverFileInput.value='';
    if(coverApplyButton)coverApplyButton.disabled=true;
    if(coverWrapAdjustments)coverWrapAdjustments.hidden=true;
    if(coverDialog)coverDialog.dataset.wrap='false';
  }
  async function analyzePendingCover(){
    const token=++coverAnalysisToken,data=pendingCoverData;
    if(!data){if(coverApplyButton)coverApplyButton.disabled=true;return;}
    if(coverApplyButton)coverApplyButton.disabled=true;
    pendingCoverFaces=null;pendingCoverLayout='';
    try{
      const image=await window.AuroraEditionArt.decode(data);
      if(token!==coverAnalysisToken)return;
      const imageRatio=image.naturalWidth&&image.naturalHeight?image.naturalWidth/image.naturalHeight:.72;
      const mode=coverLayoutSelect?.value||'auto';
      setWrapDefaults(imageRatio);
      const manualWrap=mode==='wrap';
      if(coverWrapAdjustments)coverWrapAdjustments.hidden=!manualWrap;
      if(coverDialog)coverDialog.dataset.wrap=manualWrap?'true':'false';
      updateWrapGuides();
      if(mode==='front'){
        pendingCoverRatio=imageRatio;pendingCoverLayout='front';
        coverInfo.textContent='Modo capa frontal: a imagem inteira será usada somente na frente. As faces existentes da edição serão preservadas.';
        if(coverApplyButton)coverApplyButton.disabled=false;
        return;
      }
      if(mode==='auto'&&imageRatio<1.18){
        pendingCoverRatio=imageRatio;pendingCoverLayout='front';
        coverInfo.textContent='Imagem vertical reconhecida como capa frontal. Para uma arte aberta, escolha “Capa completa”.';
        if(coverApplyButton)coverApplyButton.disabled=false;
        return;
      }
      let faces={};
      if(manualWrap){
        faces=await window.AuroraEditionArt.splitWrapAt(
          data,(Number(coverWrapLeftFold?.value)||45)/100,(Number(coverWrapRightFold?.value)||55)/100,false
        );
      }else{
        faces=await window.AuroraEditionArt.splitWrap(data,0,false);
        // Fallback para artes panorâmicas com três painéis sem dobras detectáveis.
        // A proporção reserva uma lombada central e duas capas de largura equivalente.
        if((!faces?.cover||!faces?.back||!faces?.spine)&&mode==='auto'&&imageRatio>=1.25){
          const left=(Number(coverWrapLeftFold?.value)||43.5)/100;
          const right=(Number(coverWrapRightFold?.value)||56.5)/100;
          faces=await window.AuroraEditionArt.splitWrapAt(data,left,right,false);
        }
      }
      if(token!==coverAnalysisToken)return;
      if(faces?.cover&&faces?.back&&faces?.spine&&Number(faces.spineAspect)>0){
        pendingCoverFaces=faces;pendingCoverLayout='wrap';pendingCoverRatio=Number(faces.ratio)||imageRatio;
        coverInfo.textContent=manualWrap
          ?'Divisões prontas: esquerda = contracapa; centro = lombada; direita = capa frontal. Confira as linhas na imagem antes de aplicar.'
          :'Capa completa reconhecida: esquerda = contracapa; centro = lombada; direita = capa frontal.';
        if(coverApplyButton)coverApplyButton.disabled=false;
        return;
      }
      pendingCoverRatio=imageRatio;
      coverInfo.textContent=manualWrap
        ?'As linhas ainda não delimitam três faces válidas. Ajuste as duas divisões até a lombada ficar entre elas.'
        :'Não foi possível confirmar as três divisões automaticamente. Escolha “Capa completa” para posicionar as duas linhas manualmente.';
    }catch(error){
      if(token!==coverAnalysisToken)return;
      coverInfo.textContent='Não foi possível analisar a imagem: '+(error?.message||String(error));
    }
  }
  coverLayoutSelect?.addEventListener('change',()=>{void analyzePendingCover();});
  [coverWrapLeftFold,coverWrapRightFold].forEach(input=>{
    input?.addEventListener('input',()=>{
      coverAnalysisToken++;
      updateWrapGuides();
      pendingCoverFaces=null;pendingCoverLayout='';
      if(coverApplyButton)coverApplyButton.disabled=true;
    });
    input?.addEventListener('change',()=>{void analyzePendingCover();});
  });
  function closeCoverDialog(){
    if(coverDialog?.open){
      if(typeof coverDialog.close==='function')coverDialog.close();
      else coverDialog.removeAttribute('open');
    }
    resetPendingCover();
  }
  function showBookDetails(session){
    if(!session)return;
    const book=session.book;
    const known=window.AuroraBookInfo?.find(book.title||book.name);
    $('auroraShowTitle').textContent=niceTitle(known?.title||book.title||book.name);
    $('auroraShowAuthor').textContent='por '+(known?.author||book.author||'Autor não informado');
    $('auroraDescriptionAuthor').textContent=known?.author||book.author||'Não informado';
    $('auroraDescriptionOrigin').textContent=known?.country||book.country||'Não informada';
    $('auroraDescriptionYear').textContent=known?.year||book.year||'Não informado';
    const total=Math.max(0,Number(book.total)||0);
    const pages=book.format==='pdf'
      ?total?total+' páginas nesta edição':'Não identificadas'
      :book.format==='epub'
        ?(known?.referencePages?known.referencePages+' páginas na edição impressa de referência; ':'')+
          'paginação ajustável'+(total?' ('+total+' partes no arquivo)':'')
        :book.format==='txt'?total?'Cerca de '+total+' páginas digitais':'Paginação ajustável'
        :'Não informadas';
    $('auroraDescriptionPages').textContent=pages;
    $('auroraDescriptionFormat').textContent=formatName[book.format]||String(book.format||'Não identificado').toUpperCase();
    const description=String(known?.description||book.description||'').trim();
    $('auroraDescriptionStory').textContent=description||'Esta edição não contém uma sinopse. Abra a descrição para consultar um trecho inicial, quando o formato permitir.';
    session.needsExcerpt=!description;
  }
  async function supplyInitialExcerpt(session){
    if(!session?.needsExcerpt||session.excerptRequested)return;
    session.excerptRequested=true;
    const book=session.book;
    let source='';
    try{
      if(book.format==='txt'){
        const texts=JSON.parse(localStorage.getItem('aurora-books')||'{}');
        source=texts[book.name]||texts[book.title]||'';
      }else if(book.format==='epub'&&window.AuroraFormats){
        const record=await window.AuroraFormats.readRecord('books',book.id);
        if(record?.data){
          const epub=await window.AuroraFormats.openEpub(record.data,{withArt:false});
          for(let i=0;i<Math.min(epub.spine.length,7);i++){
            const blocks=await window.AuroraFormats.epubChapterContent(epub,i);
            source=blocks.filter(item=>item.type==='text').map(item=>item.text).join(' ').trim();
            if(source.length>170)break;
          }
        }
      }
      if(active!==session)return;
      source=source.replace(/\s+/g,' ').trim();
      if(source.length>100){
        const short=source.slice(0,370);
        const end=short.search(/[.!?…](?:\s|$)/);
        $('auroraDescriptionStory').textContent='Trecho inicial do arquivo (não é sinopse): '+
          (end>90?short.slice(0,end+1):short.replace(/\s+\S*$/,'')+'…');
      }else $('auroraDescriptionStory').textContent='Esta edição não contém uma sinopse. Não há dados suficientes para apresentar a história com segurança.';
    }catch(error){
      if(active===session){
        console.warn('Prévia da descrição indisponível:',error);
        $('auroraDescriptionStory').textContent='Esta edição não contém uma sinopse. Você pode abrir o livro para conhecer a história.';
      }
    }
  }
  const readerURL=book=>book.format==='online'
    ?(/^(\.\/)?ler-online\.html\?/.test(book.readerURL||'')?book.readerURL:'./explorar-livros.html')
    :book.format==='txt'
    ?'./ler-epub.html?txt='+encodeURIComponent(book.name||book.title)+'&v=8'
    :book.format==='epub'
    ?'./ler-epub.html?livro='+encodeURIComponent(book.id)+'&v=8'
    :book.format==='audio'?'./ouvir-livro.html?livro='+encodeURIComponent(book.id)+'&v=2'
    :'./meus-livros.html?livro='+encodeURIComponent(book.id)+'&open=1&v=34';
  const editionURL=book=>['epub','txt','audio','online'].includes(book.format)?readerURL(book):'./meus-livros.html?livro='+encodeURIComponent(book.id)+'&v=34';
  const withShelfReturn=url=>window.LibriaReaderReturn?.decorate(url)||url;
  let fallbackPose={x:-.09,y:.28};

  function setPose(x,y){
    if(scene.classList.contains('three-ready') && !scene.classList.contains('aurora-force-css') && window.Aurora3D?.setPose)
      window.Aurora3D.setPose(x,y);
    else{
      fallbackPose={x,y};
      cssBook.style.transform=`rotateX(${x}rad) rotateY(${y}rad)`;
    }
  }
  function close(fromHistory=false){
    const session=active;
    if(!session)return;
    actionPanel?.stop();
    actionPanel?.closeMenu();
    active=null;
    window.dispatchEvent(new Event('aurora:book-closed'));
    clearTimeout(session.fallback);
    session.motion?.cancel();
    if(session.frame)cancelAnimationFrame(session.frame);
    scene.style.transform='';
    scene.style.opacity='';
    scene.classList.remove('aurora-force-css');
    showcase.classList.remove('arriving','preparing','settled');
    showcase.hidden=true;
    session.button.style.visibility='';
    document.body.classList.remove('aurora-showcase-open');
    window.__auroraSelectedBook=null;
    if(changeCoverButton)changeCoverButton.hidden=true;
    if(restoreOriginalButton)restoreOriginalButton.hidden=true;
    const coverTools=showcase.querySelector('.aurora-cover-tools');
    if(coverTools)coverTools.hidden=true;
    if(coverStatus)coverStatus.textContent='';
    closeCoverDialog();
    if(!fromHistory && history.state?.auroraViewerId===session.book.id)history.back();
    (session.catalogFocus?.isConnected?session.catalogFocus:session.button).focus({preventScroll:true});
  }

  function enterReader(){
    const session=active;
    if(!session?.finished||actionPanel?.isBusy()||actionPanel?.isOpen())return;
    if(typeof session.book.openReader==='function'){
      const action=session.book.openReader;
      close();
      action();
      return;
    }
    location.href=withShelfReturn(readerURL(session.book));
  }

  function finishFlight(session){
    if(active!==session)return;
    scene.style.transform='';
    session.motion?.cancel();
    session.motion=null;
    setPose(-.09,.28);
    showcase.classList.add('settled');
    session.finished=true;
    actionPanel?.refresh();
    // O mesmo renderer continua na tela, agora livre para girar com o dedo.
  }

  function beginFlight(session){
    if(active!==session || session.started)return;
    session.started=true;
    clearTimeout(session.fallback);
    requestAnimationFrame(()=>{
      if(active!==session)return;
      const bounds=scene.getBoundingClientRect();
      const origin=session.origin;
      const dx=origin.left+origin.width/2-(bounds.left+bounds.width/2);
      const dy=origin.top+origin.height/2-(bounds.top+bounds.height/2);
      const scale=clamp(origin.height/(bounds.height*.75),.29,.72);
      const first=`translate3d(${dx}px,${dy}px,0) scale(${scale})`;
      scene.style.transform=first;
      setPose(-.04,1.34);
      session.button.style.visibility='hidden';
      document.body.classList.add('aurora-showcase-open');
      showcase.classList.add('arriving');
      const reduced=window.matchMedia?.('(prefers-reduced-motion:reduce)').matches;
      if(reduced||!scene.animate){finishFlight(session);return;}
      const duration=1080;
      session.motion=scene.animate([
        {transform:first,offset:0},
        {transform:`translate3d(${dx*.80}px,${dy*.77-24}px,0) scale(${scale*1.10})`,offset:.24},
        {transform:`translate3d(${dx*.24}px,${dy*.23-20}px,0) scale(.88)`,offset:.76},
        {transform:'translate3d(0,0,0) scale(1)',offset:1}
      ],{duration,fill:'forwards',easing:'cubic-bezier(.28,.05,.18,1)'});
      const start=performance.now();
      function turn(now){
        if(active!==session)return;
        const t=clamp((now-start)/duration,0,1);
        const eased=t*t*(3-2*t);
        setPose(-.04-.05*eased,1.34+( .28-1.34)*eased);
        if(t<1)session.frame=requestAnimationFrame(turn);
      }
      session.frame=requestAnimationFrame(turn);
      session.motion.finished.then(()=>finishFlight(session)).catch(()=>{});
    });
  }

  function open(button,book){
    if(active)return;
    const sourceButton=button;
    button=window.AuroraEstanteExemplares?.originFor(button)||button;
    const catalogOrigin=sourceButton.__auroraCatalogOrigin;delete sourceButton.__auroraCatalogOrigin;
    const catalogFocus=sourceButton.__auroraCatalogFocus;delete sourceButton.__auroraCatalogFocus;
    // Toda edição adicionada passa pelo mesmo visor, mesmo quando não traz capa.
    if(book&&!book.cover&&window.AuroraFormats?.createDigitalCover){
      book.cover=window.AuroraFormats.createDigitalCover(window.AuroraTitles?.display(book.title||book.name)||book.title||book.name,book.author,book.format);
      book.coverSource='generated';
    }
    if(!book?.cover){location.href=withShelfReturn(editionURL(book));return;}
    const origin=button.getBoundingClientRect();
    const session={button,sourceButton,book,catalogFocus,origin:catalogOrigin||(origin.width&&origin.height?origin:{left:innerWidth/2-30,top:innerHeight/2-60,width:60,height:120}),started:false,finished:false};
    active=session;
    if(changeCoverButton)changeCoverButton.hidden=!coverableFormats.has(book.format)||book.id==null;
    if(restoreOriginalButton)restoreOriginalButton.hidden=!hasOriginalEditionArt(book.originalEditionArt);
    const coverTools=showcase.querySelector('.aurora-cover-tools');
    if(coverTools)coverTools.hidden=Boolean(changeCoverButton?.hidden&&restoreOriginalButton?.hidden);
    if(coverStatus)coverStatus.textContent='';
    showcase.hidden=false;
    showcase.classList.remove('arriving','settled');
    showcase.classList.add('preparing');
    scene.style.transform='';
    scene.classList.remove('three-ready');
    scene.classList.remove('aurora-force-css');
    scene.classList.add('cover-loading');
    const displayTitle=niceTitle(window.AuroraBookInfo?.find(book.title||book.name)?.title||book.title||book.name);
    showBookDetails(session);
    $('auroraShowCategoryStatus').textContent='';
    const availableCategories=categoryIds();
    $('auroraShowCategory').value=availableCategories.includes(book.category)
      ?book.category
      :(availableCategories.includes('ficcao')?'ficcao':availableCategories[0]||'');
    $('auroraShowCategory').disabled=book.format==='demo';
    // A sinopse já fica visível ao pegar o livro; pode ser recolhida ao toque.
    $('auroraShowDescription').open=true;
    showcase.scrollTop=0;
    const ratio=clamp(Number(book.ratio)||.72,.59,.84);
    cssBook.style.setProperty('--book-ratio',String(ratio));
    const halfDepth=clamp(23+(Number(book.total)||180)/70,22,41);
    cssBook.style.setProperty('--half-depth',halfDepth+'px');
    cssBook.style.setProperty('--depth',(halfDepth*2)+'px');
    cssBook.style.width='min('+(65*ratio/.72).toFixed(1)+'vw,'+Math.round(326*ratio/.72)+'px)';
    if(book.spine&&book.spineAspect){
      const depth=clamp(cssBook.offsetHeight*book.spineAspect,8,140);
      cssBook.style.setProperty('--half-depth',depth/2+'px');
      cssBook.style.setProperty('--depth',depth+'px');
    }
    const backNode=cssBook.querySelector('.volume-back');
    backNode.style.backgroundImage=book.back?'url('+JSON.stringify(book.back)+')':'';
    // Contracapa e lombada são recortes de face, não miniaturas dentro da face.
    // Preencher 100% evita a moldura marrom criada pelo antigo background-size:contain.
    backNode.style.backgroundSize='100% 100%';
    const spineImage=book.spine||'';
    const spineNode=cssBook.querySelector('.volume-spine');
    spineNode.style.backgroundImage=spineImage?'url('+JSON.stringify(spineImage)+')':'';
    spineNode.style.backgroundSize=spineImage?'100% 100%':'';
    // A textura usada no primeiro quadro é a mesma que seguirá no modelo WebGL.
    window.__auroraSelectedBook={id:book.id,name:book.name||book.title,
      title:displayTitle,author:book.author,description:book.description,
      format:book.format,cover:book.cover,coverSource:book.coverSource,back:book.back,spine:spineImage,spineAspect:book.spineAspect,artLayout:book.artLayout||'front',ratio,total:book.total};
    cover.alt=(book.coverSource==='generated'?'Capa ilustrativa de ':'Capa da edição ')+displayTitle;
    cover.src=book.cover;
    window.dispatchEvent(new CustomEvent('aurora:book-selected',{detail:window.__auroraSelectedBook}));
    if(cover.complete&&cover.naturalWidth)scene.classList.remove('cover-loading');
    // Se WebGL não inicializar neste aparelho, o volume CSS tem seis faces 3D.
    session.fallback=setTimeout(()=>{
      if(active!==session||session.started)return;
      if(!cover.naturalWidth&&window.AuroraFormats?.createDigitalCover){
        book.cover=window.AuroraFormats.createDigitalCover(displayTitle,book.author,book.format);
        book.coverSource='generated';
        cover.alt='Capa ilustrativa de '+displayTitle;
        cover.src=book.cover;
        window.__auroraSelectedBook.cover=book.cover;
        window.__auroraSelectedBook.coverSource=book.coverSource;
      }
      scene.classList.remove('cover-loading');
      scene.classList.add('aurora-force-css');
      beginFlight(session);
    },2300);
    try{history.pushState({auroraViewerId:book.id},'',location.href);}catch{}
  }

  changeCoverButton?.addEventListener('click',()=>{
    if(!active||!coverableFormats.has(active.book.format)||active.coverSaving)return;
    coverFileInput?.click();
  });
  coverFileInput?.addEventListener('change',async event=>{
    const file=event.target.files?.[0];
    if(!file||!active)return;
    try{
      const extension=String(file.name||'').split('.').pop().toLowerCase();
      const accepted=/^image\/(jpeg|png|webp)$/i.test(file.type||'')||['jpg','jpeg','png','webp'].includes(extension);
      if(!accepted)throw new Error('Escolha uma imagem JPG, PNG ou WebP.');
      if(file.size>15*1024*1024)throw new Error('A imagem deve ter até 15 MB.');
      if(!window.AuroraFormats?.blobToData||!window.AuroraEditionArt?.decode)
        throw new Error('O módulo de imagens ainda está carregando. Feche e abra o livro novamente.');
      pendingCoverData=await window.AuroraFormats.blobToData(file);
      pendingCoverFaces=null;pendingCoverLayout='';pendingWrapDefaultsFor='';
      coverPreview.src=pendingCoverData;
      coverPreview.alt='Prévia da nova arte de capa: '+file.name;
      coverInfo.textContent='Analisando a imagem para identificar capa frontal ou capa completa…';
      if(coverDialog?.showModal)coverDialog.showModal();
      else coverDialog?.setAttribute('open','');
      await analyzePendingCover();
    }catch(error){
      resetPendingCover();
      if(coverStatus)coverStatus.textContent='Não foi possível preparar a capa: '+(error?.message||String(error));
    }
  });
  $('auroraShowCoverCancel')?.addEventListener('click',closeCoverDialog);
  coverDialog?.addEventListener('cancel',resetPendingCover);
  coverApplyButton?.addEventListener('click',async()=>{
    const session=active,data=pendingCoverData,ratio=pendingCoverRatio,faces=pendingCoverFaces,layout=pendingCoverLayout;
    if(!session||!data||session.coverSaving||!layout||coverApplyButton.disabled)return;
    const frontCover=faces?.cover||data;
    session.coverSaving=true;
    coverApplyButton.disabled=true;
    try{
      const formats=window.AuroraFormats;
      const id=session.book.id,expectedFormat=session.book.format;
      const stored=await formats.readRecord('books',id);
      if(!stored||stored.format!==expectedFormat||!coverableFormats.has(stored.format))
        throw new Error('Não foi possível localizar este livro no acervo do aparelho.');
      const updated=await formats.updateBookArt(id,current=>{
        if(current.format!==expectedFormat)return;
        const previousLayout=current.artLayout;
        // Preserva uma cópia das faces da edição antes da primeira personalização.
        // A cópia permite voltar à arte original sem reimportar o arquivo.
        if(!current.originalEditionArt&&!current.customCover&&current.coverSource!=='custom'){
          current.originalEditionArt={
            cover:current.cover||'',coverSource:current.coverSource||'original',
            back:current.back||'',spine:current.spine||'',spineAspect:Number(current.spineAspect)||0,
            ratio:Number(current.ratio)||.72,artLayout:current.artLayout||'front'
          };
        }
        current.cover=frontCover;
        current.coverSource='custom';
        current.customCover=true;
        current.ratio=ratio;
        current.artLayout=layout;
        if(faces){
          current.back=faces.back;
          current.spine=faces.spine;
          current.spineAspect=faces.spineAspect;
          current.spineCheckedVersion=1;
          current.backChecked=true;
        }else if(previousLayout==='wrap'){
          current.back='';
          current.spine='';
          delete current.spineAspect;
          current.spineCheckedVersion=0;
          current.backChecked=false;
        }
        current.coverCheckedVersion=current.format==='pdf'?54:52;
        current.editionArtVersion=2;
      });
      if(!updated||updated.cover!==frontCover||updated.coverSource!=='custom'||
        (faces&&(updated.back!==faces.back||updated.spine!==faces.spine)))
        throw new Error('O livro mudou durante a operação. Nenhuma outra informação foi alterada.');
      Object.assign(session.book,{
        cover:updated.cover,coverSource:'custom',customCover:true,
        back:updated.back||'',spine:updated.spine||'',spineAspect:updated.spineAspect,
        artLayout:updated.artLayout||layout,spineCheckedVersion:updated.spineCheckedVersion,
        backChecked:updated.backChecked,ratio:updated.ratio,
        coverCheckedVersion:updated.coverCheckedVersion,editionArtVersion:updated.editionArtVersion,
        originalEditionArt:updated.originalEditionArt
      });
      if(restoreOriginalButton)restoreOriginalButton.hidden=!hasOriginalEditionArt(updated.originalEditionArt);
      window.__auroraSelectedBook={
        ...(window.__auroraSelectedBook||{}),
        id:String(updated.id),cover:updated.cover,coverSource:'custom',ratio:updated.ratio,
        back:updated.back||'',spine:updated.spine||'',spineAspect:updated.spineAspect,
        artLayout:updated.artLayout||layout
      };
      cover.alt='Capa personalizada de '+niceTitle(session.book.title||session.book.name);
      scene.classList.add('cover-loading');
      cover.src=updated.cover;
      document.dispatchEvent(new CustomEvent('aurora:book-cover-changed',{
        detail:{id:String(updated.id),cover:updated.cover,coverSource:'custom',ratio:updated.ratio,
          back:updated.back||'',spine:updated.spine||'',spineAspect:updated.spineAspect,
          artLayout:updated.artLayout||layout}
      }));
      window.dispatchEvent(new CustomEvent('aurora:book-selected',{detail:window.__auroraSelectedBook}));
      closeCoverDialog();
      if(coverStatus)coverStatus.textContent=faces
        ?'Capa completa aplicada: contracapa, lombada e frente foram salvas separadamente. O arquivo original e o progresso foram preservados.'
        :'Capa frontal atualizada. As faces existentes da edição e o progresso de leitura foram preservados.';
    }catch(error){
      coverApplyButton.disabled=false;
      if(coverStatus)coverStatus.textContent='Não foi possível aplicar a capa: '+(error?.message||String(error));
    }finally{
      if(active===session)session.coverSaving=false;
    }
  });
  restoreOriginalButton?.addEventListener('click',async()=>{
    const session=active;
    if(!session||session.coverSaving||!hasOriginalEditionArt(session.book.originalEditionArt))return;
    session.coverSaving=true;restoreOriginalButton.disabled=true;
    try{
      const formats=window.AuroraFormats,id=session.book.id,expectedFormat=session.book.format;
      const updated=await formats.updateBookArt(id,current=>{
        if(current.format!==expectedFormat||!current.originalEditionArt)return;
        const original=current.originalEditionArt;
        if(original.cover){current.cover=original.cover;current.coverSource=original.coverSource||'original';}
        if(original.back!==undefined)current.back=original.back||'';
        if(original.spine!==undefined)current.spine=original.spine||'';
        if(original.spineAspect!==undefined)current.spineAspect=original.spineAspect;
        if(original.ratio)current.ratio=original.ratio;
        current.artLayout=original.artLayout||'front';
        current.customCover=!original.cover&&current.coverSource==='custom';
        current.coverCheckedVersion=current.format==='pdf'?55:current.format==='epub'?54:52;
        current.editionArtVersion=1;
      });
      if(!updated)throw new Error('Não foi possível recuperar a arte original deste exemplar.');
      Object.assign(session.book,{cover:updated.cover,coverSource:updated.coverSource,back:updated.back||'',spine:updated.spine||'',spineAspect:updated.spineAspect,ratio:updated.ratio,artLayout:updated.artLayout||'front',customCover:Boolean(updated.customCover),originalEditionArt:updated.originalEditionArt});
      window.__auroraSelectedBook={...(window.__auroraSelectedBook||{}),id:String(updated.id),cover:updated.cover,coverSource:updated.coverSource,back:updated.back||'',spine:updated.spine||'',spineAspect:updated.spineAspect,ratio:updated.ratio,artLayout:updated.artLayout||'front'};
      cover.src=updated.cover;cover.alt='Arte original de '+niceTitle(session.book.title||session.book.name);
      scene.classList.add('cover-loading');
      document.dispatchEvent(new CustomEvent('aurora:book-cover-changed',{detail:{id:String(updated.id),cover:updated.cover,coverSource:updated.coverSource,back:updated.back||'',spine:updated.spine||'',spineAspect:updated.spineAspect,ratio:updated.ratio,artLayout:updated.artLayout||'front',customCover:Boolean(updated.customCover)}}));
      window.dispatchEvent(new CustomEvent('aurora:book-selected',{detail:window.__auroraSelectedBook}));
      if(restoreOriginalButton)restoreOriginalButton.hidden=!hasOriginalEditionArt(updated.originalEditionArt);
      if(coverStatus)coverStatus.textContent='Arte original da edição restaurada. A capa personalizada continua guardada para você reaplicar quando quiser.';
    }catch(error){if(coverStatus)coverStatus.textContent='Não foi possível restaurar a arte original: '+(error?.message||String(error));}
    finally{if(active===session)session.coverSaving=false;if(restoreOriginalButton)restoreOriginalButton.disabled=false;}
  });
  cover.addEventListener('load',()=>{
    if(!active || cover.getAttribute('src')!==active.book.cover)return;
    scene.classList.remove('cover-loading');
  });
  window.addEventListener('aurora:book-ready',event=>{
    if(active?.book.id===event.detail?.id)beginFlight(active);
  });
  window.addEventListener('aurora:open-book',()=>{
    enterReader();
  });
  let drag=null;
  cssBook.addEventListener('pointerdown',event=>{
    if(!active?.finished || scene.classList.contains('three-ready')&&!scene.classList.contains('aurora-force-css'))return;
    drag={x:event.clientX,y:event.clientY,rx:fallbackPose.x,ry:fallbackPose.y,id:event.pointerId,moved:false};
    cssBook.setPointerCapture(event.pointerId);
  });
  cssBook.addEventListener('pointermove',event=>{
    if(!drag || event.pointerId!==drag.id)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(Math.abs(dx)+Math.abs(dy)>9)drag.moved=true;
    if(drag.moved)setPose(clamp(drag.rx+dy*.005,-.85,.85),drag.ry+dx*.012);
  });
  cssBook.addEventListener('pointerup',event=>{
    if(!drag||event.pointerId!==drag.id)return;
    const moved=drag.moved;
    drag=null;
    if(!moved)enterReader();
  });
  cssBook.addEventListener('pointercancel',()=>{drag=null;});
  cssBook.addEventListener('keydown',event=>{
    if((event.key==='Enter'||event.key===' ')&&active?.finished&&(!scene.classList.contains('three-ready')||scene.classList.contains('aurora-force-css'))){
      event.preventDefault();enterReader();
    }
  });
  $('auroraShowBack').addEventListener('click',()=>{if(!actionPanel?.isBusy())close();});
  $('auroraShowDescription').addEventListener('toggle',()=>{
    if(active&&$('auroraShowDescription').open)void supplyInitialExcerpt(active);
  });
  // O Android pode restaurar a página inteira da memória ao usar Voltar.
  // Reaplicar a limpeza no retorno impede o título bruto do arquivo reaparecer.
  window.addEventListener('pageshow',()=>{if(active)showBookDetails(active);});
  window.addEventListener('popstate',()=>{
    if(!active)return;
    if(history.state?.auroraViewerId===active.book.id)showBookDetails(active);
    else close(true);
  });
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||!active?.finished||actionPanel?.isBusy())return;
    if(actionPanel?.isOpen()){actionPanel.closeMenu();return;}
    if(!event.target?.closest?.('details'))close();
  });
  async function saveFileCategory(id,category){
    const db=await window.AuroraFormats.database();
    try{
      await new Promise((resolve,reject)=>{
        const tx=db.transaction('books','readwrite');
        const books=tx.objectStore('books');
        let missing=false;
        const request=books.get(id);
        request.onsuccess=()=>{
          if(!request.result){missing=true;tx.abort();return;}
          books.put({...request.result,category});
        };
        tx.oncomplete=resolve;
        tx.onabort=()=>reject(tx.error||new Error(missing?'O livro não está mais no acervo.':'Não foi possível salvar o gênero.'));
      });
    }finally{db.close();}
  }

  $('auroraShowCategory').addEventListener('change',async event=>{
    const session=active;
    const select=event.target,category=select.value;
    if(!session||!categoryIds().includes(category)||session.categorySaving)return;
    if(actionPanel?.isBusy()){select.value=session.book.category;return;}
    session.categorySaving=true;
    select.disabled=true;
    const status=$('auroraShowCategoryStatus');
    status.textContent='';
    try{
      await actions.withLibraryLock(()=>typeof session.book.updateCategory==='function'
        ?session.book.updateCategory(category):saveFileCategory(session.book.id,category));
      session.book.category=category;
      const source=session.sourceButton,target=$('shelf-'+category);
      if(source.isConnected&&target){
        const old=source.closest('.bookrow')?.id?.slice(6);
        target.append(source);
        window.AuroraShelf?.refreshCount(old);
        window.AuroraShelf?.refreshCount(category);
      }
      document.dispatchEvent(new Event('aurora:book-category-changed'));
      if(active===session)status.textContent='Gênero atualizado. Os vínculos atuais com as estantes foram preservados.';
    }catch{
      if(active===session){
        select.value=session.book.category;
        status.textContent='Não foi possível salvar o gênero. Tente novamente.';
      }
    }finally{
      session.categorySaving=false;
      if(active===session)select.disabled=false;
    }
  });
  window.AuroraShelfViewer={open,close};
})();
