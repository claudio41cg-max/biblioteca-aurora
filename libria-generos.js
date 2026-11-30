/* Gêneros do LIBRIA - BOOK: catálogo inicial enxuto e categorias próprias por perfil. */
(() => {
  'use strict';
  const STORAGE_KEY='libria-custom-genres-v1';
  const IMPORT_SESSION_KEY='libria-import-category-session-v1';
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
    {id:'outros',name:'Outros'}
  ];
  const LEGACY_IDS={
    adulto:'romance-adulto',
    brasileiros:'literatura-brasileira',
    filmes:'outros',
    veterinaria:'cursos'
  };
  const normalizeName=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const slug=value=>normalizeName(value).replace(/\s+/g,'-').slice(0,34)||'genero';
  function readImportSelection(){
    try{
      const value=JSON.parse(sessionStorage.getItem(IMPORT_SESSION_KEY)||'null');
      return value&&typeof value.main==='string'?value:null;
    }catch{return null;}
  }
  function rememberImportSelection(){
    const main=document.getElementById('importCategory');
    if(!main)return false;
    try{
      if(!main.value){sessionStorage.removeItem(IMPORT_SESSION_KEY);return true;}
      const area=document.getElementById('courseArea');
      sessionStorage.setItem(IMPORT_SESSION_KEY,JSON.stringify({
        main:normalizeId(main.value),courseArea:area?.value||''
      }));
      return true;
    }catch{return false;}
  }
  function restoreImportSelection(){
    const saved=readImportSelection();
    if(!saved)return;
    const main=document.getElementById('importCategory');
    const area=document.getElementById('courseArea');
    if(main&&Array.from(main.options||[]).some(option=>option.value===saved.main))main.value=saved.main;
    if(area&&saved.courseArea&&Array.from(area.options||[]).some(option=>option.value===saved.courseArea))area.value=saved.courseArea;
  }
  function readCustom(){
    try{
      const value=JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]');
      if(!Array.isArray(value))return [];
      return value.filter(item=>item&&typeof item.id==='string'&&typeof item.name==='string'&&
        item.name.trim()&&(!item.parentId||item.parentId==='cursos'));
    }catch{return [];}
  }
  function list(sampleBooks={}){
    const defaults=DEFAULTS.map(item=>({...item,books:Array.isArray(sampleBooks[item.id])?sampleBooks[item.id]:[]}));
    const custom=readCustom().map(item=>({
      id:item.id,
      name:item.parentId==='cursos'?'Cursos · '+item.name:item.name,
      label:item.name,
      parentId:item.parentId||null,
      groupOnly:false,
      custom:true,
      books:[]
    }));
    return defaults.concat(custom);
  }
  const topLevel=()=>list().filter(item=>!item.parentId);
  const courseAreas=()=>list().filter(item=>item.parentId==='cursos');
  function normalizeId(value){
    const id=String(value||'');
    const normalized=LEGACY_IDS[id]||id;
    return list().some(item=>item.id===normalized)?normalized:id;
  }
  function add(name,kind='genre'){
    const clean=String(name||'').trim().replace(/\s+/g,' ').slice(0,48);
    if(!clean)throw new Error('Digite um nome para a categoria.');
    const parentId=kind==='course'?'cursos':null;
    const existing=[...DEFAULTS,...readCustom().map(item=>({...item,parentId:item.parentId||null}))];
    if(existing.some(item=>(item.parentId||null)===parentId&&normalizeName(item.name)===normalizeName(clean))){
      throw new Error('Já existe uma categoria com esse nome.');
    }
    const prefix=parentId?'curso':'genero';
    const id=prefix+'-'+slug(clean)+'-'+Math.random().toString(36).slice(2,7);
    const record={id,name:clean,parentId,createdAt:Date.now()};
    const next=readCustom();
    next.push(record);
    try{localStorage.setItem(STORAGE_KEY,JSON.stringify(next));}
    catch(error){throw new Error('Não foi possível salvar a categoria neste perfil. Verifique o espaço disponível.');}
    try{window.dispatchEvent(new Event('libria:genres-changed'))}catch{}
    return {...record,displayName:parentId?'Cursos · '+clean:clean};
  }
  function selectedImportCategory(){
    const main=document.getElementById('importCategory');
    if(!main)return '';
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
    const first=document.createElement('option');
    first.value='';
    first.textContent=placeholder;
    const options=items.map(item=>{
      const option=document.createElement('option');
      option.value=item.id;
      option.textContent=item.name;
      return option;
    });
    select.replaceChildren(first,...options);
    if(items.some(item=>item.id===previous))select.value=previous;
  }
  function populate(){
    const main=document.getElementById('importCategory');
    const courseArea=document.getElementById('courseArea');
    const courseWrap=document.getElementById('courseAreaWrap');
    const importItems=courseWrap?topLevel():list();
    if(main)fillSelect(main,importItems,'Selecione o gênero...');
    if(courseArea)fillSelect(courseArea,courseAreas(),'Selecione a área ou o curso...');
    restoreImportSelection();
    for(const id of ['auroraShowCategory','bookCategory','shelfGenreInput']){
      const select=document.getElementById(id);
      if(select)fillSelect(select,list(),'Selecione o gênero...');
    }
    document.querySelectorAll('select[data-libria-category-select="all"]').forEach(select=>{
      fillSelect(select,list(),select.dataset.placeholder||'Selecione o gênero...');
    });
    updateCourseVisibility();
  }
  function updateCourseVisibility(){
    const main=document.getElementById('importCategory');
    const wrap=document.getElementById('courseAreaWrap');
    const area=document.getElementById('courseArea');
    if(!main||!wrap)return;
    const visible=main.value==='cursos';
    wrap.hidden=!visible;
    if(area)area.required=visible;
  }
  function setupUI(){
    populate();
    const main=document.getElementById('importCategory');
    main?.addEventListener('change',()=>{updateCourseVisibility();rememberImportSelection();});
    document.getElementById('courseArea')?.addEventListener('change',rememberImportSelection);
    const addButton=document.getElementById('libriaAddGenreButton');
    const dialog=document.getElementById('libriaGenreDialog');
    const form=document.getElementById('libriaGenreForm');
    const kind=document.getElementById('libriaGenreKind');
    const name=document.getElementById('libriaGenreName');
    const status=document.getElementById('libriaGenreStatus');
    const cancel=document.getElementById('libriaGenreCancel');
    addButton?.addEventListener('click',()=>{
      if(!dialog)return;
      if(kind)kind.value=main?.value==='cursos'?'course':'genre';
      if(name)name.value='';
      if(status)status.textContent='';
      dialog.showModal();
      name?.focus();
    });
    cancel?.addEventListener('click',()=>dialog?.close());
    form?.addEventListener('submit',event=>{
      event.preventDefault();
      try{
        const record=add(name?.value,kind?.value||'genre');
        populate();
        if(record.parentId==='cursos'){
          if(main)main.value='cursos';
          const area=document.getElementById('courseArea');
          if(area)area.value=record.id;
          updateCourseVisibility();
        }else if(main)main.value=record.id;
        rememberImportSelection();
        if(status)status.textContent='Categoria “'+record.displayName+'” adicionada à sua biblioteca.';
        dialog?.close();
      }catch(error){
        if(status)status.textContent=error.message||'Não foi possível criar a categoria.';
      }
    });
    window.addEventListener('libria:genres-changed',populate);
  }
  window.LibriaGenres={defaults:DEFAULTS,list,topLevel,courseAreas,add,normalizeId,selectedImportCategory,populate,rememberImportSelection};
  if(typeof document!=='undefined'){
    setupUI();
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',populate,{once:true});
  }
})();
