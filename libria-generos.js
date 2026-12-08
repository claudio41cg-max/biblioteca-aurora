/* Gêneros do LIBRIA - BOOK: catálogo inicial, personalização e gestão por perfil. */
(() => {
  'use strict';
  const STORAGE_KEY='libria-custom-genres-v1';
  const MANAGEMENT_KEY='libria-genre-management-v1';
  const IMPORT_SESSION_KEY='libria-import-category-session-v1';
  const TXT_CATEGORY_KEY='aurora-txt-categories';
  const SHELVES_KEY='aurora-estantes-personalizadas-v1';
  const LEGACY_SHELF_KEY='aurora-nova-estante-v1';
  const DEFAULTS=[
    {id:'romance',name:'Romance'},
    {id:'romance-adulto',name:'Romance adulto'},
    {id:'drama',name:'Drama'},
    {id:'suspense',name:'Suspense'},
    {id:'terror',name:'Terror'},
    {id:'fantasia',name:'Fantasia'},
    {id:'aventura',name:'Aventura'},
    {id:'ficcao',name:'Ficção'},
    {id:'literatura-brasileira',name:'Literatura brasileira'},
    {id:'literatura-estrangeira',name:'Literatura estrangeira'},
    {id:'desenvolvimento-pessoal',name:'Desenvolvimento pessoal'},
    {id:'psicologia',name:'Psicologia'},
    {id:'religioso',name:'Religioso'},
    {id:'cursos',name:'Cursos',groupOnly:true},
    {id:'outros',name:'Outros'},
    {id:'todos',name:'Todos',groupOnly:true}
  ];
  const LEGACY_IDS={adulto:'romance-adulto',brasileiros:'literatura-brasileira',filmes:'outros',veterinaria:'cursos'};
  const normalizeName=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const slug=value=>normalizeName(value).replace(/\s+/g,'-').slice(0,34)||'genero';
  const parse=(key,fallback)=>{
    try{const value=JSON.parse(localStorage.getItem(key)||'null');return value??fallback;}catch{return fallback;}
  };
  const readCustom=()=>{
    const value=parse(STORAGE_KEY,[]);
    return Array.isArray(value)?value.filter(item=>item&&typeof item.id==='string'&&typeof item.name==='string'&&item.name.trim()&&(!item.parentId||item.parentId==='cursos')):[];
  };
  const readManagement=()=>{
    const value=parse(MANAGEMENT_KEY,{});
    return {
      renamed:value&&value.renamed&&typeof value.renamed==='object'&&!Array.isArray(value.renamed)?value.renamed:{},
      deleted:Array.isArray(value?.deleted)?value.deleted.filter(id=>typeof id==='string'):[]
    };
  };
  const writeJSON=(key,value)=>localStorage.setItem(key,JSON.stringify(value));
  function emitChanged(){
    try{window.dispatchEvent(new Event('libria:genres-changed'));}catch{}
    try{window.dispatchEvent(new Event('aurora:library-data'));}catch{}
    try{window.dispatchEvent(new Event('aurora:shelf-books-changed'));}catch{}
  }
  function list(sampleBooks={}){
    const management=readManagement(),deleted=new Set(management.deleted);
    const deletedSampleBooks=DEFAULTS.filter(item=>deleted.has(item.id))
      .flatMap(item=>Array.isArray(sampleBooks[item.id])?sampleBooks[item.id]:[]);
    const defaults=DEFAULTS.filter(item=>!deleted.has(item.id)).map(item=>{
      const name=management.renamed[item.id]||item.name;
      const books=Array.isArray(sampleBooks[item.id])?sampleBooks[item.id]:[];
      return {...item,name,label:name,custom:false,books:item.id==='outros'?[...books,...deletedSampleBooks]:books};
    });
    const parentName=defaults.find(item=>item.id==='cursos')?.name||'Cursos';
    const custom=readCustom().filter(item=>!deleted.has(item.id)).map(item=>({
      id:item.id,name:item.parentId==='cursos'?parentName+' · '+item.name:item.name,
      label:item.name,parentId:item.parentId||null,groupOnly:false,custom:true,books:[]
    }));
    return defaults.concat(custom);
  }
  const topLevel=()=>list().filter(item=>!item.parentId);
  const courseAreas=()=>list().filter(item=>item.parentId==='cursos');
  function normalizeId(value){
    const id=String(value||''),normalized=LEGACY_IDS[id]||id;
    const management=readManagement();
    if(management.deleted.includes(normalized))return 'outros';
    return list().some(item=>item.id===normalized)?normalized:id;
  }
  function add(name,kind='genre'){
    const clean=String(name||'').trim().replace(/\s+/g,' ').slice(0,48);
    if(!clean)throw new Error('Digite um nome para a categoria.');
    const parentId=kind==='course'?'cursos':null;
    if(parentId&&!list().some(item=>item.id==='cursos'))throw new Error('A categoria Cursos não está disponível.');
    if(list().some(item=>(item.parentId||null)===parentId&&normalizeName(item.label||item.name)===normalizeName(clean))){
      throw new Error('Já existe uma categoria com esse nome.');
    }
    const prefix=parentId?'curso':'genero';
    const id=prefix+'-'+slug(clean)+'-'+Math.random().toString(36).slice(2,7);
    const record={id,name:clean,parentId,createdAt:Date.now()};
    const next=readCustom();next.push(record);writeJSON(STORAGE_KEY,next);
    emitChanged();
    return {...record,displayName:parentId?'Cursos · '+clean:clean};
  }
  function rename(id,name){
    const current=list().find(item=>item.id===id);
    if(!current)throw new Error('Este gênero não está disponível.');
    const clean=String(name||'').trim().replace(/\s+/g,' ').slice(0,48);
    if(!clean)throw new Error('Digite um nome para o gênero.');
    if(list().some(item=>item.id!==id&&(item.parentId||null)===(current.parentId||null)&&normalizeName(item.label||item.name)===normalizeName(clean))){
      throw new Error('Já existe um gênero com esse nome.');
    }
    if(current.custom){
      const next=readCustom().map(item=>item.id===id?{...item,name:clean}:item);
      writeJSON(STORAGE_KEY,next);
    }else{
      const management=readManagement();
      management.renamed[id]=clean;
      writeJSON(MANAGEMENT_KEY,management);
    }
    emitChanged();
    return list().find(item=>item.id===id);
  }
  function readObject(key){
    const value=parse(key,{});
    return value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  }
  async function remove(id){
    const current=list().find(item=>item.id===id);
    if(!current)throw new Error('Este gênero não está disponível.');
    if(id==='outros')throw new Error('O gênero Outros é necessário para receber livros quando outra categoria é excluída.');
    if(id==='todos')throw new Error('Todos é a categoria de livros ainda não classificados e não pode ser excluída.');
    const ids=id==='cursos'?['cursos',...courseAreas().map(item=>item.id)]:[id];
    const legacyIds=Object.entries(LEGACY_IDS).filter(([,target])=>ids.includes(target)).map(([legacy])=>legacy);
    const migrationIds=[...new Set([...ids,...legacyIds])];
    const idSet=new Set(migrationIds);
    const formats=window.AuroraFormats;
    if(!formats?.reclassifyCategories)throw new Error('O armazenamento de livros ainda não está disponível. Reabra a biblioteca e tente novamente.');
    const oldValues={
      custom:localStorage.getItem(STORAGE_KEY),
      management:localStorage.getItem(MANAGEMENT_KEY),
      txt:localStorage.getItem(TXT_CATEGORY_KEY),
      shelves:localStorage.getItem(SHELVES_KEY),
      legacy:localStorage.getItem(LEGACY_SHELF_KEY)
    };
    const customNext=readCustom().filter(item=>!idSet.has(item.id));
    const management=readManagement();
    const defaultIds=ids.filter(key=>DEFAULTS.some(item=>item.id===key));
    management.deleted=[...new Set([...management.deleted,...defaultIds])];
    for(const key of ids)delete management.renamed[key];
    const txt=readObject(TXT_CATEGORY_KEY);
    const textBooks=readObject('aurora-books');
    let movedText=0;
    for(const title of Object.keys(textBooks)){
      const category=txt[title]||window.AuroraShelf?.getCategory?.(undefined,title)||'';
      if(idSet.has(category)&&txt[title]!=='outros'){txt[title]='outros';movedText++;}
    }
    for(const [title,category] of Object.entries(txt)){
      if(idSet.has(category)&&txt[title]!=='outros'){txt[title]='outros';movedText++;}
    }
    const shelvesValue=parse(SHELVES_KEY,[]);
    const shelves=Array.isArray(shelvesValue)?shelvesValue.map(shelf=>{
      if(shelf&&idSet.has(shelf.genre))return {...shelf,genre:'outros'};
      return shelf;
    }):[];
    const updatedShelves=shelves.filter((shelf,index)=>shelf!==shelvesValue[index]).length;
    const legacy=parse(LEGACY_SHELF_KEY,null);
    const legacyNext=legacy&&typeof legacy==='object'&&!Array.isArray(legacy)&&idSet.has(legacy.genre)
      ?{...legacy,genre:'outros'}:legacy;
    const updatedLegacy=legacyNext!==legacy?1:0;
    let movedBooks=[];
    try{
      movedBooks=await formats.reclassifyCategories(migrationIds,'outros');
      writeJSON(STORAGE_KEY,customNext);
      writeJSON(MANAGEMENT_KEY,management);
      writeJSON(TXT_CATEGORY_KEY,txt);
      if(Array.isArray(shelvesValue))writeJSON(SHELVES_KEY,shelves);
      if(legacyNext!==legacy)writeJSON(LEGACY_SHELF_KEY,legacyNext);
    }catch(error){
      for(const [name,key] of [['custom',STORAGE_KEY],['management',MANAGEMENT_KEY],['txt',TXT_CATEGORY_KEY],['shelves',SHELVES_KEY],['legacy',LEGACY_SHELF_KEY]]){
        try{if(oldValues[name]===null)localStorage.removeItem(key);else localStorage.setItem(key,oldValues[name]);}catch{}
      }
      try{if(movedBooks.length)await formats.restoreBookRecords?.(movedBooks);}catch(rollbackError){console.error('Falha ao restaurar categorias de livros após erro.',rollbackError);}
      throw new Error('Não foi possível excluir o gênero com segurança. Nenhum livro deve ser perdido. '+(error?.message||''));
    }
    emitChanged();
    return {ids:migrationIds,movedBooks:movedBooks.length,movedText,updatedShelves:updatedShelves+updatedLegacy};
  }
  function readImportSelection(){
    try{const value=JSON.parse(sessionStorage.getItem(IMPORT_SESSION_KEY)||'null');return value&&typeof value.main==='string'?value:null;}catch{return null;}
  }
  function rememberImportSelection(){
    const main=document.getElementById('importCategory');
    if(!main)return false;
    try{
      if(!main.value){sessionStorage.setItem(IMPORT_SESSION_KEY,JSON.stringify({main:'todos',courseArea:''}));return true;}
      const area=document.getElementById('courseArea');
      sessionStorage.setItem(IMPORT_SESSION_KEY,JSON.stringify({main:normalizeId(main.value),courseArea:area?.value||''}));
      return true;
    }catch{return false;}
  }
  function restoreImportSelection(){
    const saved=readImportSelection();if(!saved)return;
    const main=document.getElementById('importCategory'),area=document.getElementById('courseArea');
    if(main&&Array.from(main.options||[]).some(option=>option.value===saved.main))main.value=saved.main;
    if(area&&saved.courseArea&&Array.from(area.options||[]).some(option=>option.value===saved.courseArea))area.value=saved.courseArea;
  }
  function selectedImportCategory(){
    const main=document.getElementById('importCategory');
    if(!main)return 'todos';
    rememberImportSelection();
    if(main.value==='cursos'){
      const area=document.getElementById('courseArea');
      const hasAreaPicker=!!document.getElementById('courseAreaWrap');
      return hasAreaPicker?(area?.value||''):'cursos';
    }
    return normalizeId(main.value);
  }
  function fillSelect(select,items,placeholder){
    if(!select)return;
    const previous=select.value;
    const isImport=select.id==='importCategory';
    const first=document.createElement('option');
    first.value=isImport?'todos':'';
    first.textContent=isImport?'Todos (sem gênero definido)':placeholder;
    const options=items.filter(item=>!isImport||item.id!=='todos').map(item=>{
      const option=document.createElement('option');option.value=item.id;option.textContent=item.name;return option;
    });
    select.replaceChildren(first,...options);
    if(items.some(item=>item.id===previous))select.value=previous;
    else if(isImport)select.value='todos';
  }
  function populate(){
    const main=document.getElementById('importCategory'),courseArea=document.getElementById('courseArea'),courseWrap=document.getElementById('courseAreaWrap');
    const importItems=courseWrap?topLevel():list();
    if(main)fillSelect(main,importItems,'Selecione o gênero...');
    if(courseArea)fillSelect(courseArea,courseAreas(),'Selecione a área ou o curso...');
    restoreImportSelection();
    for(const id of ['auroraShowCategory','bookCategory','shelfGenreInput']){
      const select=document.getElementById(id);if(select)fillSelect(select,list(),'Selecione o gênero...');
    }
    document.querySelectorAll('select[data-libria-category-select="all"]').forEach(select=>fillSelect(select,list(),select.dataset.placeholder||'Selecione o gênero...'));
    updateCourseVisibility();
  }
  function updateCourseVisibility(){
    const main=document.getElementById('importCategory'),wrap=document.getElementById('courseAreaWrap'),area=document.getElementById('courseArea');
    if(!main||!wrap)return;
    const visible=main.value==='cursos';wrap.hidden=!visible;if(area)area.required=visible;
  }
  function setupUI(){
    populate();
    const main=document.getElementById('importCategory');
    main?.addEventListener('change',()=>{updateCourseVisibility();rememberImportSelection();});
    document.getElementById('courseArea')?.addEventListener('change',rememberImportSelection);
    const addButton=document.getElementById('libriaAddGenreButton'),dialog=document.getElementById('libriaGenreDialog');
    const form=document.getElementById('libriaGenreForm'),kind=document.getElementById('libriaGenreKind'),name=document.getElementById('libriaGenreName');
    const status=document.getElementById('libriaGenreStatus'),cancel=document.getElementById('libriaGenreCancel');
    addButton?.addEventListener('click',()=>{
      if(!dialog)return;
      if(kind)kind.value=main?.value==='cursos'?'course':'genre';
      if(name)name.value='';if(status)status.textContent='';
      dialog.showModal();name?.focus();
    });
    cancel?.addEventListener('click',()=>dialog?.close());
    form?.addEventListener('submit',event=>{
      event.preventDefault();
      try{
        const record=add(name?.value,kind?.value||'genre');
        populate();
        if(record.parentId==='cursos'){
          if(main)main.value='cursos';
          const area=document.getElementById('courseArea');if(area)area.value=record.id;
          updateCourseVisibility();
        }else if(main)main.value=record.id;
        rememberImportSelection();
        if(status)status.textContent='Categoria “'+record.displayName+'” adicionada à sua biblioteca.';
        dialog?.close();
      }catch(error){if(status)status.textContent=error.message||'Não foi possível criar a categoria.';}
    });
    window.addEventListener('libria:genres-changed',populate);
  }
  window.LibriaGenres={defaults:DEFAULTS,list,topLevel,courseAreas,add,rename,remove,normalizeId,selectedImportCategory,populate,rememberImportSelection};
  if(typeof document!=='undefined'){
    setupUI();
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',populate,{once:true});
  }
})();
