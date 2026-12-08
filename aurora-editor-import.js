/* Importação a partir do editor: grava no acervo local e vincula o exemplar à estante aberta. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const dialog=$('editorImportDialog'),trigger=$('importTrigger');
  const category=$('importCategory'),section=$('editorImportSection');
  const status=$('pdfImportStatus'),txtInput=$('txtFile');
  const editor=document.body.classList.contains('new-shelf-page');
  if(!editor||!dialog||!trigger||!category||!section||!status)return;

  const report=message=>{status.hidden=false;status.textContent=message;};
  const readObject=key=>{
    const value=JSON.parse(localStorage.getItem(key)||'{}');
    if(!value||Array.isArray(value)||typeof value!=='object')throw new Error('O acervo local não pôde ser lido.');
    return Object.assign(Object.create(null),value);
  };
  const textName=fileName=>String(fileName||'Livro em texto').replace(/\.txt$/i,'').replace(/[_-]+/g,' ').trim()||'Livro em texto';

  function open(){
    window.LibriaGenres?.populate();
    category.value='todos';
    const shelves=[...$('shelfScene').querySelectorAll('.shelf-section')];
    section.replaceChildren(...shelves.map((_,index)=>new Option('Prateleira '+(index+1),String(index))));
    if(!section.options.length){
      report('Adicione uma prateleira antes de importar um livro.');
      return;
    }
    section.value='0';
    status.hidden=true;
    status.textContent='';
    dialog.showModal();
  }
  async function complete(book){
    if(!book?.id)return false;
    const key='arquivo:'+String(book.id);
    const added=await window.AuroraEstanteExemplares?.addBookToShelf(key,Number(section.value)||0);
    if(!added)throw new Error('O livro foi salvo no catálogo, mas não foi possível vinculá-lo à estante aberta.');
    dialog.close();
    const message='“'+(book.name||book.title||'Livro')+'” foi adicionado à estante e ao catálogo geral.';
    $('canvasToast').textContent=message;
    $('canvasToast').classList.add('show');
    document.dispatchEvent(new Event('aurora:library-data'));
    return true;
  }

  trigger.addEventListener('click',open);
  $('editorImportClose').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{
    if(event.target===dialog)dialog.close();
  });
  category.addEventListener('change',()=>window.LibriaGenres?.rememberImportSelection?.());

  txtInput?.addEventListener('change',async event=>{
    const file=event.target.files?.[0];
    if(!file)return;
    const chosenCategory=window.LibriaGenres?.selectedImportCategory()||category.value||'todos';
    trigger.disabled=true;
    try{
      report('Lendo o arquivo TXT…');
      const content=await file.text();
      if(!content.trim())throw new Error('O arquivo está vazio.');
      const books=readObject('aurora-books');
      const categories=readObject('aurora-txt-categories');
      let title=Object.entries(books).find(([,value])=>value===content)?.[0]||'';
      if(!title){
        const base=textName(file.name);
        const used=new Set(Object.keys(books).map(value=>String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()));
        title=base;
        for(let copy=2;used.has(title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase());copy++)title=base+' · cópia '+copy;
        books[title]=content;
        categories[title]=chosenCategory;
        const oldCategories=localStorage.getItem('aurora-txt-categories');
        try{
          localStorage.setItem('aurora-txt-categories',JSON.stringify(categories));
          localStorage.setItem('aurora-books',JSON.stringify(books));
        }catch(error){
          if(oldCategories===null)localStorage.removeItem('aurora-txt-categories');
          else localStorage.setItem('aurora-txt-categories',oldCategories);
          throw error;
        }
      }
      await window.AuroraEstanteExemplares.addBookToShelf('txt:'+title,Number(section.value)||0);
      dialog.close();
      $('canvasToast').textContent='“'+title+'” foi adicionado à estante e ao catálogo geral.';
      $('canvasToast').classList.add('show');
      document.dispatchEvent(new Event('aurora:library-data'));
    }catch(error){
      report('Não foi possível importar o TXT: '+(error?.message||String(error)));
    }finally{
      txtInput.value='';
      trigger.disabled=false;
    }
  });

  window.AuroraEditorImport={open,complete};
})();
