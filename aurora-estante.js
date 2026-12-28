(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\b(e|de|da|do|dos|das)\b/g,'').replace(/[^a-z0-9]/g, '');
  const sampleBooks = {
    romance:[['Orgulho e Preconceito','Jane Austen'],['Razão e Sensibilidade','Jane Austen'],['A Moreninha','Joaquim M. de Macedo'],['Senhora','José de Alencar']],
    'romance-adulto':[['Entre Velas e Segredos','Conto original'],['Noites de Verão','Conto original'],['Desejo e Distância','Conto original'],['Cartas ao Entardecer','Conto original']],
    ficcao:[['A Máquina do Tempo','H. G. Wells'],['A Ilha Misteriosa','Jules Verne'],['Viagem ao Centro da Terra','Jules Verne'],['Frankenstein','Mary Shelley']],
    'literatura-brasileira':[['Dom Casmurro','Machado de Assis'],['Memórias Póstumas','Machado de Assis'],['O Cortiço','Aluísio Azevedo'],['Iracema','José de Alencar']]
  };
  const categories = window.LibriaGenres?.list(sampleBooks) || [];
  const demo = 'Este volume é uma amostra visual da Biblioteca Aurora.\n\nA obra integral ainda não foi adicionada. Importe o seu PDF ou TXT para ler o livro completo com a capa original.\n\nOs seus arquivos ficam guardados neste aparelho.\n\nBoa leitura!';
  const safeRead = (key, fallback) => {
    try {return JSON.parse(localStorage.getItem(key) || '') || fallback;} catch {return fallback;}
  };
  const knownCategories = new Map();
  categories.forEach(cat => cat.books.forEach(([title]) => knownCategories.set(normalize(title),cat.id)));
  const guessCategory = title => {
    const name = normalize(title);
    if (knownCategories.has(name)) return knownCategories.get(name);
    if (/orgulho|preconceito|sensibilidade|austen|moreninha|senhora|romance|amor/.test(name)) return 'romance';
    if (/desejo|picante|seducao|erotico|sensual|noitesdeverao/.test(name)) return 'romance-adulto';
    if (/domcasmurro|cortico|iracema|memoriaspostumas|machadodeassis/.test(name)) return 'literatura-brasileira';
    return 'ficcao';
  };
  const getCategory = (category,title) => {
    const resolved=window.LibriaGenres?.normalizeId(category)||category;
    return categories.some(c=>c.id===resolved) ? resolved : guessCategory(title);
  };
  const hash = input => Array.from(input).reduce((sum,ch)=>((sum*31+ch.charCodeAt(0))|0),7)>>>0;
  function readLocalBooks() {
    const hidden=safeRead('aurora-hidden-books',[]);
    return {
      saved:safeRead('aurora-books',{}),
      txtCategories:safeRead('aurora-txt-categories',{}),
      hiddenTitles:new Set(Array.isArray(hidden)?hidden:[])
    };
  }
  function localBooks(category,{saved,txtCategories}) {
    // O catálogo inicial contém somente conteúdo realmente salvo pelo usuário.
    // Os livros de demonstração continuam servindo como metadados dos gêneros,
    // mas nunca são inseridos nas prateleiras nem exibidos na abertura do app.
    return Object.keys(saved)
      .filter(name=>getCategory(txtCategories[name],name)===category.id)
      .map(title=>({title,author:'Meu arquivo',source:'txt'}));
  }
  // Só os campos necessários para desenhar a lombada. O arquivo do livro fica no IndexedDB.
  function importedItem(book,progress) {
    const source=book.format||'pdf';
    const name=book.name||'Livro sem título';
    const title=window.AuroraTitles?.display(window.AuroraBookInfo?.find(name)?.title||name)||name;
    const author=book.author||'';
    const coverSource=book.coverSource||'original';
    let cover=book.cover||'';
    if(coverSource==='generated'&&title!==name&&window.AuroraFormats?.createDigitalCover){
      try { cover=window.AuroraFormats.createDigitalCover(title,author,source); }
      catch(error){ console.warn('Não foi possível atualizar a capa ilustrativa.',error); }
    }
    return {id:book.id,name,title,author,source,cover,coverSource,
      spine:book.spine||'',spineAspect:book.spineAspect||0,ratio:book.ratio||.72,total:book.total||0,
      audioPartsCount:Number(book.audioPartsCount)||book.audioParts?.length||0,
      category:getCategory(book.category,name),created:Number(book.created)||0,bookmarked:Number.isInteger(progress?.bookmark)};
  }
  function makeSpine(item) {
    const seed = hash(item.title);
    const displayTitle=window.AuroraTitles?.display(item.title)||item.title;
    const button = document.createElement('button');
    button.className = 'book-spine';
    button.type = 'button';
    button.dataset.title = normalize(displayTitle);
    button.dataset.rawTitle = item.title;
    button.dataset.author = item.author || '';
    button.dataset.source = item.source || 'demo';
    button.dataset.created=String(Number(item.created||item.addedAt)||0);
    if(item.id!=null)button.dataset.bookId=item.id;
    if(item.cover&&item.source!=='demo')button.dataset.coverSource=item.coverSource||'original';
    button.title = displayTitle + (item.source === 'demo' ? ' • livro demonstrativo' : ' • tocar para pegar');
    button.setAttribute('aria-label', 'Pegar ' + displayTitle);
    const realPDF=['pdf','epub','audio'].includes(item.source)||
      (item.source!=='demo'&&Boolean(item.cover||item.spine));
    const pilotTitle=realPDF&&item.cover?[
      [/cinquentatonscinza|fiftyshadesofgrey/,'Cinquenta Tons de Cinza'],
      [/cinquentatonsmaisescuros|cinquentatonsescuros|fiftyshadesdarker/,'Cinquenta Tons Mais Escuros'],
      [/cinquentatonsliberdade|fiftyshadesfreed/,'Cinquenta Tons de Liberdade'],
      [/iracema/,'Iracema']
    ].find(([pattern])=>pattern.test(normalize(displayTitle+' '+item.title)))?.[1]||'':'';
    const fiftyShadesPilot=['Cinquenta Tons de Cinza','Cinquenta Tons Mais Escuros','Cinquenta Tons de Liberdade'].includes(pilotTitle);
    const pilotScale=fiftyShadesPilot?.92:1;
    const geometry=window.AuroraBookGeometry;
    const sizeScale=geometry?.coverScale(item)||1;
    const bookHeight=Math.round((realPDF?160+seed%17:151+seed%24)*pilotScale*sizeScale);
    const estimatedWidth=Math.round((realPDF
      ?(geometry?.shelfWidth(item,bookHeight)||Math.max(35,Math.min(58,29+Math.sqrt(Math.max(1,Number(item.total)||180))*.95)))
      :37+seed%13)*pilotScale);
    const naturalWidthBase=estimatedWidth;
    const naturalWidth=Math.round(naturalWidthBase*(fiftyShadesPilot && !item.spine ? .85 : 1));
    const format=Math.max(.59,Math.min(.84,Number(item.ratio)||.72));
    button.style.setProperty('--book-width',naturalWidth+'px');
    button.style.setProperty('--book-height',bookHeight+'px');
    button.style.setProperty('--cover-width',Math.round(bookHeight*format)+'px');
    button.style.setProperty('--premium-height',((seed%25)-5)+'px');
    button.style.setProperty('--premium-width',((seed%11)-3)+'px');
    // Inclinação individual leve: volumes apoiados, não uma fila de réguas.
    button.style.setProperty('--premium-yaw',(-(seed%8)-3)+'deg');
    button.style.setProperty('--premium-lean',(((seed>>3)%7)-3)*.42+'deg');
    button.style.setProperty('--tilt',((seed%5)-2)*.35+'deg');
    button.style.setProperty('--spine-pos',((seed%8)/7*100)+'%');
    if(realPDF && item.spine){
      button.dataset.realSpine='true';
      button.style.backgroundImage='url('+JSON.stringify(item.spine)+')';
    } else if(realPDF && item.cover){
      button.dataset.coverDerived='true';
      button.style.backgroundImage='url('+JSON.stringify(item.cover)+')';
    }
    // A capa é uma face distinta do volume. EPUB sem imagem recebe uma capa
    // identificada como ilustrativa, nunca apresentada como capa original.
    if(realPDF && item.cover){
      const cover=document.createElement('span');
      cover.className='shelf-book-cover';
      cover.setAttribute('aria-hidden','true');
      const image=document.createElement('img');
      image.src=item.cover;
      image.alt='';
      image.loading='lazy';
      image.decoding='async';
      cover.append(image);
      button.append(cover);
      const pages=document.createElement('span');
      pages.className='shelf-book-pages';
      pages.setAttribute('aria-hidden','true');
      button.append(pages);
      button.dataset.hasRealCover='true';
    }
    const label=document.createElement('span');
    label.className='spine-title';
    label.textContent=pilotTitle||displayTitle.replace(/[-_]+/g,' ');
    button.append(label);
    if (item.source && item.source !== 'demo') {
      const source = document.createElement('span');
      source.className='spine-source';
      source.textContent=item.source.toUpperCase();
      button.append(source);
    }
    if (item.bookmarked) {
      const marker=document.createElement('span');
      marker.className='spine-bookmark';
      marker.textContent='◆';
      button.append(marker);
    }
    const hitArea=document.createElement('span');
    hitArea.className='shelf-book-hit-area';
    hitArea.setAttribute('aria-hidden','true');
    button.append(hitArea);
    window.AuroraBookActions?.mark(button);
    return button;
  }
  function refreshCount(category) {
    const row=$('shelf-'+category);
    const count=$('count-'+category);
    if (row && count) count.textContent=row.querySelectorAll(':scope > .book-spine:not([data-aurora-shelved="no"])').length+' livros';
  }
  function draw() {
    const library=$('library');
    library.replaceChildren();
    categories.forEach((category,index) => {
      const section=document.createElement('section');
      section.className='category';
      section.id='category-'+category.id;
      section.classList.add('shelf-premium');
      const header=document.createElement('div');
      header.className='section-title';
      const title=document.createElement('h2');
      title.textContent=category.name;
      const count=document.createElement('span');
      count.className='count';
      count.id='count-'+category.id;
      const catalogButton=document.createElement('button');
      catalogButton.type='button';
      catalogButton.className='aurora-catalog-trigger';
      catalogButton.textContent='Catálogos';
      catalogButton.dataset.catalogCategory=category.id;
      catalogButton.setAttribute('aria-label','Abrir catálogo de '+category.name);
      catalogButton.addEventListener('click',()=>window.AuroraCatalogos?.open(category.id));
      header.append(title,catalogButton,count);
      const cabinet=document.createElement('div');
      cabinet.className='cabinet cabinet-'+index;
      const row=document.createElement('div');
      row.className='bookrow';
      row.id='shelf-'+category.id;
      row.setAttribute('aria-label','Livros de '+category.name);
      for (const book of localBooks(category,localState)) row.append(localBookButton(book));
      cabinet.append(row);
      const lip=document.createElement('div');
      lip.className='shelf-lip';
      cabinet.append(lip);
      section.append(header,cabinet);
      library.append(section);
      refreshCount(category.id);
    });
    document.dispatchEvent(new Event('aurora:shelves-drawn'));
  }
  function persistHidden(){
    try{localStorage.setItem('aurora-hidden-books',JSON.stringify([...hiddenTitles]));}catch{}
  }
  function hideTitle(title){hiddenTitles.add(normalize(title));persistHidden();}
  function removeTextBook(title){
    if(!Object.prototype.hasOwnProperty.call(texts,title))return false;
    delete texts[title];delete saved[title];delete txtCategories[title];
    localStorage.setItem('aurora-books',JSON.stringify(saved));
    localStorage.setItem('aurora-txt-categories',JSON.stringify(txtCategories));
    localStorage.removeItem('aurora-page:'+title);
    localStorage.removeItem('aurora-page-v2:'+title);
    hideTitle(title);
    return true;
  }
  window.AuroraShelf={categories,normalize,guessCategory,getCategory,makeSpine,importedItem,readLocalBooks,localBooks,refreshCount,draw,hideTitle,removeTextBook};
  if(!$('library'))return;
  const localState=readLocalBooks();
  const {saved,txtCategories,hiddenTitles}=localState;
  const texts=Object.assign({},saved);
  window.addEventListener('libria:genres-changed',()=>{
    const next=window.LibriaGenres?.list(sampleBooks)||[];
    categories.splice(0,categories.length,...next);
    knownCategories.clear();
    categories.forEach(cat=>cat.books.forEach(([title])=>knownCategories.set(normalize(title),cat.id)));
    draw();
  });

  const importTrigger=$('importTrigger'),importMenu=$('importMenu'),importCategory=$('importCategory');
  function toggleMenu(open) {
    importMenu.hidden=!open;
    importTrigger.setAttribute('aria-expanded',String(open));
    if(open&&importCategory){
      importCategory.value='todos';
      window.LibriaGenres?.rememberImportSelection?.();
    }
  }
  importTrigger.addEventListener('click',()=>toggleMenu(importMenu.hidden));
  document.addEventListener('click',event=>{
    if (!$('importArea').contains(event.target)) toggleMenu(false);
  });
  document.addEventListener('keydown',event=>{
    if (event.key==='Escape') toggleMenu(false);
  });
  function localBookButton(book){
    const {title,author,source}=book;
    const button=makeSpine(book);
    const imported=source==='txt';
    const readBook=()=>imported
      ?location.href=(window.LibriaReaderReturn?.decorate('./ler-epub.html?txt='+encodeURIComponent(title)+'&v=8')||'./ler-epub.html?txt='+encodeURIComponent(title)+'&v=8')
      :openText(title);
    button.addEventListener('click',()=>{
      if(!window.AuroraShelfViewer?.open){readBook();return;}
      window.AuroraShelfViewer.open(button,{
        id:source+':'+title,format:source,title,name:title,author,
        category:button.parentElement?.id.slice('shelf-'.length)||getCategory(txtCategories[title],title),
        total:Math.max(1,Math.ceil((texts[title]||demo).length/560)),ratio:.72,
        cover:'',coverSource:'generated',openReader:readBook,
        updateCategory:imported?next=>{
          const categories=readTextObject('aurora-txt-categories');
          categories[title]=next;
          localStorage.setItem('aurora-txt-categories',JSON.stringify(categories));
          txtCategories[title]=next;
        }:undefined
      });
    });
    return button;
  }
  function readTextObject(key){
    const value=JSON.parse(localStorage.getItem(key)||'{}');
    if(!value||Array.isArray(value)||typeof value!=='object')throw new Error('O acervo de texto não pôde ser lido.');
    return Object.assign(Object.create(null),value);
  }
  function persistTextCopy(base,content,category){
    const books=readTextObject('aurora-books');
    const categories=readTextObject('aurora-txt-categories');
    const used=new Set(Object.keys(books).map(normalize));
    let title=base;
    for(let copy=2;used.has(normalize(title));copy++)title=base+' · cópia '+copy;
    const previous=localStorage.getItem('aurora-txt-categories');
    categories[title]=category;
    books[title]=content;
    localStorage.setItem('aurora-txt-categories',JSON.stringify(categories));
    try{localStorage.setItem('aurora-books',JSON.stringify(books));}
    catch(error){
      if(previous===null)localStorage.removeItem('aurora-txt-categories');
      else localStorage.setItem('aurora-txt-categories',previous);
      throw error;
    }
    Object.assign(saved,books);
    Object.assign(texts,books);
    Object.assign(txtCategories,categories);
    return title;
  }
  $('txtFile').addEventListener('change',async event=>{
    const file=event.target.files?.[0];
    if (!file) return;
    const category=window.LibriaGenres?.selectedImportCategory()||importCategory.value||'todos';
    const status=$('pdfImportStatus');
    const base=file.name.replace(/\.txt$/i,'').replace(/[_-]+/g,' ').trim()||'Livro em texto';
    try {
      const content=await file.text();
      if (!content.trim()) throw new Error('O arquivo está vazio.');
      const existing=Object.entries(saved).find(([,value])=>value===content);
      if(existing){status.hidden=false;status.textContent='Este conteúdo já está no catálogo como “'+existing[0]+'”. Nenhuma cópia foi criada.';return;}
      const title=await window.AuroraBookActions.withLibraryLock(()=>persistTextCopy(base,content,category));
      const row=$('shelf-'+category);
      const button=localBookButton({title,author:'Meu arquivo',source:'txt'});
      const sample=Array.from(row?.querySelectorAll('[data-source="demo"]')||[])
        .find(node=>node.dataset.title===normalize(title));
      if(sample)sample.replaceWith(button);
      else row?.append(button);
      refreshCount(category);
      toggleMenu(false);
      status.hidden=false;
      status.textContent='“'+title+'” foi adicionado ao catálogo. Escolha uma estante quando quiser.';
      window.LibriaCatalogo?.open();
    } catch(error) {
      alert('Não foi possível importar o TXT: '+(error.message||error));
    } finally {event.target.value='';}
  });

  let current='',chunks=[],pageIndex=0,startX=0;
  const txtStep=()=>window.innerWidth>=700?2:1;
  const txtPrefs=(()=>{
    try{return Object.assign({size:17,theme:'sepia'},JSON.parse(localStorage.getItem('aurora-txt-reader-settings-v1')||'{}'));}
    catch{return {size:17,theme:'sepia'};}
  })();
  txtPrefs.size=Math.max(14,Math.min(24,Number(txtPrefs.size)||17));
  if(!['sepia','claro','noite'].includes(txtPrefs.theme))txtPrefs.theme='sepia';
  function applyTxtPrefs(){
    $('overlay').style.setProperty('--txt-font-size',txtPrefs.size+'px');
    $('overlay').dataset.txtTheme=txtPrefs.theme;
    $('txtFontSize').value=String(txtPrefs.size);
    $('txtFontSizeValue').textContent=String(txtPrefs.size);
    $('txtTheme').value=txtPrefs.theme;
    try{localStorage.setItem('aurora-txt-reader-settings-v1',JSON.stringify(txtPrefs));}catch{}
  }
  applyTxtPrefs();
  function toggleTxtPrefs(show){
    $('txtReaderPrefs').hidden=!show;
    $('txtSettingsButton').setAttribute('aria-expanded',String(show));
  }
  $('txtSettingsButton').addEventListener('click',()=>toggleTxtPrefs($('txtReaderPrefs').hidden));
  $('txtPrefsClose').addEventListener('click',()=>toggleTxtPrefs(false));
  $('txtFontSize').addEventListener('input',event=>{txtPrefs.size=Number(event.target.value);applyTxtPrefs();});
  $('txtTheme').addEventListener('change',event=>{txtPrefs.theme=event.target.value;applyTxtPrefs();});
  let txtSpeech=false,txtHighlight=null;
  const clearTxtHighlight=()=>{if(txtHighlight){txtHighlight.forEach(h=>h.clear());txtHighlight=null;}};
  const say = () => {txtSpeech=false;clearTxtHighlight();window.LibriaVoz?.stop();if('speechSynthesis' in window) speechSynthesis.cancel();};
  function openText(title) {
    current=title;
    const full=texts[title] || demo;
    chunks=full.match(/[\s\S]{1,560}/g) || [''];
    const restored=localStorage.getItem('aurora-page-v2:'+title);
    const old=localStorage.getItem('aurora-page:'+title);
    const stored=restored===null?Number(old||0)*2:Number(restored);
    pageIndex=Math.max(0,Math.min(Number.isFinite(stored)?stored:0,chunks.length-1));
    $('readerTitle').textContent=title;
    $('overlay').classList.add('show');
    $('overlay').setAttribute('aria-hidden','false');
    document.body.style.overflow='hidden';
    showText();
  }
  function showText(animate=false) {
    const step=txtStep();
    $('left').textContent=chunks[pageIndex] || '';
    $('right').hidden=step===1;
    $('right').textContent=step===2?(chunks[pageIndex+1]||''):'';
    $('count').textContent=step===2?(pageIndex+1)+'–'+Math.min(pageIndex+2,chunks.length)+' de '+chunks.length:(pageIndex+1)+' / '+chunks.length;
    if(animate) {
      const paper=step===1?$('left'):$('right');
      paper.classList.remove('flip');
      void paper.offsetWidth;
      paper.classList.add('flip');
    }
    localStorage.setItem('aurora-page-v2:'+current,String(pageIndex));
  }
  function turn(amount) {
    const next=pageIndex+amount*txtStep();
    if(next<0 || next>=chunks.length) return;
    pageIndex=next;
    const wasSpeaking=txtSpeech;
    if(wasSpeaking){window.LibriaVoz?.stop();if('speechSynthesis' in window)speechSynthesis.cancel();clearTxtHighlight();}
    showText(true);
    if(wasSpeaking)startTxtNarration();
    window.AuroraPageSound?.play();
  }
  function closeText() {
    $('overlay').classList.remove('show');
    $('overlay').setAttribute('aria-hidden','true');
    document.body.style.overflow='';
    toggleTxtPrefs(false);
    say();
  }
  $('close').addEventListener('click',closeText);
  $('prev').addEventListener('click',()=>turn(-1));
  $('next').addEventListener('click',()=>turn(1));
  function startTxtNarration(){
    const leftText=chunks[pageIndex]||'';
    const rightText=txtStep()===2?(chunks[pageIndex+1]||''):'';
    const text=(leftText+' '+rightText).trim();
    if(!text){txtSpeech=false;return;}
    txtSpeech=true;
    txtFloat?.show();
    clearTxtHighlight();
    /* destaque nas letras das duas folhas */
    const leftWords=leftText.trim()?leftText.trim().split(/\s+/).length:0;
    const hlLeft=window.LibriaVoz?.highlightWords($('left'),leftText);
    const hlRight=rightText.trim()?window.LibriaVoz?.highlightWords($('right'),rightText):null;
    txtHighlight=[hlLeft,hlRight].filter(Boolean);
    if(window.LibriaVoz?.prefetch){
      const nextText=(chunks[pageIndex+txtStep()]||'')+' '+(txtStep()===2?(chunks[pageIndex+txtStep()+1]||''):'');
      if(nextText.trim())void window.LibriaVoz.prefetch(nextText);
    }
    const onend=()=>{
      if(!txtSpeech)return;
      if(window.LibriaVoz?.getAuto()&&pageIndex+txtStep()<chunks.length){turn(1);return;}
      say();
    };
    const onword=index=>{
      if(index<leftWords)hlLeft?.setWord(index);
      else hlRight?.setWord(index-leftWords);
    };
    if(window.LibriaVoz){window.LibriaVoz.speak(text,{rate:.9,onword,onend});return;}
    if (!('speechSynthesis' in window)) {txtSpeech=false;return;}
    const utterance=new SpeechSynthesisUtterance(text);
    utterance.lang='pt-BR';utterance.rate=.9;
    utterance.onend=onend;utterance.onerror=onend;
    speechSynthesis.speak(utterance);
  }
  $('listen').addEventListener('click',()=>{
    say();
    startTxtNarration();
  });
  /* Um botão só: modo automático (continua folha a folha até parar). */
  const txtAutoButton=document.createElement('button');
  txtAutoButton.type='button';
  txtAutoButton.className='btn libria-voz-auto';
  const paintTxtAuto=()=>{
    const on=!!window.LibriaVoz?.getAuto();
    txtAutoButton.textContent=on?'▶ Automático: ligado':'▶ Automático: desligado';
    txtAutoButton.setAttribute('aria-pressed',String(on));
  };
  txtAutoButton.addEventListener('click',()=>{
    const on=window.LibriaVoz?window.LibriaVoz.setAuto(!window.LibriaVoz.getAuto()):false;
    paintTxtAuto();
    if(on&&!txtSpeech)startTxtNarration();
  });
  paintTxtAuto();
  $('stop').after(txtAutoButton);
  window.LibriaVoz?.mountControls(txtAutoButton);
  const txtFloat=window.LibriaVoz?.mountFloating($('openbook'),{onPlay:startTxtNarration,onStop:say});
  $('stop').addEventListener('click',say);
  $('openbook').addEventListener('touchstart',event=>startX=event.touches[0].clientX,{passive:true});
  $('openbook').addEventListener('touchend',event=>{
    const distance=event.changedTouches[0].clientX-startX;
    if(Math.abs(distance)>55) turn(distance<0?1:-1);
  },{passive:true});
  window.addEventListener('resize',()=>{if($('overlay').classList.contains('show'))showText();});
  document.addEventListener('keydown',event=>{
    if(!$('overlay').classList.contains('show')) return;
    if(event.key==='ArrowRight') turn(1);
    if(event.key==='ArrowLeft') turn(-1);
    if(event.key==='Escape') closeText();
  });
  draw();
  if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
