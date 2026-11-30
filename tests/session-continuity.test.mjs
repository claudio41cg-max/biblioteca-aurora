import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';

const source=readFileSync(new URL('../libria-generos.js',import.meta.url),'utf8');
const SESSION_KEY='libria-import-category-session-v1';
const CUSTOM_KEY='libria-custom-genres-v1';

function select(){
  const listeners={};
  return {
    value:'',
    options:[],
    hidden:false,
    addEventListener(type,fn){(listeners[type]??=[]).push(fn);},
    replaceChildren(...items){
      this.options=items;
      if(!items.some(item=>item.value===this.value))this.value='';
    },
    fire(type){for(const fn of listeners[type]||[])fn({target:this});}
  };
}
function createLibrary({session={},custom=[]}={}){
  const local=new Map([[CUSTOM_KEY,JSON.stringify(custom)]]);
  const sessionData=new Map([[SESSION_KEY,JSON.stringify(session)]]);
  const localStorage={
    getItem:key=>local.has(key)?local.get(key):null,
    setItem:(key,value)=>local.set(key,String(value)),
    removeItem:key=>local.delete(key)
  };
  const sessionStorage={
    getItem:key=>sessionData.has(key)?sessionData.get(key):null,
    setItem:(key,value)=>sessionData.set(key,String(value)),
    removeItem:key=>sessionData.delete(key)
  };
  const main=select(),area=select(),wrap={hidden:true};
  const nodes={importCategory:main,courseArea:area,courseAreaWrap:wrap};
  const window={dispatchEvent:()=>{},addEventListener:()=>{}};
  const document={
    readyState:'complete',
    getElementById:id=>nodes[id]||null,
    querySelectorAll:()=>[],
    createElement:()=>({value:'',textContent:''})
  };
  runInNewContext(source,{
    window,document,localStorage,sessionStorage,
    Event:class Event{constructor(type){this.type=type;}},
    Math,Date
  });
  return {genres:window.LibriaGenres,main,area,wrap,sessionData,local};
}

test('o gênero selecionado volta após a navegação de importação na mesma sessão',()=>{
  const {main,sessionData}=createLibrary({session:{main:'desenvolvimento-pessoal',courseArea:''}});
  assert.equal(main.value,'desenvolvimento-pessoal');
  main.value='outros';
  main.fire('change');
  assert.deepEqual(JSON.parse(sessionData.get(SESSION_KEY)),{main:'outros',courseArea:''});
});

test('a seleção de Cursos restaura também a área personalizada',()=>{
  const courseId='curso-historia-abc12';
  const {genres,main,area,wrap,sessionData}=createLibrary({
    session:{main:'cursos',courseArea:courseId},
    custom:[{id:courseId,name:'História',parentId:'cursos'}]
  });
  assert.equal(main.value,'cursos');
  assert.equal(area.value,courseId);
  assert.equal(wrap.hidden,false);
  assert.equal(genres.selectedImportCategory(),courseId);
  assert.deepEqual(JSON.parse(sessionData.get(SESSION_KEY)),{main:'cursos',courseArea:courseId});
});

test('a restauração da posição do catálogo é temporária e limitada à sessão',()=>{
  const catalog=readFileSync(new URL('../libria-catalogo.js',import.meta.url),'utf8');
  const picker=readFileSync(new URL('../aurora-estante-exemplares.js',import.meta.url),'utf8');
  const pdf=readFileSync(new URL('../aurora-pdf-import.js',import.meta.url),'utf8');
  const epubAudio=readFileSync(new URL('../aurora-novos-formatos.js',import.meta.url),'utf8');
  assert.match(catalog,/libria-catalog-position-session-v1/);
  assert.match(catalog,/visibleByGenre:Array\.from\(visibleByGenre\.entries\(\)\)/);
  assert.match(catalog,/window\.scrollTo\(Number\(value\.x\)\|\|0,Number\(value\.y\)\|\|0\)/);
  assert.match(picker,/dialogTop:picker\.dialog\.scrollTop/);
  assert.match(picker,/resultsTop:picker\.results\.scrollTop/);
  assert.match(picker,/window\.scrollTo\(resume\.x,resume\.y\)/);
  assert.match(pdf,/LibriaCatalogo\?\.rememberPosition/);
  assert.match(epubAudio,/LibriaCatalogo\?\.rememberPosition/);
});
