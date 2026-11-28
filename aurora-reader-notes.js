/* Caderno de leitura compartilhado por PDF, EPUB e TXT.
   Os dados ficam no armazenamento local do perfil ativo e entram no backup existente. */
(() => {
  'use strict';
  const body=document.body;
  const isEpub=body.classList.contains('epub-reader');
  const isPdf=!!document.getElementById('reader');
  if(!isEpub&&!isPdf)return;
  if(document.getElementById('libriaNotebookButton'))return;

  const params=new URLSearchParams(location.search);
  const storageKey=id=>'libria-reader-notebook-v1:'+encodeURIComponent(id);
  const makeId=()=>window.crypto?.randomUUID?.()||('note-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9));
  const cleanLocation=value=>({
    chapter:isEpub?Math.max(0,Math.floor(Number(value?.chapter)||0)):-1,
    page:Math.max(0,Math.floor(Number(value?.page)||0))
  });
  const sameLocation=(a,b)=>a&&b&&Number(a.chapter??-1)===Number(b.chapter??-1)&&Number(a.page)===Number(b.page);
  let bookData={id:'',bookmarks:[],notes:[]};
  let panelOpenState=false;

  function currentBookId(){
    if(isEpub){
      const txt=params.get('txt');
      return txt?'txt:'+txt:(params.get('livro')||'');
    }
    return window.__auroraSelectedBook?.id||params.get('livro')||'';
  }
  function currentLocation(){
    if(isEpub){
      const value=window.LibriaEPUBReader?.getLocation?.();
      if(value&&Number.isFinite(Number(value.page)))return cleanLocation(value);
      const match=(document.getElementById('readLocation')?.textContent||'').match(/(\d+)\s*\//);
      return cleanLocation({chapter:0,page:Math.max(0,Number(match?.[1]||1)-1)});
    }
    const number=Number(document.getElementById('pageNumber')?.value||
      (document.getElementById('count')?.textContent||'1').split('/')[0])||1;
    return cleanLocation({page:number-1});
  }
  function locationLabel(location){
    return isEpub?'Capítulo '+(location.chapter+1)+' · página '+(location.page+1):'Página '+(location.page+1);
  }
  function readData(){
    const id=currentBookId();
    if(!id)return false;
    if(bookData.id===id)return true;
    bookData={id,bookmarks:[],notes:[]};
    try{
      const saved=JSON.parse(localStorage.getItem(storageKey(id))||'{}');
      if(Array.isArray(saved.bookmarks))bookData.bookmarks=saved.bookmarks.filter(item=>item&&Number.isFinite(Number(item.page))).map(item=>({...item,...cleanLocation(item)}));
      if(Array.isArray(saved.notes))bookData.notes=saved.notes.filter(item=>item&&Number.isFinite(Number(item.page))&&typeof item.text==='string').map(item=>({...item,...cleanLocation(item)}));
    }catch(error){console.warn('Não foi possível ler o caderno deste livro:',error);}
    return true;
  }
  function persist(){
    try{
      localStorage.setItem(storageKey(bookData.id),JSON.stringify({
        version:1,bookmarks:bookData.bookmarks.slice(-500),notes:bookData.notes.slice(-1000)
      }));
      return true;
    }catch(error){
      setStatus('O aparelho não conseguiu guardar esta anotação. Verifique o espaço disponível.');
      console.warn('Falha ao salvar o caderno de leitura:',error);
      return false;
    }
  }

  const style=document.createElement('style');
  style.textContent="\n    .libria-notebook-backdrop{position:fixed;inset:0;z-index:10020;display:grid;place-items:center;padding:14px;background:rgba(7,10,9,.78);backdrop-filter:blur(8px)}\n    .libria-notebook-backdrop[hidden]{display:none}\n    .libria-notebook-card{width:min(100%,520px);max-height:min(90dvh,820px);overflow:auto;padding:18px;background:linear-gradient(155deg,#26362f,#18231f 72%);border:1px solid #b18b5d;border-radius:19px;box-shadow:0 24px 70px #000b;color:#f3e6d1;font:14px/1.45 system-ui,-apple-system,Arial,sans-serif}\n    .libria-notebook-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px}\n    .libria-notebook-head h2{margin:0;color:#f0d4a9;font:normal 24px Georgia,serif}\n    .libria-notebook-card button,.libria-notebook-card select,.libria-notebook-card textarea{font:inherit}\n    .libria-notebook-card button{border:1px solid #9e805c;border-radius:9px;padding:8px 11px;background:#34483e;color:#f3dfc1;cursor:pointer}\n    .libria-notebook-card button.primary{background:linear-gradient(145deg,#d9b582,#bc915d);border-color:#f0d3a3;color:#2d2116;font-weight:700}\n    .libria-notebook-card button:disabled{opacity:.5;cursor:default}\n    .libria-notebook-close{min-width:40px}\n    .libria-notebook-location{margin:0 0 14px;color:#d8c3a2;font:12px Georgia,serif}\n    .libria-notebook-section{padding:13px 0;border-top:1px solid #c8ab7b35}\n    .libria-notebook-section h3{margin:0 0 9px;color:#ecd2ac;font:17px Georgia,serif}\n    .libria-notebook-field{display:grid;gap:5px;margin:10px 0;color:#e7d7bd;font-size:12px}\n    .libria-notebook-field textarea,.libria-notebook-field select{width:100%;box-sizing:border-box;border:1px solid #92795a;border-radius:9px;background:#121d19;color:#f6ead7;padding:10px;resize:vertical}\n    .libria-notebook-field textarea{min-height:72px}\n    .libria-notebook-field textarea:focus,.libria-notebook-field select:focus{outline:2px solid #d8b47f;outline-offset:1px}\n    .libria-notebook-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:9px}\n    .libria-notebook-hint{margin:6px 0;color:#b9b09e;font-size:11px;line-height:1.45}\n    .libria-notebook-status{min-height:18px;margin:8px 0 0;color:#e7c68f;font-size:12px}\n    .libria-notebook-list{display:grid;gap:8px}\n    .libria-notebook-empty{margin:0;color:#b9b09e;font-size:12px}\n    .libria-notebook-entry{padding:10px;border:1px solid #c7aa7938;border-left:3px solid var(--note-color,#caa36c);border-radius:9px;background:#ffffff08}\n    .libria-notebook-entry p{margin:0 0 7px;white-space:pre-wrap;overflow-wrap:anywhere}\n    .libria-notebook-entry .quote{color:#ead3aa;font:italic 13px Georgia,serif}\n    .libria-notebook-entry .entry-location{margin-bottom:5px;color:#b9b09e;font-size:10px}\n    .libria-notebook-entry-actions{display:flex;gap:6px;flex-wrap:wrap}\n    .libria-notebook-entry-actions button{padding:5px 8px;font-size:11px}\n    .libria-notebook-toolbar{width:38px;min-width:38px;height:35px;padding:0!important;border:1px solid #967c5c!important;border-radius:10px!important;background:#344037!important;color:#f0d6b1!important;font:18px Georgia,serif!important}\n    @media(max-width:420px){.libria-notebook-card{padding:14px;border-radius:15px}.libria-notebook-head h2{font-size:21px}}\n  ";
  document.head.append(style);

  const backdrop=document.createElement('div');
  backdrop.className='libria-notebook-backdrop';
  backdrop.hidden=true;
  backdrop.setAttribute('role','dialog');
  backdrop.setAttribute('aria-modal','true');
  backdrop.setAttribute('aria-labelledby','libriaNotebookTitle');
  const card=document.createElement('div');
  card.className='libria-notebook-card';
  const head=document.createElement('header');
  head.className='libria-notebook-head';
  const title=document.createElement('h2');
  title.id='libriaNotebookTitle';
  title.textContent='Caderno de leitura';
  const close=document.createElement('button');
  close.type='button';close.className='libria-notebook-close';close.textContent='Fechar';close.setAttribute('aria-label','Fechar caderno');
  head.append(title,close);
  const locationText=document.createElement('p');
  locationText.className='libria-notebook-location';
  const markerSection=document.createElement('section');
  markerSection.className='libria-notebook-section';
  const markerTitle=document.createElement('h3');markerTitle.textContent='Marcadores de página';
  const markerActions=document.createElement('div');markerActions.className='libria-notebook-actions';
  const addMarker=document.createElement('button');addMarker.type='button';addMarker.className='primary';addMarker.textContent='＋ Salvar esta página';
  const markerList=document.createElement('div');markerList.className='libria-notebook-list';
  markerSection.append(markerTitle,markerActions,markerList);markerActions.append(addMarker);

  const noteSection=document.createElement('section');
  noteSection.className='libria-notebook-section';
  const noteTitle=document.createElement('h3');noteTitle.textContent='Anotação desta página';
  const quoteLabel=document.createElement('label');quoteLabel.className='libria-notebook-field';quoteLabel.textContent='Trecho destacado (opcional)';
  const quote=document.createElement('textarea');quote.rows=2;quote.maxLength=1600;quote.placeholder='Cole aqui um trecho que deseja guardar…';
  quoteLabel.append(quote);
  const selectionButton=document.createElement('button');selectionButton.type='button';selectionButton.textContent='Usar trecho selecionado';
  selectionButton.hidden=!isPdf;
  const quoteHint=document.createElement('p');quoteHint.className='libria-notebook-hint';
  quoteHint.textContent='O trecho fica guardado junto à anotação. A página original do livro não é modificada.';
  const noteLabel=document.createElement('label');noteLabel.className='libria-notebook-field';noteLabel.textContent='Minha anotação';
  const noteText=document.createElement('textarea');noteText.rows=4;noteText.maxLength=5000;noteText.placeholder='Registre uma ideia, dúvida ou comentário…';
  noteLabel.append(noteText);
  const colorLabel=document.createElement('label');colorLabel.className='libria-notebook-field';colorLabel.textContent='Cor da marcação';
  const color=document.createElement('select');
  [['gold','Dourado'],['green','Verde'],['blue','Azul'],['rose','Rosa']].forEach(([value,label])=>{const option=document.createElement('option');option.value=value;option.textContent=label;color.append(option);});
  colorLabel.append(color);
  const noteActions=document.createElement('div');noteActions.className='libria-notebook-actions';
  const saveNote=document.createElement('button');saveNote.type='button';saveNote.className='primary';saveNote.textContent='Salvar anotação';
  const deleteNote=document.createElement('button');deleteNote.type='button';deleteNote.textContent='Excluir anotação';deleteNote.hidden=true;
  const noteList=document.createElement('div');noteList.className='libria-notebook-list';
  const noteStatus=document.createElement('p');noteStatus.className='libria-notebook-status';noteStatus.setAttribute('role','status');noteStatus.setAttribute('aria-live','polite');
  noteActions.append(saveNote,deleteNote);
  noteSection.append(noteTitle,quoteLabel,selectionButton,quoteHint,noteLabel,colorLabel,noteActions,noteStatus,noteList);
  card.append(head,locationText,markerSection,noteSection);
  backdrop.append(card);
  document.body.append(backdrop);

  const button=document.createElement('button');
  button.id='libriaNotebookButton';button.type='button';button.className='libria-notebook-toolbar';
  button.textContent='✎';button.title='Caderno de leitura';button.setAttribute('aria-label','Abrir caderno de leitura');
  const host=isEpub?document.querySelector('.reader-top'):document.querySelector('.readerhead-actions');
  if(host)host.append(button);

  function setStatus(message){noteStatus.textContent=message;}
  function resetForm(){
    const location=currentLocation();
    const note=bookData.notes.find(item=>sameLocation(item,location));
    quote.value=note?.quote||'';
    noteText.value=note?.text||'';
    color.value=note?.color||'gold';
    deleteNote.hidden=!note;
    locationText.textContent=locationLabel(location)+' · '+(note?'anotação existente':'sem anotação nesta página');
    setStatus('');
  }
  function makeActionButton(label,action,id){
    const item=document.createElement('button');
    item.type='button';item.textContent=label;item.dataset.noteAction=action;item.dataset.noteId=id;
    return item;
  }
  function renderLists(){
    const location=currentLocation();
    markerList.replaceChildren();
    const markers=bookData.bookmarks.slice().sort((a,b)=>(a.chapter-b.chapter)||(a.page-b.page));
    if(!markers.length){const empty=document.createElement('p');empty.className='libria-notebook-empty';empty.textContent='Nenhum marcador salvo ainda.';markerList.append(empty);}
    markers.forEach(item=>{
      const entry=document.createElement('div');entry.className='libria-notebook-entry';
      const label=document.createElement('p');label.textContent=item.label||locationLabel(item);
      const actions=document.createElement('div');actions.className='libria-notebook-entry-actions';
      actions.append(makeActionButton('Ir para página','jump-marker',item.id),makeActionButton('Remover','delete-marker',item.id));
      entry.append(label,actions);markerList.append(entry);
    });
    noteList.replaceChildren();
    const notes=bookData.notes.slice().sort((a,b)=>(b.updatedAt||b.createdAt||0)-(a.updatedAt||a.createdAt||0));
    if(!notes.length){const empty=document.createElement('p');empty.className='libria-notebook-empty';empty.textContent='Suas anotações aparecerão aqui.';noteList.append(empty);}
    notes.forEach(item=>{
      const entry=document.createElement('article');entry.className='libria-notebook-entry';
      entry.style.setProperty('--note-color',({gold:'#caa36c',green:'#7cb58a',blue:'#75a9d7',rose:'#d58ca4'})[item.color]||'#caa36c');
      const place=document.createElement('p');place.className='entry-location';place.textContent=locationLabel(item);
      if(item.quote){const excerpt=document.createElement('p');excerpt.className='quote';excerpt.textContent='“'+item.quote+'”';entry.append(excerpt);}
      if(item.text){const bodyText=document.createElement('p');bodyText.textContent=item.text;entry.append(bodyText);}
      const actions=document.createElement('div');actions.className='libria-notebook-entry-actions';
      actions.append(makeActionButton('Ir para página','jump-note',item.id),makeActionButton('Excluir','delete-note',item.id));
      entry.prepend(place);entry.append(actions);noteList.append(entry);
    });
    const exists=bookData.bookmarks.some(item=>sameLocation(item,location));
    addMarker.textContent=exists?'✓ Página marcada':'＋ Salvar esta página';
    addMarker.disabled=exists;
  }
  function refreshPanel(){
    if(!readData()){setStatus('Não foi possível identificar o livro aberto.');return;}
    resetForm();renderLists();
  }
  function openPanel(){
    if(!readData()){setStatus('Não foi possível identificar o livro aberto.');return;}
    panelOpenState=true;backdrop.hidden=false;button.setAttribute('aria-expanded','true');
    refreshPanel();close.focus();
  }
  function closePanel(){
    panelOpenState=false;backdrop.hidden=true;button.setAttribute('aria-expanded','false');button.focus();
  }
  function jumpTo(item){
    const location=cleanLocation(item);
    if(isEpub){
      if(typeof window.LibriaEPUBReader?.goTo==='function')window.LibriaEPUBReader.goTo(location.chapter,location.page);
      else window.dispatchEvent(new CustomEvent('libria:reader-jump',{detail:location}));
    }else{
      const field=document.getElementById('pageNumber');
      const goto=document.getElementById('goto');
      if(field&&goto){field.value=String(location.page+1);goto.click();}
    }
    closePanel();
  }

  button.addEventListener('click',openPanel);
  close.addEventListener('click',closePanel);
  backdrop.addEventListener('click',event=>{if(event.target===backdrop)closePanel();});
  addMarker.addEventListener('click',()=>{
    const location=currentLocation();
    if(bookData.bookmarks.some(item=>sameLocation(item,location)))return;
    bookData.bookmarks.push({id:makeId(),...location,label:locationLabel(location),createdAt:Date.now()});
    if(persist()){renderLists();locationText.textContent=locationLabel(location)+' · marcador salvo';}
  });
  selectionButton.addEventListener('click',()=>{
    const selected=window.getSelection?.()?.toString()?.trim()||'';
    if(!selected){setStatus('Selecione um trecho no modo Texto adaptado do PDF e tente novamente.');return;}
    quote.value=selected.slice(0,1600);setStatus('Trecho selecionado adicionado ao caderno.');
  });
  saveNote.addEventListener('click',()=>{
    const location=currentLocation();
    const excerpt=quote.value.trim(),text=noteText.value.trim();
    if(!excerpt&&!text){setStatus('Escreva uma anotação ou guarde um trecho antes de salvar.');return;}
    const existing=bookData.notes.find(item=>sameLocation(item,location));
    const value={id:existing?.id||makeId(),...location,quote:excerpt,text,color:color.value,createdAt:existing?.createdAt||Date.now(),updatedAt:Date.now()};
    if(existing)Object.assign(existing,value);else bookData.notes.push(value);
    if(persist()){renderLists();deleteNote.hidden=false;locationText.textContent=locationLabel(location)+' · anotação salva';setStatus('Anotação salva neste perfil.');}
  });
  deleteNote.addEventListener('click',()=>{
    const location=currentLocation();
    bookData.notes=bookData.notes.filter(item=>!sameLocation(item,location));
    if(persist()){quote.value='';noteText.value='';deleteNote.hidden=true;renderLists();locationText.textContent=locationLabel(location)+' · anotação removida';setStatus('Anotação removida do caderno.');}
  });
  markerList.addEventListener('click',event=>{
    const action=event.target.closest('[data-note-action]');
    if(!action)return;
    const item=bookData.bookmarks.find(value=>value.id===action.dataset.noteId);
    if(!item)return;
    if(action.dataset.noteAction==='jump-marker'){jumpTo(item);return;}
    if(action.dataset.noteAction==='delete-marker'){
      bookData.bookmarks=bookData.bookmarks.filter(value=>value.id!==item.id);
      if(persist())renderLists();
    }
  });
  noteList.addEventListener('click',event=>{
    const action=event.target.closest('[data-note-action]');
    if(!action)return;
    const item=bookData.notes.find(value=>value.id===action.dataset.noteId);
    if(!item)return;
    if(action.dataset.noteAction==='jump-note'){jumpTo(item);return;}
    if(action.dataset.noteAction==='delete-note'){
      bookData.notes=bookData.notes.filter(value=>value.id!==item.id);
      if(persist()){renderLists();resetForm();}
    }
  });
  document.addEventListener('keydown',event=>{if(panelOpenState&&event.key==='Escape')closePanel();});
  window.addEventListener('pagehide',()=>{if(panelOpenState)persist();});
})();
