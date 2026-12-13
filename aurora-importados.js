/* Os PDFs do IndexedDB entram na mesma prateleira de cada gênero, sem cópias. */
(() => {
  'use strict';
  const shelf = window.AuroraShelf;
  if (!shelf) return;
  const request=indexedDB.open('aurora-pdf-library',2);
  request.onupgradeneeded=()=>{
    const db=request.result;
    if(!db.objectStoreNames.contains('books')) db.createObjectStore('books',{keyPath:'id'});
    if(!db.objectStoreNames.contains('progress')) db.createObjectStore('progress',{keyPath:'id'});
  };
  request.onerror=()=>{
    console.warn('Não foi possível consultar os livros guardados neste aparelho.',request.error);
    document.dispatchEvent(new Event('aurora:library-load-error'));
  };
  const readerPath=book=>book.format==='epub'?'ler-epub.html':book.format==='audio'?'ouvir-livro.html':'meus-livros.html';
  function showEdition(button,book){
    const fresh=shelf.makeSpine({...book,source:book.format});
    for(const key of ['realSpine','coverDerived','coverSource','hasRealCover','shelf3dTitle','shelf3dPilot']){
      if(fresh.dataset[key])button.dataset[key]=fresh.dataset[key];
      else delete button.dataset[key];
    }
    for(const key of ['shelfPreview','spineCrisp','lombada'])delete button.dataset[key];
    button.style.backgroundImage=fresh.style.backgroundImage;
    button.style.setProperty('--book-width',fresh.style.getPropertyValue('--book-width'));
    button.replaceChildren(...fresh.childNodes);
    document.dispatchEvent(new CustomEvent('aurora:book-cover-updated',{detail:{id:book.id,coverSource:book.coverSource}}));
  }

  document.addEventListener('aurora:book-cover-changed',event=>{
    const detail=event.detail||{};
    const id=String(detail.id||'');
    if(!id||!detail.cover)return;
    const book=window.AuroraImportedBooks?.find(item=>String(item.id)===id);
    if(!book)return; // Se a estante ainda estiver carregando, o IndexedDB já contém a capa.
    Object.assign(book,{
      cover:detail.cover,
      coverSource:detail.coverSource||'custom',
      ...(detail.customCover!==undefined?{customCover:Boolean(detail.customCover)}:{}),
      ratio:Number(detail.ratio)||book.ratio||.72,
      ...(detail.back!==undefined?{back:detail.back}:{}),
      ...(detail.spine!==undefined?{spine:detail.spine}:{}),
      ...(detail.spineAspect!==undefined?{spineAspect:detail.spineAspect}:{}),
      ...(detail.artLayout?{artLayout:detail.artLayout}:{})
    });
    const buttons=Array.from(document.querySelectorAll('.book-spine[data-book-id]'))
      .filter(button=>button.dataset.bookId===id);
    for(const button of buttons)showEdition(button,book);
  });

  const tasks=new Map();
  function needsEdition(book){
    if(!['epub','pdf','audio'].includes(book.format))return false;
    // Edições já personalizadas também podem ter arte original dentro do arquivo.
    // Fazemos uma única recuperação para salvar essa arte sem sobrescrever a personalizada.
    if(book.customCover||book.coverSource==='custom')return !book.originalEditionArt&&book.originalArtCheckedVersion!==1;
    // A capa personalizada não elimina a busca pela lombada original da edição.
    if(!book.spine&&book.spineCheckedVersion!==1)return true;
    // Ausência de capa sempre exige extração, mesmo que uma versão anterior
    // tenha marcado o arquivo como verificado antes de conseguir salvar a imagem.
    if(!book.cover||book.coverSource==='unknown')return true;
    if(book.editionArtVersion!==1)return true;
    if(book.format==='pdf')return book.coverCheckedVersion!==55;
    if(book.format==='epub'&&book.coverSource==='generated')
      return book.coverCheckedVersion!==54;
    return false;
  }
  async function recoverEdition(button,book){
    if(!needsEdition(book))return;
    if(tasks.has(book.id))return tasks.get(book.id);
    const task=(async()=>{
      const formats=window.AuroraFormats;
      const stored=await formats.readRecord('books',book.id);
      if(!stored?.data)return;
      let art={};
      if(book.format==='epub'){
        const epub=await formats.openEpub(stored.data);
        art={cover:epub.cover,back:epub.back,spine:epub.spineImage,spineAspect:epub.spineAspect};
      }else if(book.format==='audio'){
        art=await formats.audioMetadata(stored.data,stored.mime?.includes('mp4')?'livro.m4b':stored.name);
      }else{
        if(!window.pdfjsLib&&typeof window.LibriaLoadPdf==='function')await window.LibriaLoadPdf();
        if(!window.pdfjsLib||!window.AuroraPDFCovers)return;
        await window.LibriaPDFWorkerReady;
        pdfjsLib.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.min.js?v=3.11.174',document.baseURI).href;
        const pdf=await pdfjsLib.getDocument({data:new Uint8Array(stored.data.slice(0))}).promise;
        try{
          art=await window.AuroraPDFCovers.edition(pdf);
          // Re-renderiza a primeira página dos PDFs existentes em alta resolução.
          // Capas personalizadas nunca entram nesta recuperação.
          if(!art.cover){
            const front=await window.AuroraPDFCovers.front(pdf,book.title||book.name,book.author);
            if(front.coverSource==='original'||!stored.cover||stored.coverSource==='generated'||!stored.coverSource)
              Object.assign(art,front);
          }
          if(!stored.back&&!stored.backChecked&&!art.back)
            art.back=await window.AuroraPDFCovers.extractBack(pdf,window.AuroraPDFCovers.renderImage);
        }finally{await pdf.destroy();}
      }
      if(art.cover&&!art.ratio){
        const panel=await window.AuroraEditionArt.decode(art.cover).catch(()=>null);
        if(panel)art.ratio=panel.naturalWidth/panel.naturalHeight;
      }
      let fallback=null;
      if(!art.cover&&(!stored.cover||stored.coverSource==='generated'||!stored.coverSource)){
        if(book.format==='epub')fallback=await formats.catalogCover?.(book.name,book.author);
        if(!fallback)fallback={cover:stored.cover||formats.createDigitalCover(book.title,book.author,book.format),coverSource:'generated'};
      }
      const latest=await formats.updateBookArt(book.id,current=>{
        const saved={...(current.originalEditionArt||{})};
        if(art.cover&&!saved.cover)saved.cover=art.cover;
        if(art.back&&!saved.back)saved.back=art.back;
        if(art.spine&&!saved.spine){saved.spine=art.spine;saved.spineAspect=art.spineAspect||0;}
        if((saved.cover||saved.back||saved.spine)&&!current.originalEditionArt){
          saved.coverSource=art.coverSource||'original';
          saved.ratio=art.ratio||current.ratio||.72;
          saved.artLayout='front';
          current.originalEditionArt=saved;
        }else if(saved.cover||saved.back||saved.spine){
          current.originalEditionArt={...saved,coverSource:saved.coverSource||'original',ratio:saved.ratio||current.ratio||.72,artLayout:saved.artLayout||'front'};
        }
        if(art.cover&&!current.customCover&&current.coverSource!=='custom'){
          current.cover=art.cover;current.coverSource=art.coverSource||'original';
        }else if(fallback&&(!current.cover||current.coverSource==='generated'||!current.coverSource)){
          Object.assign(current,fallback);
        }
        if(art.back&&!current.back)current.back=art.back;
        if(art.spine&&!current.spine){current.spine=art.spine;current.spineAspect=art.spineAspect;}
        if(art.ratio&&!current.customCover)current.ratio=art.ratio;
        current.spineCheckedVersion=1;
        current.originalArtCheckedVersion=1;
        current.backChecked=true;
        current.editionArtVersion=1;
        current.coverCheckedVersion=current.format==='pdf'?55:current.format==='epub'?54:52;
      });
      if(!latest)return;
      const changed=book.cover!==latest.cover||book.spine!==(latest.spine||'')||book.back!==(latest.back||'');
      for(const key of ['cover','spine','spineCheckedVersion','back','spineAspect','ratio','coverSource','backChecked','editionArtVersion','coverCheckedVersion','originalEditionArt','originalArtCheckedVersion'])
        if(latest[key]!==undefined)book[key]=latest[key];
      if(changed){
        if(button?.isConnected)showEdition(button,book);
        else document.dispatchEvent(new CustomEvent('aurora:book-cover-updated',{detail:{id:String(book.id),spine:Boolean(book.spine)}}));
      }
    })();
    tasks.set(book.id,task);
    try{await task;}finally{tasks.delete(book.id);}
  }
  async function takeBookFromShelf(button,book){
    if(button.disabled)return;
    button.disabled=true;
    try{await recoverEdition(button,book);}
    catch(error){console.warn('Arte da edição indisponível:',error);}
    finally{button.disabled=false;}
    if(window.AuroraShelfViewer?.open)window.AuroraShelfViewer.open(button,book);
    else location.href='./'+readerPath(book)+'?livro='+encodeURIComponent(book.id);
  }
  request.onsuccess=()=>{
    const db=request.result;
    const readAll=store=>new Promise((resolve,reject)=>{
      const tx=db.transaction(store,'readonly');
      const query=tx.objectStore(store).getAll();
      query.onsuccess=()=>resolve(query.result||[]);
      query.onerror=()=>reject(query.error||new Error('Não foi possível ler o acervo local.'));
      tx.onabort=()=>reject(tx.error||new Error('A leitura do acervo local foi interrompida.'));
    });
    // O catálogo só precisa dos metadados. Percorrer os registros evita manter
    // todos os PDFs, EPUBs e partes de audiolivros carregados em memória de uma vez.
    const readBookMetadata=()=>new Promise((resolve,reject)=>{
      const tx=db.transaction('books','readonly');
      const cursorRequest=tx.objectStore('books').openCursor();
      const result=[];
      cursorRequest.onsuccess=()=>{
        const cursor=cursorRequest.result;
        if(!cursor){resolve(result);return;}
        const book=cursor.value||{};
        const {data,audioParts,...metadata}=book;
        metadata.audioPartsCount=Number(book.audioPartsCount)||book.audioParts?.length||0;
        result.push(metadata);
        cursor.continue();
      };
      cursorRequest.onerror=()=>reject(cursorRequest.error||new Error('Não foi possível percorrer o acervo local.'));
      tx.onabort=()=>reject(tx.error||new Error('A leitura do acervo local foi interrompida.'));
    });
    Promise.all([readBookMetadata(),readAll('progress')]).then(([books,progress])=>{
      db.close();
      const lastPages=new Map(progress.map(item=>[item.id,item]));
      const imported=books.map(book=>({
        ...shelf.importedItem(book,lastPages.get(book.id)),
        format:book.format||'pdf',
        coverSource:book.coverSource||'unknown',
        country:book.country||'',
        year:book.year||'',
        description:book.description||'',
        coverCheckedVersion:book.coverCheckedVersion||0,
        spineCheckedVersion:book.spineCheckedVersion||0,
        back:book.back||'',
        artLayout:book.artLayout||'front',
        backChecked:book.backChecked===true,
        editionArtVersion:book.editionArtVersion||0,
        status:book.status||'quero-ler',
        created:book.created||0
      })).sort((a,b)=>a.created-b.created);
      const usedDemo=new Set();
      for(const book of imported){
        // O editor não possui as fileiras do catálogo principal, mas ainda
        // precisa auditar a arte original no IndexedDB.
        const row=document.getElementById('shelf-'+book.category);
        if(!row) continue;
        const button=shelf.makeSpine(book);
        button.title=book.title+(book.coverSource==='generated'?' • capa ilustrativa; tocar para abrir em 3D':' • tocar para ver a edição em 3D');
        button.addEventListener('click',()=>{
          takeBookFromShelf(button,book).catch(error=>{
            console.warn('Não foi possível preparar a capa EPUB:',error);
            if(window.AuroraShelfViewer?.open)window.AuroraShelfViewer.open(button,book);
            else location.href='./'+readerPath(book)+'?livro='+encodeURIComponent(book.id);
          });
        });
        // Um título do catálogo demonstrativo dá lugar à edição realmente baixada.
        const duplicate=Array.from(row.querySelectorAll('.book-spine')).find(node=>
          !usedDemo.has(node) &&
          node.dataset.title===shelf.normalize(book.title) &&
          !['pdf','epub','audio'].includes(node.dataset.source)
        );
        if(duplicate){
          usedDemo.add(duplicate);
          duplicate.replaceWith(button);
        } else {
          row.append(button);
        }
        shelf.refreshCount(book.category);
      }
      // Capas e lombadas pendentes são recuperadas somente quando o livro
      // é aberto. Não descompactar o acervo inteiro durante a inicialização.
      window.AuroraImportedBooks=imported;
      window.AuroraImportedProgress=progress;
      document.dispatchEvent(new CustomEvent('aurora:library-data',{detail:{books:imported,progress}}));
    }).catch(error=>{
      console.warn('Não foi possível montar os livros importados:',error);
      db.close();
      document.dispatchEvent(new Event('aurora:library-load-error'));
    });
  };
})();
