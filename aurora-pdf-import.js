/* Importação de PDFs diretamente da estante principal, sem estante intermediária. */
(() => {
  'use strict';
  const input=document.getElementById('pdfFile');
  const category=document.getElementById('importCategory');
  const status=document.getElementById('pdfImportStatus');
  const trigger=document.getElementById('importTrigger');
  if(!input||!category||!status) return;
  const report=message=>{status.hidden=false;status.textContent=message;};
  const readableName=filename=>filename.replace(/\.pdf$/i,'').replace(/[_-]+/g,' ').trim()
    .replace(/(^|\s)\S/g,match=>match.toUpperCase());

  function openDatabase(){
    return new Promise((resolve,reject)=>{
      const request=indexedDB.open('aurora-pdf-library',2);
      request.onupgradeneeded=()=>{
        const db=request.result;
        if(!db.objectStoreNames.contains('books'))db.createObjectStore('books',{keyPath:'id'});
        if(!db.objectStoreNames.contains('progress'))db.createObjectStore('progress',{keyPath:'id'});
      };
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
      request.onblocked=()=>reject(new Error('Feche as outras abas da biblioteca e tente novamente.'));
    });
  }
  async function renderImage(pdf,pageNumber,width){
    const page=await pdf.getPage(pageNumber);
    const original=page.getViewport({scale:1});
    const viewport=page.getViewport({scale:width/original.width});
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(viewport.width);
    canvas.height=Math.ceil(viewport.height);
    await page.render({canvasContext:canvas.getContext('2d',{alpha:false}),viewport}).promise;
    return canvas.toDataURL('image/jpeg',.96);
  }
  async function checkPdfStorage(file){
    if(file.size>600*1024*1024)throw new Error('Este PDF ultrapassa 600 MB. Escolha um arquivo menor para proteger a memória do aparelho.');
    const estimate=await navigator.storage?.estimate?.().catch(()=>null);
    const quota=Number(estimate?.quota)||0,usage=Number(estimate?.usage)||0;
    if(!quota)return;
    const available=Math.max(0,quota-usage),required=Math.ceil(file.size*1.15);
    if(required>available)throw new Error('Espaço insuficiente no aparelho. Este PDF precisa de aproximadamente '+(required/1024/1024).toFixed(0)+' MB livres. Libere espaço antes de importar.');
  }
  async function importPDF(file,chosenCategory){
    await checkPdfStorage(file);
    if(typeof window.LibriaLoadPdf!=='function')throw new Error('O carregador de PDF não está disponível. Atualize o aplicativo.');
    await window.LibriaLoadPdf();
    if(!window.pdfjsLib)throw new Error('O leitor PDF não carregou. Confira a conexão e tente novamente.');
    if(!/\.pdf$/i.test(file.name) && file.type!=='application/pdf')throw new Error('Selecione um PDF.');
    await window.LibriaPDFWorkerReady;
    pdfjsLib.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.min.js?v=3.11.174',document.baseURI).href;
    const data=await file.arrayBuffer();
    const pdf=await pdfjsLib.getDocument({data:new Uint8Array(data.slice(0))}).promise;
    let database;
    try{
      report('Extraindo a capa original do PDF…');
      const faces=await window.AuroraPDFCovers.readEdition(pdf);
      const first=await pdf.getPage(1);
      const size=first.getViewport({scale:1});
      const metadata=await pdf.getMetadata().catch(()=>null);
      const author=String(metadata?.info?.Author||'').trim();
      const subject=String(metadata?.info?.Subject||'').trim();
      const name=readableName(file.name);
      const known=window.AuroraBookInfo?.find(name);
      // Se uma contracapa estiver incluída no PDF, use a própria imagem.
      // Se não houver segurança, preserve o verso neutro e NÃO invente um.
      let back=faces.back||'';
      try {if(!back)back=await window.AuroraPDFCovers?.extractBack(pdf,renderImage)||'';}
      catch(error){console.warn('Não foi possível verificar a contracapa:',error);}
      const {cover,coverSource}=faces.cover?{cover:faces.cover,coverSource:'original'}:await window.AuroraPDFCovers.front(pdf,name,known?.author||author);
      const item={id:window.LibriaId.create(),name,data,cover,coverSource,back,spine:faces.spine||'',spineAspect:faces.spineAspect||0,spineCheckedVersion:1,editionArtVersion:1,coverCheckedVersion:55,backChecked:true,
        total:pdf.numPages,author:known?.author||(author.length<=120?author:''),
        description:subject.length>50?subject.slice(0,2800):'',
        created:Date.now(),page:0,category:chosenCategory,
        ratio:faces.ratio||Math.max(.59,Math.min(.84,size.width/size.height)),status:'quero-ler'};
      const duplicate=await window.AuroraFormats?.inspectDuplicate?.({name,author:item.author,format:'pdf',data});
      if(duplicate?.kind==='exact'){
        report('Este mesmo arquivo já está no catálogo como “'+duplicate.existing.name+'”. Nenhuma cópia foi criada.');
        return null;
      }
      if(duplicate?.kind==='possible'&&!window.confirm('Já existe “'+duplicate.existing.name+'” de '+(duplicate.existing.author||'autor não informado')+' no catálogo. Pode ser outra edição. Deseja importar mesmo assim?')){
        report('Importação cancelada. O livro que já estava no catálogo foi preservado.');
        return null;
      }
      if(duplicate?.fingerprint)item.fingerprint=duplicate.fingerprint;
      report('Guardando o livro no catálogo…');
      database=await openDatabase();
      await new Promise((resolve,reject)=>{
        const tx=database.transaction('books','readwrite');
        tx.objectStore('books').put(item);
        tx.oncomplete=resolve;
        tx.onerror=()=>reject(tx.error);
        tx.onabort=()=>reject(tx.error);
      });
      return item.id;
    }finally{
      database?.close();
      await pdf.destroy().catch(()=>{});
    }
  }
  window.AuroraPDFImport={importPDF};
  input.addEventListener('change',async event=>{
    const file=event.target.files?.[0];
    if(!file)return;
    const chosenCategory=window.LibriaGenres?.selectedImportCategory()||category.value||'todos';
    trigger.disabled=true;
    report('Preparando '+file.name+'…');
    try{
      const id=await importPDF(file,chosenCategory);
      if(!id)return;
      if(await window.AuroraEditorImport?.complete({id,name:readableName(file.name),format:'pdf'})){
        report('“'+readableName(file.name)+'” foi adicionado à estante e ao catálogo geral.');
        return;
      }
      // Preserva gênero, filtros e posição do catálogo ao retornar da importação.
      window.LibriaCatalogo?.rememberPosition?.(chosenCategory==='todos');
      location.href='./index.html?catalogo=1&importado='+encodeURIComponent(id);
    }catch(error){
      report('Não foi possível importar o PDF: '+(error.message||String(error)));
    }finally{trigger.disabled=false;input.value='';}
  });
})();
