/* EPUB e audiolivros entram no mesmo acervo local e na mesma estante 3D. */
(() => {
  'use strict';
  const formats=window.AuroraFormats;
  if(!formats)return;
  const $=id=>document.getElementById(id);
  const status=$('pdfImportStatus');
  const trigger=$('importTrigger');
  const category=$('importCategory');
  const report=message=>{status.hidden=false;status.textContent=message;};
  let selectedAudioCover=null;
  let selectedAudioCoverData='';
  const coverDialog=$('audioCoverLinkDialog');
  const coverTarget=$('audioCoverTarget');
  const coverPreview=$('audioCoverPreview');
  const coverApply=$('audioCoverApplyButton');
  const coverInput=$('audioCoverFile');

  const coverRatio=async data=>{
    try{
      const image=await window.AuroraEditionArt.decode(data);
      return image.naturalWidth&&image.naturalHeight?image.naturalWidth/image.naturalHeight:.72;
    }catch{return .72;}
  };
  const clearSelectedCover=()=>{
    selectedAudioCover=null;
    selectedAudioCoverData='';
    if(coverInput)coverInput.value='';
  };
  const closeCoverDialog=()=>{
    if(coverDialog?.open)coverDialog.close();
  };
  const loadExistingAudioBooks=async()=>{
    const records=await formats.readAllRecords('books');
    return records.filter(book=>book?.format==='audio'&&book.id!=null)
      .sort((a,b)=>(Number(b.created)||0)-(Number(a.created)||0));
  };
  const fillExistingAudioBooks=books=>{
    coverTarget.replaceChildren();
    for(const book of books){
      const option=document.createElement('option');
      option.value=String(book.id);
      const author=book.author?' — '+book.author:'';
      const parts=Array.isArray(book.audioParts)&&book.audioParts.length>1
        ?' ('+book.audioParts.length+' partes)':'';
      option.textContent=(book.name||'Audiolivro sem título')+author+parts;
      coverTarget.append(option);
    }
    if(books.length)coverTarget.value=String(books[0].id);
  };
  const applyCoverToExisting=async()=>{
    const id=coverTarget.value;
    if(!id||!selectedAudioCoverData)throw new Error('Escolha um audiolivro e uma imagem de capa.');
    coverApply.disabled=true;
    const ratio=await coverRatio(selectedAudioCoverData);
    const updated=await formats.updateBookArt(id,current=>{
      if(current.format!=='audio')throw new Error('O item selecionado não é um audiolivro.');
      current.cover=selectedAudioCoverData;
      current.coverSource='custom';
      current.customCover=true;
      current.ratio=ratio;
      current.coverCheckedVersion=52;
      current.editionArtVersion=1;
    });
    if(!updated)throw new Error('O audiolivro não foi encontrado no catálogo deste aparelho.');
    document.dispatchEvent(new CustomEvent('aurora:book-cover-changed',{
      detail:{id:String(updated.id),cover:updated.cover,coverSource:'custom',ratio:updated.ratio}
    }));
    clearSelectedCover();
    closeCoverDialog();
    report('Capa original aplicada a “'+updated.name+'”. O áudio, as partes e o progresso foram preservados.');
  };
  coverApply?.addEventListener('click',async()=>{
    try{await applyCoverToExisting();}
    catch(error){report('Não foi possível aplicar a capa: '+(error?.message||String(error)));}
    finally{coverApply.disabled=false;}
  });
  $('audioCoverUseNextButton')?.addEventListener('click',()=>{
    closeCoverDialog();
    report('Capa selecionada para a próxima importação. Para um audiolivro já cadastrado, escolha “Aplicar capa ao livro existente”.');
  });
  $('audioCoverCancelButton')?.addEventListener('click',()=>{
    clearSelectedCover();
    closeCoverDialog();
    report('Seleção de capa cancelada. Nenhum audiolivro foi alterado.');
  });
  coverDialog?.addEventListener('cancel',()=>{
    clearSelectedCover();
    report('Seleção de capa cancelada. Nenhum audiolivro foi alterado.');
  });
  coverInput?.addEventListener('change',async event=>{
    selectedAudioCover=event.target.files?.[0]||null;
    selectedAudioCoverData='';
    if(!selectedAudioCover){
      report('Nenhuma capa selecionada.');
      return;
    }
    try{
      const imageType=String(selectedAudioCover.type||'').toLowerCase();
      const imageExtension=String(selectedAudioCover.name||'').split('.').pop().toLowerCase();
      if(!/^image\/(jpeg|png|webp)$/i.test(imageType)&&!['jpg','jpeg','png','webp'].includes(imageExtension)){
        throw new Error('Escolha uma imagem JPG, PNG ou WebP.');
      }
      selectedAudioCoverData=await formats.blobToData(selectedAudioCover);
      const books=await loadExistingAudioBooks();
      if(!books.length){
        report('Capa selecionada: '+selectedAudioCover.name+'. Ainda não há audiolivros cadastrados para vincular; você pode usá-la na próxima importação.');
        return;
      }
      fillExistingAudioBooks(books);
      coverPreview.src=selectedAudioCoverData;
      coverPreview.alt='Prévia da capa escolhida: '+selectedAudioCover.name;
      $('audioCoverTargetInfo').textContent=books.length+' audiolivro(s) encontrado(s) neste aparelho. A aplicação altera somente a capa.';
      if(coverDialog?.showModal)coverDialog.showModal();
      else report('Capa pronta. Selecione o audiolivro no diálogo para vinculá-la.');
    }catch(error){
      selectedAudioCoverData='';
      report('Não foi possível preparar a capa: '+(error?.message||String(error)));
    }
  });
  async function checkImportStorage(file){
    const estimate=await navigator.storage?.estimate?.().catch(()=>null);
    const quota=Number(estimate?.quota)||0,usage=Number(estimate?.usage)||0;
    if(!quota)return;
    const available=Math.max(0,quota-usage),required=Math.ceil(Number(file.size||0)*1.15);
    if(required>available)throw new Error('Espaço insuficiente no aparelho. Este arquivo precisa de aproximadamente '+(required/1024/1024).toFixed(0)+' MB livres. Libere espaço ou remova arquivos que não utiliza.');
  }
  const importFile=async(file,format,chosenCategory)=>{
    if(file.size>600*1024*1024)throw new Error('Este arquivo ultrapassa 600 MB. Escolha um arquivo menor.');
    if(format==='epub'&&!/\.epub$/i.test(file.name))throw new Error('Selecione um arquivo .epub.');
    if(format==='audio'&&!/\.(mp3|m4a|m4b)$/i.test(file.name))throw new Error('Selecione um arquivo MP3, M4A ou M4B.');
    await checkImportStorage(file);
    report('Lendo a capa e os dados de '+file.name+'…');
    const mime=file.type||(format==='epub'?'application/epub+zip':'audio/mpeg');
    const storedData=file.slice(0,file.size,mime);
    const metadataWindow=Math.min(file.size,25*1024*1024);
    const data=format==='epub'?storedData:await file.slice(0,metadataWindow,mime).arrayBuffer();
    let details;
    if(format==='epub'){
      const epub=await formats.openEpub(data);
      details={name:window.AuroraTitles?.display(epub.title||formats.cleanName(file.name))||epub.title||formats.cleanName(file.name),author:epub.author,
        description:epub.description,cover:epub.cover,back:epub.back,spine:epub.spineImage,spineAspect:epub.spineAspect,total:epub.spine.length,
        coverSource:epub.cover?'original':'generated'};
    }else{
      details=await formats.audioMetadata(data,file.name);
      details.name=window.AuroraTitles?.display(details.title||formats.cleanName(file.name))||details.title||formats.cleanName(file.name);
      details.total=Math.max(130,Math.floor(file.size/50000));
    }
    const fingerprintInput=file.size<=25*1024*1024?data:undefined;
    const duplicate=await formats.inspectDuplicate?.({name:details.name,author:details.author||'',format,...(fingerprintInput?{data:fingerprintInput}:{})});
    if(duplicate?.kind==='exact'){
      report('Este mesmo arquivo já está no catálogo como “'+duplicate.existing.name+'”. Nenhuma cópia foi criada.');
      return null;
    }
    if(duplicate?.kind==='possible'&&!window.confirm('Já existe “'+duplicate.existing.name+'” de '+(duplicate.existing.author||'autor não informado')+' no catálogo. Pode ser outra edição. Deseja importar mesmo assim?')){
      report('Importação cancelada. O livro que já estava no catálogo foi preservado.');
      return null;
    }
    if(!details.cover&&format==='epub'){
      const catalog=await formats.catalogCover?.(details.name,details.author);
      if(catalog?.cover){details.cover=catalog.cover;details.coverSource=catalog.coverSource;}
    }
    if(!details.cover&&selectedAudioCover){details.cover=await formats.blobToData(selectedAudioCover);details.coverSource='custom';}
    const cover=details.cover||formats.createDigitalCover(details.name,details.author,format);
    const panel=await window.AuroraEditionArt.decode(cover).catch(()=>null);
    const ratio=panel?panel.naturalWidth/panel.naturalHeight:.72;
    const item={id:window.LibriaId.create(),name:details.name,author:details.author||'',
      description:details.description||'',format,mime,
      data:storedData,cover,coverSource:details.coverSource||(details.cover?'original':'generated'),back:details.back||'',editionArtVersion:1,coverCheckedVersion:52,backChecked:true,spine:details.spine||'',spineAspect:details.spineAspect||0,spineCheckedVersion:1,total:details.total,ratio,category:chosenCategory,
      status:'quero-ler',created:Date.now(),page:0,fingerprint:duplicate?.fingerprint||''};
    report('Guardando no catálogo do seu aparelho…');
    await formats.saveRecord('books',item);
    return item;
  };
  const audioMime=file=>{
    if(file.type)return file.type;
    const ext=String(file.name).split('.').pop().toLowerCase();
    return ext==='m4a'||ext==='m4b'?'audio/mp4':'audio/mpeg';
  };
  const MAX_AUDIO_PARTS=300;
  const MAX_AUDIO_BYTES=1024*1024*1024;
  async function checkAudioStorage(incomingBytes,existingBytes=0){
    if(incomingBytes>MAX_AUDIO_BYTES)
      throw new Error('O lote ultrapassa 1 GB. Divida o audiolivro em lotes menores para proteger o armazenamento do aparelho.');
    if(!navigator.storage?.estimate)return;
    const estimate=await navigator.storage.estimate().catch(()=>null);
    const quota=Number(estimate?.quota),usage=Number(estimate?.usage||0);
    if(!Number.isFinite(quota)||quota<=0)return;
    const available=Math.max(0,quota-usage);
    // O cadastro é gravado como um único registro. Considera também o tamanho
    // do livro atual que será regravado ao acrescentar novas partes.
    const required=Math.ceil(existingBytes+incomingBytes*1.12);
    if(required>available){
      throw new Error('Espaço insuficiente no armazenamento do LIBRIA. Esta operação precisa de aproximadamente '+(required/1024/1024).toFixed(0)+' MB livres. Libere espaço ou importe em lotes menores.');
    }
  }
  const importAudioFiles=async(files,chosenCategory,titleOverride='')=>{
    const selected=Array.from(files||[]);
    if(!selected.length)return null;
    if(selected.length>MAX_AUDIO_PARTS)throw new Error('O LIBRIA aceita até 300 partes por audiolivro em uma única importação.');
    const totalBytes=selected.reduce((sum,file)=>sum+Number(file.size||0),0);
    await checkAudioStorage(totalBytes);
    if(selected.some(file=>!/\.(mp3|m4a|m4b)$/i.test(file.name)))throw new Error('Todos os arquivos precisam ser MP3, M4A ou M4B.');
    const parts=[];
    let details=null;
    for(let index=0;index<selected.length;index++){
      const file=selected[index];
      if(!file.size)throw new Error('O arquivo '+file.name+' está vazio.');
      report('Preparando parte '+(index+1)+' de '+selected.length+': '+file.name);
      const mime=audioMime(file);
      // O Blob é persistido diretamente no IndexedDB. Só a primeira parte é
      // aberta em memória para ler os metadados; centenas de arquivos não são
      // convertidos simultaneamente em ArrayBuffers.
      const data=file.slice(0,file.size,mime);
      parts.push({name:file.name,mime,size:file.size,data});
      if(index===0)details=await formats.audioMetadata(await file.slice(0,Math.min(file.size,25*1024*1024),mime).arrayBuffer(),file.name);
    }
    const suggested=selected.length>1?formats.audioPartsTitle(selected[0].name):formats.cleanName(selected[0].name);
    const name=String(titleOverride||'').trim()||(selected.length===1?(details.title||suggested):suggested)||details.title||'Audiolivro';
    if(selected.length>1&&!String(titleOverride||'').trim()&&!name)
      throw new Error('Informe o nome deste audiolivro antes de importar as partes.');
    const author=details.author||'';
    const duplicateFingerprint=selected.length===1?'':await formats.audioPartsFingerprint(parts);
    const duplicate=selected.length===1
      ?await formats.inspectDuplicate({name,author,format:'audio',data:parts[0].data})
      :await formats.inspectDuplicate({name,author,format:'audio',fingerprint:duplicateFingerprint});
    if(duplicate?.kind==='exact'){
      report('Este mesmo conjunto de partes já está no catálogo como “'+duplicate.existing.name+'”. Nenhuma cópia foi criada.');
      return null;
    }
    if(duplicate?.kind==='possible'&&!window.confirm('Já existe “'+duplicate.existing.name+'” de '+(duplicate.existing.author||'autor não informado')+' no catálogo. Pode ser outra edição. Deseja importar este audiolivro mesmo assim?')){
      report('Importação cancelada. O audiolivro que já estava no catálogo foi preservado.');
      return null;
    }
    if(!details.cover&&selectedAudioCover){details.cover=await formats.blobToData(selectedAudioCover);details.coverSource='custom';}
    const cover=details.cover||formats.createDigitalCover(name,author,'audio');
    const panel=await window.AuroraEditionArt.decode(cover).catch(()=>null);
    const ratio=panel?panel.naturalWidth/panel.naturalHeight:.72;
    const item={
      id:window.LibriaId.create(),name,author,description:'',format:'audio',
      mime:parts[0].mime,data:parts[0].data,audioParts:parts,audioPartsVersion:1,
      audioPartsCount:parts.length,cover,coverSource:details.coverSource||(details.cover?'original':'generated'),
      back:details.back||'',editionArtVersion:1,coverCheckedVersion:52,backChecked:true,
      spine:details.spine||'',spineAspect:details.spineAspect||0,spineCheckedVersion:1,
      total:Math.max(130,Math.floor(totalBytes/50000)),ratio,category:chosenCategory,
      status:'quero-ler',created:Date.now(),page:0,fingerprint:duplicate?.fingerprint||duplicateFingerprint
    };
    report('Guardando '+parts.length+' parte(s) como um único audiolivro…');
    await formats.saveRecord('books',item);
    return item;
  };

  const audioPartsDialog=$('audioPartsDialog');
  const audioPartsList=$('audioPartsList');
  let reviewFiles=[];
  let reviewTargetBooks=new Map();
  let mergeBooksById=new Map();
  const renderAudioParts=()=>{
    audioPartsList.replaceChildren();
    const largeBatch=reviewFiles.length>60;
    const visible=largeBatch?reviewFiles.slice(0,30):reviewFiles;
    visible.forEach((file,index)=>{
      const row=document.createElement('li');
      const name=document.createElement('span');
      name.className='audio-part-name';name.textContent=file.name;
      row.append(name);
      if(!largeBatch){
        const controls=document.createElement('span');
        controls.className='audio-part-controls';
        const up=document.createElement('button');
        up.type='button';up.textContent='↑';up.dataset.audioMove='up';up.dataset.audioIndex=String(index);
        up.disabled=index===0;up.setAttribute('aria-label','Mover '+file.name+' para cima');
        const down=document.createElement('button');
        down.type='button';down.textContent='↓';down.dataset.audioMove='down';down.dataset.audioIndex=String(index);
        down.disabled=index===reviewFiles.length-1;down.setAttribute('aria-label','Mover '+file.name+' para baixo');
        controls.append(up,down);row.append(controls);
      }
      audioPartsList.append(row);
    });
    if(largeBatch){
      const summary=document.createElement('li');
      summary.className='audio-parts-count';
      summary.textContent='Ordem numérica automática. Exibindo as 30 primeiras de '+reviewFiles.length+' partes.';
      audioPartsList.append(summary);
    }
  };
  audioPartsDialog.addEventListener('click',event=>{
    const button=event.target.closest('[data-audio-move]');
    if(!button)return;
    const index=Number(button.dataset.audioIndex),next=index+(button.dataset.audioMove==='up'?-1:1);
    if(next<0||next>=reviewFiles.length)return;
    [reviewFiles[index],reviewFiles[next]]=[reviewFiles[next],reviewFiles[index]];
    renderAudioParts();
  });
  const reviewAudioParts=async(files,{append=false}={})=>{
    reviewFiles=formats.sortAudioParts(files);
    const total=reviewFiles.reduce((sum,file)=>sum+Number(file.size||0),0);
    const titleLabel=$('audioPartsTitleLabel'),targetLabel=$('audioPartsTargetLabel'),targetSelect=$('audioPartsTarget');
    if(append){
      const books=await loadExistingAudioBooks();
      reviewTargetBooks=new Map(books.map(book=>[String(book.id),book]));
      if(!books.length){
        report('Cadastre primeiro as partes iniciais do audiolivro. Depois use “Adicionar partes ao audiolivro existente”.');
        return null;
      }
      targetSelect.replaceChildren();
      for(const book of books){
        const option=document.createElement('option'),count=Array.isArray(book.audioParts)?book.audioParts.length:(book.data?1:0);
        option.value=String(book.id);
        option.textContent=(book.name||'Audiolivro sem título')+' • '+count+' parte(s)'+(book.author?' • '+book.author:'');
        targetSelect.append(option);
      }
      targetLabel.hidden=false;targetSelect.hidden=false;
      if(titleLabel)titleLabel.hidden=true;
      $('audioPartsTitle').hidden=true;
    }else{
      targetLabel.hidden=true;targetSelect.hidden=true;
      if(titleLabel)titleLabel.hidden=false;
      $('audioPartsTitle').hidden=false;
      $('audioPartsTitle').value=formats.audioPartsTitle(reviewFiles[0]?.name||'');
      $('audioPartsTitle').placeholder='Ex.: Antigo Testamento';
    }
    $('audioPartsCount').textContent=reviewFiles.length+' arquivos selecionados • '+(total/1024/1024).toFixed(1)+' MB. '+(append?'As partes serão acrescentadas ao cadastro escolhido.':'Confirme a ordem antes de importar.');
    $('confirmAudioParts').textContent=append?'Adicionar '+reviewFiles.length+' partes ao audiolivro':'Importar '+reviewFiles.length+' partes como 1 audiolivro';
    renderAudioParts();
    if(!audioPartsDialog?.showModal){
      const accepted=window.confirm((append?'Adicionar ':'Importar ')+reviewFiles.length+' arquivos '+(append?'ao audiolivro escolhido?':'em um único audiolivro? A ordem será numérica pelo nome.'));
      const title=append?'':String($('audioPartsTitle').value||'').trim();
      if(accepted&&!append&&!title){
        report('Informe o nome do audiolivro, por exemplo “Antigo Testamento”.');
        return null;
      }
      const target=reviewTargetBooks.get(targetSelect.value);
      return accepted?{files:reviewFiles.slice(),title,targetId:target?.id??targetSelect.value}:null;
    }
    return new Promise(resolve=>{
      let settled=false;
      const finish=result=>{
        if(settled)return;
        settled=true;
        $('cancelAudioParts').removeEventListener('click',cancel);
        $('confirmAudioParts').removeEventListener('click',confirm);
        audioPartsDialog.removeEventListener('cancel',cancel);
        if(audioPartsDialog.open)audioPartsDialog.close();
        resolve(result);
      };
      const cancel=()=>finish(null);
      const confirm=()=>{
        const title=append?'':String($('audioPartsTitle').value||'').trim();
        if(!append&&!title){
          report('Informe o nome do audiolivro, por exemplo “Antigo Testamento”.');
          $('audioPartsTitle').focus();
          return;
        }
        const target=reviewTargetBooks.get(targetSelect.value);
        finish({files:reviewFiles.slice(),title,targetId:append?(target?.id??targetSelect.value):''});
      };
      $('cancelAudioParts').addEventListener('click',cancel);
      $('confirmAudioParts').addEventListener('click',confirm);
      audioPartsDialog.addEventListener('cancel',cancel);
      audioPartsDialog.showModal();
    });
  };

  const handleImport=async(input,format)=>{
    const files=Array.from(input.files||[]);
    if(!files.length)return;
    const chosenCategory=window.LibriaGenres?.selectedImportCategory()||category.value||'todos';
    let selectedFiles=files,title='';
    if(format==='audio'&&files.length>1){
      const review=await reviewAudioParts(files);
      if(!review){input.value='';return;}
      selectedFiles=review.files;title=review.title;
    }
    trigger.disabled=true;
    try{
      const book=format==='audio'
        ?await importAudioFiles(selectedFiles,chosenCategory,title)
        :await importFile(files[0],format,chosenCategory);
      if(!book)return;
      clearSelectedCover();
      if(await window.AuroraEditorImport?.complete(book)){
        report('“'+book.name+'” foi adicionado à estante e ao catálogo geral.');
        return;
      }
      report('“'+book.name+'” foi adicionado ao catálogo como um único livro. Escolha uma estante quando quiser.');
      window.LibriaCatalogo?.rememberPosition?.(chosenCategory==='todos');
      location.href='./index.html?catalogo=1&importado='+encodeURIComponent(book.id);
    }catch(error){
      report('Não foi possível importar: '+(error?.message||String(error)));
    }finally{
      input.value='';trigger.disabled=false;
    }
  };
  const appendAudioFiles=async(files,targetId)=>{
    const selected=Array.from(files||[]);
    if(!selected.length)return null;
    if(selected.length>MAX_AUDIO_PARTS)throw new Error('O LIBRIA aceita até 300 partes por acréscimo.');
    if(selected.some(file=>!/\.(mp3|m4a|m4b)$/i.test(file.name)))throw new Error('Todos os arquivos precisam ser MP3, M4A ou M4B.');
    if(selected.some(file=>!file.size))throw new Error('Um dos arquivos selecionados está vazio.');
    const totalBytes=selected.reduce((sum,file)=>sum+Number(file.size||0),0);
    const target=await formats.readRecord('books',targetId);
    if(!target||target.format!=='audio')throw new Error('O audiolivro escolhido não foi encontrado. Selecione novamente o cadastro de destino.');
    const existingParts=Array.isArray(target.audioParts)&&target.audioParts.length
      ?target.audioParts.filter(part=>part?.data)
      :target.data?[{data:target.data,size:target.data.size||target.data.byteLength||0}]:[];
    const existingBytes=existingParts.reduce((sum,part)=>sum+formats.audioPartBytes(part),0);
    await checkAudioStorage(totalBytes,existingBytes);
    const parts=[];
    for(let index=0;index<selected.length;index++){
      const file=selected[index],mime=audioMime(file);
      report('Preparando parte '+(index+1)+' de '+selected.length+': '+file.name);
      parts.push({name:file.name,mime,size:file.size,data:file.slice(0,file.size,mime)});
    }
    report('Acrescentando '+parts.length+' parte(s) ao audiolivro “'+target.name+'”…');
    return formats.appendAudioParts(targetId,parts);
  };

  $('audioAppendFile')?.addEventListener('change',async event=>{
    const input=event.target,files=Array.from(input.files||[]);
    if(!files.length)return;
    try{
      const review=await reviewAudioParts(files,{append:true});
      if(!review)return;
      trigger.disabled=true;
      const targetBefore=await formats.readRecord('books',review.targetId);
      if(!targetBefore||targetBefore.format!=='audio')throw new Error('O audiolivro de destino não está mais disponível.');
      const book=await appendAudioFiles(review.files,review.targetId);
      if(!book)return;
      const persisted=await formats.readRecord('books',targetBefore.id);
      const persistedCount=Array.isArray(persisted?.audioParts)
        ?persisted.audioParts.filter(part=>part?.data).length
        :(persisted?.data?1:0);
      if(!persisted||String(persisted.id)!==String(targetBefore.id)||persisted.name!==targetBefore.name||persistedCount!==book.audioPartsCount){
        throw new Error('A confirmação do cadastro não corresponde ao audiolivro escolhido. O original foi preservado; selecione o destino novamente.');
      }
      const added=Number(book.audioPartsAddedCount)||0,skipped=Number(book.audioPartsSkippedCount)||0;
      clearSelectedCover();
      report('“'+persisted.name+'”: '+added+' parte(s) adicionada(s), '+skipped+' duplicata(s) idêntica(s) ignorada(s). Total: '+persistedCount+' partes no mesmo livro.');
      window.LibriaCatalogo?.rememberPosition?.();
      location.href='./ouvir-livro.html?livro='+encodeURIComponent(persisted.id)+'&adicionadas='+encodeURIComponent(added)+'&ignoradas='+encodeURIComponent(skipped);
    }catch(error){report('Não foi possível acrescentar as partes: '+(error?.message||String(error)));}
    finally{input.value='';trigger.disabled=false;}
  });

  const mergeDialog=$('audioMergeDialog'),mergeTarget=$('audioMergeTarget'),mergeSource=$('audioMergeSource');
  const fillMergeChoices=books=>{
    books=[...books].sort((a,b)=>(Number(a.created)||0)-(Number(b.created)||0));
    mergeBooksById=new Map(books.map(book=>[String(book.id),book]));
    for(const select of [mergeTarget,mergeSource]){
      select.replaceChildren();
      for(const book of books){
        const option=document.createElement('option'),count=Array.isArray(book.audioParts)?book.audioParts.length:(book.data?1:0);
        option.value=String(book.id);
        option.textContent=(book.name||'Audiolivro sem título')+' • '+count+' parte(s)'+(book.author?' • '+book.author:'');
        select.append(option);
      }
    }
    if(books.length>1){mergeTarget.value=String(books[0].id);mergeSource.value=String(books[1].id);}
  };
  $('audioMergeOpen')?.addEventListener('click',async()=>{
    try{
      const books=await loadExistingAudioBooks();
      if(books.length<2){report('É preciso ter pelo menos dois audiolivros cadastrados para uni-los.');return;}
      fillMergeChoices(books);
      mergeDialog?.showModal?.();
    }catch(error){report('Não foi possível consultar os audiolivros: '+(error?.message||String(error)));}
  });
  $('audioMergeCancel')?.addEventListener('click',()=>mergeDialog?.close());
  $('audioMergeConfirm')?.addEventListener('click',async()=>{
    const targetId=mergeBooksById.get(mergeTarget.value)?.id??mergeTarget.value;
    const sourceId=mergeBooksById.get(mergeSource.value)?.id??mergeSource.value;
    if(!targetId||!sourceId||targetId===sourceId){report('Escolha dois audiolivros diferentes.');return;}
    const target=mergeBooksById.get(String(targetId));
    const source=mergeBooksById.get(String(sourceId));
    if(!target||!source||String(targetId)===String(sourceId)){report('Escolha dois audiolivros diferentes.');return;}
    if(!window.confirm('Unir as partes de “'+source.name+'” em “'+target.name+'”? Partes com mesmo nome e mesmo conteúdo serão ignoradas. Se houver capítulos com mesmo nome, mas conteúdo diferente, a união será cancelada sem apagar nenhum dos livros. O cadastro de origem será removido somente se a união for concluída.'))return;
    $('audioMergeConfirm').disabled=true;
    try{
      const book=await formats.mergeAudioBooks(targetId,sourceId);
      mergeDialog.close();
      const added=Number(book.audioPartsAddedCount)||0,skipped=Number(book.audioPartsSkippedCount)||0;
      report('Audiolivros unidos em “'+book.name+'”: '+added+' parte(s) incorporada(s), '+skipped+' duplicata(s) idêntica(s) ignorada(s). Total: '+book.audioPartsCount+' partes.');
      window.LibriaCatalogo?.rememberPosition?.();
      location.href='./ouvir-livro.html?livro='+encodeURIComponent(book.id)+'&adicionadas='+encodeURIComponent(added)+'&ignoradas='+encodeURIComponent(skipped);
    }catch(error){report('Não foi possível unir os audiolivros: '+(error?.message||String(error)));}
    finally{$('audioMergeConfirm').disabled=false;}
  });

  [['epubFile','epub'],['audioFile','audio']].forEach(([inputId,format])=>{
    const input=$(inputId);
    input?.addEventListener('change',()=>handleImport(input,format));
  });
})();