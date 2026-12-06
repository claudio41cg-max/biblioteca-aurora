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
  const importFile=async(file,format,chosenCategory)=>{
    if(file.size>600*1024*1024)throw new Error('Este arquivo ultrapassa 600 MB. Escolha um arquivo menor.');
    if(format==='epub'&&!/\.epub$/i.test(file.name))throw new Error('Selecione um arquivo .epub.');
    if(format==='audio'&&!/\.(mp3|m4a|m4b)$/i.test(file.name))throw new Error('Selecione um arquivo MP3, M4A ou M4B.');
    report('Lendo a capa e os dados de '+file.name+'…');
    const data=await file.arrayBuffer();
    let details;
    if(format==='epub'){
      const epub=await formats.openEpub(data);
      details={name:window.AuroraTitles?.display(epub.title||formats.cleanName(file.name))||epub.title||formats.cleanName(file.name),author:epub.author,
        description:epub.description,cover:epub.cover,back:epub.back,spine:epub.spineImage,spineAspect:epub.spineAspect,total:epub.spine.length,
        coverSource:epub.cover?'original':'generated'};
    }else{
      details=await formats.audioMetadata(data,file.name);
      details.name=window.AuroraTitles?.display(details.title||formats.cleanName(file.name))||details.title||formats.cleanName(file.name);
      details.total=Math.max(130,Math.floor(data.byteLength/50000));
    }
    const duplicate=await formats.inspectDuplicate?.({name:details.name,author:details.author||'',format,data});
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
      description:details.description||'',format,mime:file.type|| (format==='audio'?'audio/mpeg':'application/epub+zip'),
      data,cover,coverSource:details.coverSource||(details.cover?'original':'generated'),back:details.back||'',editionArtVersion:1,coverCheckedVersion:52,backChecked:true,spine:details.spine||'',spineAspect:details.spineAspect||0,total:details.total,ratio,category:chosenCategory,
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
  const importAudioFiles=async(files,chosenCategory,titleOverride='')=>{
    const selected=Array.from(files||[]);
    if(!selected.length)return null;
    if(selected.length>100)throw new Error('Selecione no máximo 100 partes por audiolivro.');
    const totalBytes=selected.reduce((sum,file)=>sum+Number(file.size||0),0);
    if(totalBytes>600*1024*1024)throw new Error('O conjunto ultrapassa 600 MB. Divida a importação em um audiolivro por vez.');
    if(selected.some(file=>!/\.(mp3|m4a|m4b)$/i.test(file.name)))throw new Error('Todos os arquivos precisam ser MP3, M4A ou M4B.');
    const parts=[];
    let details=null;
    for(let index=0;index<selected.length;index++){
      const file=selected[index];
      if(!file.size)throw new Error('O arquivo '+file.name+' está vazio.');
      report('Lendo parte '+(index+1)+' de '+selected.length+': '+file.name);
      const data=await file.arrayBuffer();
      const part={name:file.name,mime:audioMime(file),size:file.size,data};
      parts.push(part);
      if(index===0)details=await formats.audioMetadata(data,file.name);
    }
    const suggested=selected.length>1?formats.audioPartsTitle(selected[0].name):formats.cleanName(selected[0].name);
    const name=String(titleOverride||'').trim()||(selected.length===1?(details.title||suggested):suggested)||details.title||'Audiolivro';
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
      spine:details.spine||'',spineAspect:details.spineAspect||0,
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
  const renderAudioParts=()=>{
    audioPartsList.replaceChildren();
    reviewFiles.forEach((file,index)=>{
      const row=document.createElement('li');
      const name=document.createElement('span');
      name.className='audio-part-name';name.textContent=file.name;
      const controls=document.createElement('span');
      controls.className='audio-part-controls';
      const up=document.createElement('button');
      up.type='button';up.textContent='↑';up.dataset.audioMove='up';up.dataset.audioIndex=String(index);
      up.disabled=index===0;up.setAttribute('aria-label','Mover '+file.name+' para cima');
      const down=document.createElement('button');
      down.type='button';down.textContent='↓';down.dataset.audioMove='down';down.dataset.audioIndex=String(index);
      down.disabled=index===reviewFiles.length-1;down.setAttribute('aria-label','Mover '+file.name+' para baixo');
      controls.append(up,down);row.append(name,controls);audioPartsList.append(row);
    });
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
    }
    $('audioPartsCount').textContent=reviewFiles.length+' arquivos selecionados • '+(total/1024/1024).toFixed(1)+' MB. '+(append?'As partes serão acrescentadas ao cadastro escolhido.':'Confirme a ordem antes de importar.');
    $('confirmAudioParts').textContent=append?'Adicionar '+reviewFiles.length+' partes ao audiolivro':'Importar '+reviewFiles.length+' partes como 1 audiolivro';
    renderAudioParts();
    if(!audioPartsDialog?.showModal){
      const accepted=window.confirm((append?'Adicionar ':'Importar ')+reviewFiles.length+' arquivos '+(append?'ao audiolivro escolhido?':'em um único audiolivro? A ordem será numérica pelo nome.'));
      return accepted?{files:reviewFiles.slice(),title:append?'':$('audioPartsTitle').value.trim(),targetId:append?targetSelect.value:''}:null;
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
      const confirm=()=>finish({files:reviewFiles.slice(),title:append?'':$('audioPartsTitle').value.trim(),targetId:append?targetSelect.value:''});
      $('cancelAudioParts').addEventListener('click',cancel);
      $('confirmAudioParts').addEventListener('click',confirm);
      audioPartsDialog.addEventListener('cancel',cancel);
      audioPartsDialog.showModal();
    });
  };

  const handleImport=async(input,format)=>{
    const files=Array.from(input.files||[]);
    if(!files.length)return;
    const chosenCategory=window.LibriaGenres?.selectedImportCategory()||category.value;
    if(!chosenCategory){
      report('Escolha o gênero e, se selecionou Cursos, escolha também a área ou o curso.');
      input.value='';return;
    }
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
      report('“'+book.name+'” foi adicionado ao catálogo como um único livro. Escolha uma estante quando quiser.');
      window.LibriaCatalogo?.rememberPosition?.();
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
    if(selected.length>100)throw new Error('Selecione até 100 arquivos por lote. Você poderá acrescentar quantos lotes forem necessários.');
    const totalBytes=selected.reduce((sum,file)=>sum+Number(file.size||0),0);
    if(totalBytes>200*1024*1024)throw new Error('Para proteger a memória do celular, cada lote deve ter até 200 MB. Continue com outro lote depois.');
    if(selected.some(file=>!/\.(mp3|m4a|m4b)$/i.test(file.name)))throw new Error('Todos os arquivos precisam ser MP3, M4A ou M4B.');
    if(selected.some(file=>!file.size))throw new Error('Um dos arquivos selecionados está vazio.');
    if(navigator.storage?.estimate){
      const estimate=await navigator.storage.estimate().catch(()=>null);
      const available=Number(estimate?.quota)-Number(estimate?.usage||0);
      if(Number.isFinite(available)&&available>0&&totalBytes*1.12>available)
        throw new Error('O espaço disponível do aplicativo pode ser insuficiente para este lote. Libere espaço no aparelho e tente novamente.');
    }
    const parts=[];
    for(let index=0;index<selected.length;index++){
      const file=selected[index];
      report('Preparando parte '+(index+1)+' de '+selected.length+': '+file.name);
      parts.push({name:file.name,mime:audioMime(file),size:file.size,data:await file.arrayBuffer()});
    }
    report('Acrescentando '+parts.length+' parte(s) ao audiolivro existente…');
    return formats.appendAudioParts(targetId,parts);
  };

  $('audioAppendFile')?.addEventListener('change',async event=>{
    const input=event.target,files=Array.from(input.files||[]);
    if(!files.length)return;
    try{
      const review=await reviewAudioParts(files,{append:true});
      if(!review)return;
      trigger.disabled=true;
      const book=await appendAudioFiles(review.files,review.targetId);
      if(!book)return;
      const persisted=await formats.readRecord('books',book.id);
      const persistedCount=Array.isArray(persisted?.audioParts)
        ?persisted.audioParts.filter(part=>part?.data).length
        :(persisted?.data?1:0);
      if(!persisted||persistedCount!==book.audioPartsCount){
        throw new Error('A gravação não foi confirmada. O audiolivro original foi preservado; tente novamente com um lote menor.');
      }
      clearSelectedCover();
      report('Lote confirmado. “'+persisted.name+'” agora tem '+persistedCount+' parte(s) em um único cadastro.');
      window.LibriaCatalogo?.rememberPosition?.();
      location.href='./ouvir-livro.html?livro='+encodeURIComponent(persisted.id)+'&adicionadas='+encodeURIComponent(review.files.length);
    }catch(error){report('Não foi possível acrescentar as partes: '+(error?.message||String(error)));}
    finally{input.value='';trigger.disabled=false;}
  });

  const mergeDialog=$('audioMergeDialog'),mergeTarget=$('audioMergeTarget'),mergeSource=$('audioMergeSource');
  const fillMergeChoices=books=>{
    books=[...books].sort((a,b)=>(Number(a.created)||0)-(Number(b.created)||0));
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
    const targetId=mergeTarget.value,sourceId=mergeSource.value;
    if(!targetId||!sourceId||targetId===sourceId){report('Escolha dois audiolivros diferentes.');return;}
    const target=mergeTarget.selectedOptions[0]?.textContent||'audiolivro principal';
    const source=mergeSource.selectedOptions[0]?.textContent||'outro audiolivro';
    if(!window.confirm('Unir as partes de “'+source+'” em “'+target+'”? O cadastro de origem será removido; nenhuma faixa será apagada se a união for concluída.'))return;
    $('audioMergeConfirm').disabled=true;
    try{
      const book=await formats.mergeAudioBooks(targetId,sourceId);
      mergeDialog.close();
      report('Audiolivros unidos. “'+book.name+'” agora tem '+book.audioPartsCount+' parte(s) em um único cadastro.');
      window.LibriaCatalogo?.rememberPosition?.();
      location.href='./index.html?catalogo=1&importado='+encodeURIComponent(book.id);
    }catch(error){report('Não foi possível unir os audiolivros: '+(error?.message||String(error)));}
    finally{$('audioMergeConfirm').disabled=false;}
  });

  [['epubFile','epub'],['audioFile','audio']].forEach(([inputId,format])=>{
    const input=$(inputId);
    input?.addEventListener('change',()=>handleImport(input,format));
  });
})();