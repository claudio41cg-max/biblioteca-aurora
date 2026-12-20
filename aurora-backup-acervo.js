/* Backup e restauração local do acervo LIBRIA - BOOK. Nenhum dado é enviado à rede. */
(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const format='libria-acervo-backup';
  const version=2;
  const DB_NAME='aurora-pdf-library';
  const DB_VERSION=2;
  const allowed=key=>/^(aurora-|libria-|shelf-)/i.test(String(key||''))&&!['libria-active-profile-v1','libria-profiles-v1'].includes(String(key||''));
  const profileIdentityKey=key=>['libria-profile-v1','aurora-perfil-nome'].includes(String(key||''));
  const status=$('backupStatus');
  const exportButton=$('exportLibraryBackup');
  const restoreButton=$('restoreLibraryBackup');
  const input=$('restoreLibraryFile');
  const progress=$('backupProgress');
  const report=message=>{if(status)status.textContent=message;};
  const showProgress=value=>{if(progress){progress.hidden=false;progress.value=Math.max(0,Math.min(100,value));}};
  function openDatabase(){
    return new Promise((resolve,reject)=>{
      const request=indexedDB.open(DB_NAME,DB_VERSION);
      request.onupgradeneeded=()=>{
        const db=request.result;
        if(!db.objectStoreNames.contains('books'))db.createObjectStore('books',{keyPath:'id'});
        if(!db.objectStoreNames.contains('progress'))db.createObjectStore('progress',{keyPath:'id'});
      };
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error||new Error('Não foi possível abrir o banco de livros.'));
      request.onblocked=()=>reject(new Error('Feche outras abas do LIBRIA - BOOK e tente novamente.'));
    });
  }
  function readAll(db,store){
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(store,'readonly'),request=tx.objectStore(store).getAll();
      request.onsuccess=()=>resolve(request.result||[]);
      request.onerror=()=>reject(request.error||new Error('Falha ao ler '+store+'.'));
      tx.onabort=()=>reject(tx.error||new Error('Leitura interrompida.'));
    });
  }
  function readLocalStorage(){
    const values=[];
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);
      if(allowed(key)&&!profileIdentityKey(key))values.push([key,localStorage.getItem(key)]);
    }
    return values;
  }
  function bytesOf(value){
    if(value instanceof ArrayBuffer)return new Uint8Array(value);
    if(ArrayBuffer.isView(value))return new Uint8Array(value.buffer,value.byteOffset,value.byteLength);
    return null;
  }
  function countRecords(db,store){
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(store,'readonly'),request=tx.objectStore(store).count();
      request.onsuccess=()=>resolve(Number(request.result)||0);
      request.onerror=()=>reject(request.error||new Error('Falha ao contar '+store+'.'));
      tx.onabort=()=>reject(tx.error||new Error('Contagem interrompida.'));
    });
  }
  function readEach(db,store,onValue){
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(store,'readonly'),request=tx.objectStore(store).openCursor();
      request.onsuccess=()=>{
        const cursor=request.result;
        if(!cursor){resolve();return;}
        try{onValue(cursor.value);cursor.continue();}
        catch(error){try{tx.abort();}catch{};reject(error);}
      };
      request.onerror=()=>reject(request.error||new Error('Falha ao percorrer '+store+'.'));
      tx.onabort=()=>reject(tx.error||new Error('Leitura interrompida.'));
    });
  }
  function safeFilename(){
    const date=new Date().toISOString().slice(0,10);
    return 'LIBRIA-BOOK-backup-'+date+'.zip';
  }
  async function exportBackup(){
    if(!window.JSZip)throw new Error('O módulo de compactação não carregou. Atualize a página e tente novamente.');
    exportButton.disabled=true;restoreButton.disabled=true;showProgress(0);
    try{
      report('Lendo livros, progresso e personalizações deste aparelho…');
      const localStorageEntries=readLocalStorage();
      const db=await openDatabase();
      const [progressRecords,bookCount]=await Promise.all([readAll(db,'progress'),countRecords(db,'books')]);
      const zip=new JSZip();
      const books=[];
      let totalBytes=0,index=0;
      const writeBinary=(path,value,label)=>{
        if(value instanceof Blob){
          // JSZip aceita Blob diretamente. Evita criar um ArrayBuffer adicional
          // para cada PDF/EPUB/áudio grande durante a preparação do backup.
          zip.file(path,value,{binary:true,compression:'STORE'});totalBytes+=value.size;return path;
        }
        const bytes=bytesOf(value);
        if(bytes){zip.file(path,bytes,{binary:true,compression:'STORE'});totalBytes+=bytes.byteLength;return path;}
        if(value!==undefined&&value!==null)throw new Error('O formato binário de um livro não pôde ser incluído no backup: '+label);
        return null;
      };
      try{
        // Cursor em vez de getAll(): os Blobs de todos os livros não ficam
        // simultaneamente retidos numa segunda lista em memória.
        await readEach(db,'books',item=>{
          const record={...item};
          const data=record.data;
          delete record.data;
          const basePath='books/'+String(index+1).padStart(6,'0');
          const dataPath=data!==undefined&&data!==null?writeBinary(basePath+'.bin',data,item.name||item.id):null;
          if(Array.isArray(record.audioParts)){
            record.audioParts=record.audioParts.map((part,partIndex)=>{
              const partRecord={...part},partData=partRecord.data;
              delete partRecord.data;
              const partDataPath=partIndex===0&&dataPath?dataPath:
                partData!==undefined&&partData!==null
                  ?writeBinary(basePath+'-parte-'+String(partIndex+1).padStart(3,'0')+'.bin',partData,item.name||item.id)
                  :null;
              return {...partRecord,dataPath:partDataPath};
            });
          }
          books.push({record,dataPath});
          index++;
          showProgress(5+Math.round(35*index/Math.max(1,bookCount)));
        });
      }finally{db.close();}
      showProgress(40);
      if(totalBytes>300*1024*1024&&!window.confirm('O backup contém aproximadamente '+(totalBytes/1024/1024).toFixed(0)+' MB de arquivos. A criação pode exigir bastante memória do celular. Deseja continuar?'))return;
      const manifest={
        format,version,application:'LIBRIA - BOOK',createdAt:new Date().toISOString(),
        localStorage:localStorageEntries,books,progress:progressRecords,
        summary:{books:books.length,progress:progressRecords.length,localStorageKeys:localStorageEntries.length,binaryBytes:totalBytes}
      };
      zip.file('libria-backup.json',JSON.stringify(manifest));
      report('Compactando backup. Mantenha esta tela aberta…');
      const blob=await zip.generateAsync({type:'blob',compression:'STORE',streamFiles:true},metadata=>{
        showProgress(40+Math.round(metadata.percent*.55));
        if(metadata.percent%20<1)report('Preparando arquivo de backup: '+Math.round(metadata.percent)+'%…');
      });
      showProgress(100);
      const filename=safeFilename();
      const file=new File([blob],filename,{type:'application/zip'});
      let shared=false;
      if(navigator.canShare&&navigator.share&&navigator.canShare({files:[file]})){
        try{
          await navigator.share({files:[file],title:'Backup do LIBRIA - BOOK',text:'Cópia de segurança da minha biblioteca do LIBRIA - BOOK.'});
          shared=true;
        }catch(error){
          if(error&&error.name==='AbortError'){
            report('Compartilhamento cancelado: o backup não foi salvo. Toque em Exportar backup e escolha o Google Drive para guardar a cópia fora do telefone.');
            return;
          }
          shared=false;
        }
      }
      if(!shared){
        const url=URL.createObjectURL(blob),anchor=document.createElement('a');
        anchor.href=url;anchor.download=filename;anchor.style.display='none';
        document.body.append(anchor);anchor.click();anchor.remove();
        setTimeout(()=>URL.revokeObjectURL(url),60000);
      }
      try{localStorage.setItem('libria-backup-last-export-v1',JSON.stringify({at:new Date().toISOString(),size:blob.size,books:books.length}));}catch{}
      report('Backup criado: '+books.length+' livros, '+progressRecords.length+' registros de leitura e '+localStorageEntries.length+' configurações ('+(blob.size/1024/1024).toFixed(1)+' MB). '+(shared?'Confira se ele ficou guardado no Google Drive.':'Guarde o arquivo '+filename+' no Google Drive para ele ficar fora do telefone.'));
    }finally{
      exportButton.disabled=false;restoreButton.disabled=false;
    }
  }
  // Decide, sem tocar em nada, o que a importação faria: quantos livros do
  // backup são novos neste aparelho e quantos já existem aqui (mesmo id).
  function planMerge(backupBooks,existingIds){
    const existing=new Set(existingIds||[]);
    const novos=[],jaExistem=[];
    for(const book of backupBooks||[]){
      if(book&&existing.has(book.id))jaExistem.push(book);else if(book)novos.push(book);
    }
    return {novos,jaExistem,total:(backupBooks||[]).length};
  }
  function readKeys(db,store){
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(store,'readonly'),request=tx.objectStore(store).getAllKeys();
      request.onsuccess=()=>resolve(request.result||[]);
      request.onerror=()=>reject(request.error||new Error('Falha ao ler '+store+'.'));
      tx.onabort=()=>reject(tx.error||new Error('Leitura interrompida.'));
    });
  }
  function validateManifest(value){
    if(!value||value.format!==format||![1,version].includes(value.version)||!Array.isArray(value.books)||
      !Array.isArray(value.progress)||!Array.isArray(value.localStorage)){
      throw new Error('Este arquivo não é um backup LIBRIA - BOOK compatível.');
    }
    if(value.books.some(entry=>!entry?.record||!entry.record.id))throw new Error('O backup contém um registro de livro inválido.');
    if(value.progress.some(entry=>!entry||!entry.id))throw new Error('O backup contém um registro de progresso inválido.');
    if(value.localStorage.some(entry=>!Array.isArray(entry)||entry.length!==2||!allowed(entry[0])||typeof entry[1]!=='string'))
      throw new Error('O backup contém configurações inválidas.');
  }
  async function restoreBackup(file){
    if(!window.JSZip)throw new Error('O módulo de restauração não carregou.');
    if(!file||!/\.zip$/i.test(file.name))throw new Error('Selecione um arquivo ZIP de backup do LIBRIA - BOOK.');
    restoreButton.disabled=true;exportButton.disabled=true;showProgress(0);
    try{
      report('Verificando o arquivo de backup…');
      const estimate=await navigator.storage?.estimate?.().catch(()=>null);
      const quota=Number(estimate?.quota)||0,usage=Number(estimate?.usage)||0;
      const available=Math.max(0,quota-usage),required=Math.ceil(file.size*1.15);
      if(quota>0&&required>available&&!window.confirm('O backup tem '+(file.size/1024/1024).toFixed(0)+' MB e o espaço estimado disponível é '+(available/1024/1024).toFixed(0)+' MB. A restauração pode falhar por falta de espaço. Deseja continuar?'))return;
      const zip=await JSZip.loadAsync(file);
      const manifestFile=zip.file('libria-backup.json');
      if(!manifestFile)throw new Error('O arquivo ZIP não contém o manifesto do LIBRIA - BOOK.');
      const manifest=JSON.parse(await manifestFile.async('string'));
      validateManifest(manifest);
      const restoredBooks=[];
      for(let index=0;index<manifest.books.length;index++){
        const entry=manifest.books[index],record={...entry.record};
        const readBinary=async(path)=>{
          const binary=path&&zip.file(path);
          if(!binary)throw new Error('Está faltando um arquivo de livro no backup: '+path);
          const bytes=await binary.async('uint8array');
          return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
        };
        if(entry.dataPath)record.data=await readBinary(entry.dataPath);
        if(Array.isArray(record.audioParts)){
          const parts=[];
          for(const savedPart of record.audioParts){
            const part={...savedPart};
            const partPath=part.dataPath;
            delete part.dataPath;
            if(partPath)part.data=await readBinary(partPath);
            parts.push(part);
          }
          record.audioParts=parts;
          if(parts[0]?.data)record.data=parts[0].data;
        }
        restoredBooks.push(record);
        showProgress(Math.round(35*(index+1)/Math.max(1,manifest.books.length)));
        if(index%8===0)await new Promise(resolve=>setTimeout(resolve,0));
      }
      // Antes de mexer em qualquer coisa: o que já existe neste aparelho?
      let existingBookIds=[],existingProgressIds=[];
      {
        const dbCheck=await openDatabase();
        try{
          existingBookIds=await readKeys(dbCheck,'books');
          existingProgressIds=await readKeys(dbCheck,'progress');
        }finally{dbCheck.close();}
      }
      const plano=planMerge(restoredBooks,existingBookIds);
      const existingProgress=new Set(existingProgressIds);
      const newProgress=manifest.progress.filter(entry=>!existingProgress.has(entry.id));
      // Modo seguro (padrão): só adiciona o que falta; nada é apagado nem trocado.
      // Modo completo: também troca livros/progresso/configurações repetidos,
      // e só acontece com uma segunda confirmação explícita.
      let modoCompleto=false;
      if(plano.jaExistem.length===0){
        if(!window.confirm('Backup de '+plano.total+' livros encontrado, todos novos neste aparelho. Importar agora? Nada do que já está aqui será apagado.'))return;
        modoCompleto=true;
      }else if(window.confirm('Backup de '+plano.total+' livros: '+plano.novos.length+' novos e '+plano.jaExistem.length+' que já estão neste aparelho.\n\nToque OK para adicionar só os '+plano.novos.length+' novos. Nada será apagado nem trocado.')){
        modoCompleto=false;
      }else if(window.confirm('Quer também TROCAR os '+plano.jaExistem.length+' livros que já existem aqui pelos do backup, junto com o progresso e as configurações deles?\n\nOK troca. Cancelar não importa nada.')){
        modoCompleto=true;
      }else{
        report('Importação cancelada. Sua biblioteca continua como estava.');
        return;
      }
      const booksToWrite=modoCompleto?restoredBooks:plano.novos;
      const progressToWrite=modoCompleto?manifest.progress:newProgress;
      const settingsToWrite=modoCompleto?manifest.localStorage
        :manifest.localStorage.filter(([key])=>localStorage.getItem(key)===null);
      // Guarda os valores anteriores para desfazer a etapa local caso o IndexedDB falhe.
      const previous=new Map();
      try{
        for(const [key,value] of settingsToWrite){
          if(profileIdentityKey(key))continue;
          previous.set(key,localStorage.getItem(key));
          localStorage.setItem(key,value);
        }
      }catch(error){
        for(const [key,value] of [...previous].reverse()){
          try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);}catch{}
        }
        throw new Error('O armazenamento local não aceitou todas as configurações. Nenhum livro foi restaurado. Libere espaço e tente novamente.');
      }
      let db;
      try{
        db=await openDatabase();
        await new Promise((resolve,reject)=>{
          const tx=db.transaction(['books','progress'],'readwrite');
          const booksStore=tx.objectStore('books'),progressStore=tx.objectStore('progress');
          for(const item of booksToWrite)booksStore.put(item);
          for(const item of progressToWrite)progressStore.put(item);
          tx.oncomplete=resolve;
          tx.onerror=()=>reject(tx.error||new Error('Falha ao gravar o acervo.'));
          tx.onabort=()=>reject(tx.error||new Error('A restauração do acervo foi interrompida.'));
        });
      }catch(error){
        for(const [key,value] of [...previous].reverse()){
          try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);}catch{}
        }
        throw new Error('Não foi possível gravar os livros no banco local. As configurações anteriores foram mantidas. '+(error?.message||''));
      }finally{db?.close();}
      showProgress(100);
      report('Importação concluída: '+booksToWrite.length+' livros e '+progressToWrite.length+' registros de leitura '+(modoCompleto?'restaurados':'adicionados (os que já estavam aqui foram mantidos)')+'. Feche e abra o LIBRIA - BOOK para atualizar o catálogo.');
    }finally{
      restoreButton.disabled=false;exportButton.disabled=false;
      input.value='';
    }
  }
  exportButton?.addEventListener('click',()=>{
    exportBackup().catch(error=>{console.error(error);report(error?.message||'Não foi possível criar o backup.');});
  });
  restoreButton?.addEventListener('click',()=>input?.click());
  input?.addEventListener('change',()=>{
    const file=input.files?.[0];
    if(file)restoreBackup(file).catch(error=>{console.error(error);report(error?.message||'Não foi possível restaurar o backup.');});
  });
  window.LibriaBackup={isAppKey:allowed,readLocalStorage,exportBackup,restoreBackup,planMerge};
})();
