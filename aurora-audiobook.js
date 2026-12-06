/* Reprodutor contínuo de audiolivros divididos em partes, com retomada global. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const audio=$('audio'),seek=$('audioSeek');
  const audioBook=$('audioBook3d'),audioCover=$('audioCover');
  const id=new URLSearchParams(location.search).get('livro');
  const formats=window.AuroraFormats;
  let book=null,parts=[],partIndex=0,objectURL='',lastSaved=0;
  let pendingSeek=null,pendingAutoplay=false,playbackSpeed=1,resumeMessage='';
  const status=text=>$('audioStatus').textContent=text;
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
  function updateAudioBookGeometry(){
    if(!audioBook)return;
    const imageRatio=audioCover?.naturalWidth&&audioCover?.naturalHeight
      ?audioCover.naturalWidth/audioCover.naturalHeight:0;
    const ratio=clamp(imageRatio||Number(book?.ratio)||.72,.59,.84);
    const halfDepth=window.AuroraBookGeometry?.cssHalfDepth({
      format:'audio',audioPartsCount:parts.length||book?.audioPartsCount||book?.audioParts?.length||1
    })??clamp(22+Math.sqrt(Math.max(1,parts.length||1))*.95,24,39);
    audioBook.style.setProperty('--book-ratio',String(ratio));
    audioBook.style.setProperty('--half-depth',halfDepth+'px');
    audioBook.style.setProperty('--depth',(halfDepth*2)+'px');
    audioBook.style.width='min('+(64*ratio/.72).toFixed(1)+'vw,'+Math.round(265*ratio/.72)+'px)';
  }
  audioCover?.addEventListener('load',updateAudioBookGeometry);
  const time=value=>{
    const seconds=Math.max(0,Math.floor(Number(value)||0));
    const h=Math.floor(seconds/3600),m=Math.floor(seconds%3600/60),s=seconds%60;
    return (h?h+':'+String(m).padStart(2,'0'):String(m))+':'+String(s).padStart(2,'0');
  };
  const currentPart=()=>parts[partIndex];
  const sync=()=>{
    if(Number.isFinite(audio.duration)){
      seek.max=String(audio.duration);seek.value=String(audio.currentTime||0);
      $('duration').textContent=time(audio.duration);
    }
    $('elapsed').textContent=time(audio.currentTime);
    $('play').textContent=audio.paused?'▶':'Ⅱ';
    $('play').setAttribute('aria-label',audio.paused?'Reproduzir':'Pausar');
    const part=currentPart();
    if($('audioPart'))$('audioPart').textContent=parts.length>1
      ?'Parte '+(partIndex+1)+' de '+parts.length+' • '+(part?.name||'Arquivo de áudio')
      :'Arquivo de áudio';
  };
  const save=(force=false,completed=false)=>{
    if(!book||(!force&&Date.now()-lastSaved<3500))return;
    lastSaved=Date.now();
    const now=Date.now();
    const duration=Number.isFinite(audio.duration)?audio.duration:0;
    const withinPart=duration>0?Math.min(1,(audio.currentTime||0)/duration):0;
    const percent=completed?100:Math.min(99,Math.floor(((partIndex+withinPart)/Math.max(1,parts.length))*100));
    formats.saveRecord('progress',{
      id:book.id,seconds:audio.currentTime||0,partIndex,partsCount:parts.length,
      percent,lastReadAt:now,updated:now
    }).catch(console.warn);
  };
  const setPart=(index,{seekTo=null,autoplay=false}={})=>{
    if(index<0||index>=parts.length)return;
    if(objectURL)URL.revokeObjectURL(objectURL);
    partIndex=index;
    const part=currentPart();
    if(!part?.data){status('A parte '+(index+1)+' não foi encontrada no armazenamento deste aparelho.');return;}
    objectURL=URL.createObjectURL(new Blob([part.data],{type:part.mime||book.mime||'audio/mpeg'}));
    pendingSeek=Number.isFinite(seekTo)&&seekTo>0?seekTo:null;
    pendingAutoplay=autoplay;
    audio.src=objectURL;
    audio.playbackRate=playbackSpeed;
    audio.load();
    sync();
    status('Preparando parte '+(index+1)+' de '+parts.length+'…');
  };
  $('play').addEventListener('click',async()=>{
    if(!audio.src)return;
    if(!audio.paused){audio.pause();return;}
    try{await audio.play();}catch(error){status('Não foi possível iniciar o áudio: '+error.message);}
  });
  $('skipBack').addEventListener('click',()=>{audio.currentTime=Math.max(0,audio.currentTime-15);sync();save(true);});
  $('skipAhead').addEventListener('click',()=>{audio.currentTime=Math.min(Number.isFinite(audio.duration)?audio.duration:Infinity,audio.currentTime+15);sync();save(true);});
  $('speed').addEventListener('change',event=>{
    playbackSpeed=Number(event.target.value)||1;audio.playbackRate=playbackSpeed;
    try{localStorage.setItem('aurora-audio-speed',event.target.value);}catch{}
  });
  seek.addEventListener('change',event=>{
    if(Number.isFinite(audio.duration)){audio.currentTime=Number(event.target.value);save(true);}
  });
  audio.addEventListener('loadedmetadata',async()=>{
    if(pendingSeek!==null&&Number.isFinite(audio.duration)){
      audio.currentTime=Math.min(pendingSeek,Math.max(0,audio.duration-.25));
    }
    pendingSeek=null;
    sync();
    if(pendingAutoplay){
      pendingAutoplay=false;
      try{await audio.play();}catch{status('A próxima parte está pronta. Toque em reproduzir para continuar.');}
    }else{
      status(resumeMessage||(parts.length>1
        ?'Pronto para ouvir. As partes serão reproduzidas em sequência e o progresso será salvo.'
        :'Pronto para ouvir. Seu progresso será salvo automaticamente.'));
      resumeMessage='';
    }
  });
  ['timeupdate','play','pause','seeked'].forEach(event=>audio.addEventListener(event,()=>{
    sync();
    if(event==='timeupdate')save(false);
    if(event==='pause'||event==='seeked')save(true);
  }));
  audio.addEventListener('ended',()=>{
    save(true);
    if(partIndex<parts.length-1){
      setPart(partIndex+1,{autoplay:true});
    }else{
      save(true,true);
      status('Audiolivro concluído. Todas as '+parts.length+' parte(s) foram reproduzidas.');
    }
  });
  audio.addEventListener('error',()=>{
    status('Não foi possível reproduzir a parte '+(partIndex+1)+' de '+parts.length+'. Verifique se o arquivo está íntegro e em formato compatível.');
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save(true);});
  window.addEventListener('pagehide',()=>{
    save(true);
    if(objectURL)URL.revokeObjectURL(objectURL);
  });
  // Quando o Android restaura o leitor pelo histórico/BFCache, recarrega o cadastro:
  // a lista em memória pode estar desatualizada após acrescentar novas faixas na Biblioteca.
  window.addEventListener('pageshow',event=>{
    if(!event.persisted||!id||!formats?.readRecord)return;
    (async()=>{
      const latest=await formats.readRecord('books',id);
      if(!latest||latest.format!=='audio')return;
      const latestParts=Array.isArray(latest.audioParts)&&latest.audioParts.length
        ?latest.audioParts.filter(part=>part?.data)
        :latest.data?[{name:latest.name,mime:latest.mime||'audio/mpeg',data:latest.data}]:[];
      if(!latestParts.length)return;
      const oldName=currentPart()?.name||'';
      const changed=latestParts.length!==parts.length||
        latestParts.some((part,index)=>part.name!==parts[index]?.name);
      if(!changed)return;
      const oldIndex=partIndex,oldSeconds=Number(audio.currentTime)||0,wasPlaying=!audio.paused;
      book=latest;
      parts=latestParts;
      const matchingIndex=oldName?parts.findIndex(part=>part.name===oldName):-1;
      const nextIndex=matchingIndex>=0?matchingIndex:clamp(oldIndex,0,parts.length-1);
      updateAudioBookGeometry();
      setPart(nextIndex,{seekTo:oldSeconds,autoplay:wasPlaying});
      status('Audiolivro atualizado: '+parts.length+' partes disponíveis.');
    })().catch(error=>status('Não foi possível atualizar as partes: '+(error?.message||String(error))));
  });
  (async()=>{
    try{
      if(!id)throw new Error('Nenhum audiolivro foi selecionado.');
      book=await formats.readRecord('books',id);
      if(!book||book.format!=='audio')throw new Error('O audiolivro não foi encontrado neste aparelho.');
      $('audioTitle').textContent=book.name;
      $('audioAuthor').textContent=book.author?'por '+book.author:'';
      $('audioPlaceholderTitle').textContent=book.name||'Audiolivro';
      $('audioPlaceholderAuthor').textContent=book.author||'LIBRIA - BOOK';
      audioBook?.setAttribute('aria-label','Livro em três dimensões: '+(book.name||'Audiolivro'));
      const volumeBack=audioBook?.querySelector('.volume-back');
      const volumeSpine=audioBook?.querySelector('.volume-spine');
      if(volumeBack&&book.back)volumeBack.style.backgroundImage='url('+JSON.stringify(book.back)+')';
      if(volumeSpine&&book.spine)volumeSpine.style.backgroundImage='url('+JSON.stringify(book.spine)+')';
      if(book.cover){
        audioCover.src=book.cover;
        audioCover.hidden=false;
        $('audioPlaceholder').hidden=true;
        if(audioCover.complete&&audioCover.naturalWidth)updateAudioBookGeometry();
      }else{
        audioCover.hidden=true;
        $('audioPlaceholder').hidden=false;
      }
      parts=Array.isArray(book.audioParts)&&book.audioParts.length
        ?book.audioParts.filter(part=>part?.data)
        :book.data?[{name:book.name,mime:book.mime||'audio/mpeg',data:book.data}]:[];
      updateAudioBookGeometry();
      if(!parts.length)throw new Error('Os arquivos de áudio deste livro não foram encontrados.');
      const params=new URLSearchParams(location.search);
      const addedParts=Math.max(0,Number(params.get('adicionadas'))||0);
      const skippedParts=Math.max(0,Number(params.get('ignoradas'))||0);
      if(addedParts||skippedParts){
        resumeMessage=addedParts+' nova(s) parte(s) adicionada(s)'+(skippedParts?' e '+skippedParts+' duplicata(s) idêntica(s) ignorada(s)':'')+'. Este audiolivro agora tem '+parts.length+' partes.';
      }
      playbackSpeed=Number(localStorage.getItem('aurora-audio-speed'))||1;
      if(Array.from($('speed').options).some(option=>Number(option.value)===playbackSpeed)){
        $('speed').value=String(playbackSpeed);audio.playbackRate=playbackSpeed;
      }else playbackSpeed=1;
      const saved=await formats.readRecord('progress',id).catch(()=>null);
      const savedIndex=Math.max(0,Math.min(parts.length-1,Number(saved?.partIndex)||0));
      const savedSeconds=Number(saved?.seconds)||0;
      if(saved&&(savedIndex>0||savedSeconds>0))resumeMessage='Continuando na parte '+(savedIndex+1)+' de '+parts.length+', de onde você parou.';
      setPart(savedIndex,{seekTo:savedSeconds});
    }catch(error){status('Não foi possível abrir o audiolivro: '+error.message);}
  })();
})();