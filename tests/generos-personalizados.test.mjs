import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';

const source=readFileSync(new URL('../libria-generos.js',import.meta.url),'utf8');

function createLibrary(seed={}){
  const store=new Map(Object.entries(seed));
  const calls=[];
  const localStorage={
    getItem:key=>store.has(key)?store.get(key):null,
    setItem:(key,value)=>store.set(key,String(value)),
    removeItem:key=>store.delete(key)
  };
  const window={
    dispatchEvent:()=>{},addEventListener:()=>{},
    AuroraFormats:{
      reclassifyCategories:async(ids,target)=>{calls.push({ids:Array.from(ids),target});return [{id:'book-1',category:'antes'},{id:'book-2',category:'antes'}];},
      restoreBookRecords:async()=>{}
    }
  };
  const document={readyState:'complete',getElementById:()=>null,querySelectorAll:()=>[]};
  runInNewContext(source,{window,document,localStorage,Event:class Event{constructor(type){this.type=type;}},Math,Date});
  return {genres:window.LibriaGenres,store,calls};
}

test('o catálogo inicial contém os gêneros escolhidos e a categoria Todos',()=>{
  const {genres}=createLibrary();
  assert.deepEqual(Array.from(genres.topLevel(),item=>item.name),[
    'Romance','Romance adulto','Drama','Suspense','Terror','Fantasia','Aventura','Ficção',
    'Literatura brasileira','Literatura estrangeira','Desenvolvimento pessoal','Psicologia',
    'Religioso','Cursos','Outros','Todos'
  ]);
  assert.equal(genres.courseAreas().length,0);
});

test('cada perfil pode criar gêneros próprios sem alterar a lista padrão',()=>{
  const {genres,store}=createLibrary();
  const history=genres.add('História','genre');
  const medicine=genres.add('Medicina','genre');
  assert.equal(history.name,'História');
  assert.equal(medicine.name,'Medicina');
  assert.ok(genres.topLevel().some(item=>item.id===history.id));
  assert.ok(genres.topLevel().some(item=>item.id===medicine.id));
  assert.equal(genres.topLevel().length,18);
  assert.ok(store.has('libria-custom-genres-v1'));
});

test('Cursos aceita áreas criadas pelo usuário e mantém a relação com a categoria Cursos',()=>{
  const {genres}=createLibrary();
  const history=genres.add('História','course');
  const medicine=genres.add('Medicina','course');
  const agronomy=genres.add('Agronomia','course');
  assert.equal(history.parentId,'cursos');
  assert.equal(medicine.parentId,'cursos');
  assert.equal(agronomy.parentId,'cursos');
  assert.deepEqual(Array.from(genres.courseAreas(),item=>item.label),['História','Medicina','Agronomia']);
  assert.ok(genres.list().some(item=>item.id===history.id&&item.name==='Cursos · História'));
  assert.equal(genres.topLevel().length,16);
});

test('a criação impede nomes duplicados dentro do mesmo grupo e preserva categorias antigas',()=>{
  const {genres}=createLibrary();
  genres.add('Medicina','course');
  assert.throws(()=>genres.add('  medicina  ','course'),/Já existe/);
  assert.doesNotThrow(()=>genres.add('Medicina','genre'));
  assert.equal(genres.normalizeId('adulto'),'romance-adulto');
  assert.equal(genres.normalizeId('brasileiros'),'literatura-brasileira');
  assert.equal(genres.normalizeId('veterinaria'),'cursos');
});


test('editar um gênero personalizado altera apenas o nome e preserva seu identificador',()=>{
  const {genres,store}=createLibrary();
  const created=genres.add('Pedagogia');
  const renamed=genres.rename(created.id,'Pedagogia e Educação');
  assert.equal(renamed.id,created.id);
  assert.equal(renamed.name,'Pedagogia e Educação');
  assert.equal(genres.list().find(item=>item.id===created.id).name,'Pedagogia e Educação');
  assert.equal(JSON.parse(store.get('libria-custom-genres-v1')).find(item=>item.id===created.id).name,'Pedagogia e Educação');
});

test('gêneros padrão também podem ser renomeados sem mudar o id',()=>{
  const {genres}=createLibrary();
  const renamed=genres.rename('romance','Romance literário');
  assert.equal(renamed.id,'romance');
  assert.equal(renamed.name,'Romance literário');
  assert.equal(genres.normalizeId('romance'),'romance');
});

test('renomear impede nomes duplicados no mesmo grupo',()=>{
  const {genres}=createLibrary();
  const first=genres.add('Pedagogia');
  genres.add('Medicina');
  assert.throws(()=>genres.rename(first.id,'Medicina'),/Já existe/);
});

test('excluir gênero transfere livros, TXT e estantes para Outros sem apagar arquivos',async()=>{
  const custom=[{id:'genero-pedagogia-abc12',name:'Pedagogia',parentId:null}];
  const shelves=[
    {id:'shelf-1',name:'Minha Pedagogia',genre:'genero-pedagogia-abc12',objects:[{id:'obj-1'}]},
    {id:'shelf-2',name:'Minha Psicologia',genre:'psicologia'}
  ];
  const seed={
    'libria-custom-genres-v1':JSON.stringify(custom),
    'aurora-txt-categories':JSON.stringify({'Apostila de Pedagogia':'genero-pedagogia-abc12','Livro de Psicologia':'psicologia'}),
    'aurora-estantes-personalizadas-v1':JSON.stringify(shelves),
    'aurora-nova-estante-v1':JSON.stringify({id:'legacy',name:'Estante antiga',genre:'genero-pedagogia-abc12'})
  };
  const {genres,store,calls}=createLibrary(seed);
  const result=await genres.remove('genero-pedagogia-abc12');
  assert.deepEqual(calls[0],{ids:['genero-pedagogia-abc12'],target:'outros'});
  assert.equal(result.movedBooks,2);
  assert.equal(result.movedText,1);
  assert.equal(result.updatedShelves,2);
  assert.equal(genres.list().some(item=>item.id==='genero-pedagogia-abc12'),false);
  const txt=JSON.parse(store.get('aurora-txt-categories'));
  assert.equal(txt['Apostila de Pedagogia'],'outros');
  assert.equal(txt['Livro de Psicologia'],'psicologia');
  const savedShelves=JSON.parse(store.get('aurora-estantes-personalizadas-v1'));
  assert.equal(savedShelves[0].genre,'outros');
  assert.equal(savedShelves[0].name,'Minha Pedagogia');
  assert.deepEqual(savedShelves[0].objects,[{id:'obj-1'}]);
  assert.equal(savedShelves[1].genre,'psicologia');
  assert.equal(JSON.parse(store.get('aurora-nova-estante-v1')).genre,'outros');
});

test('excluir Cursos também transfere as áreas personalizadas e não apaga estantes',async()=>{
  const seed={
    'libria-custom-genres-v1':JSON.stringify([{id:'curso-historia-abc12',name:'História',parentId:'cursos'}]),
    'aurora-estantes-personalizadas-v1':JSON.stringify([{id:'shelf',name:'Estudos',genre:'curso-historia-abc12'}])
  };
  const {genres,store,calls}=createLibrary(seed);
  const result=await genres.remove('cursos');
  assert.deepEqual(calls[0],{ids:['cursos','curso-historia-abc12','veterinaria'],target:'outros'});
  assert.equal(result.updatedShelves,1);
  assert.equal(genres.list().some(item=>item.id==='cursos'),false);
  assert.equal(genres.list().some(item=>item.id==='curso-historia-abc12'),false);
  assert.equal(JSON.parse(store.get('aurora-estantes-personalizadas-v1'))[0].genre,'outros');
});

test('Outros não pode ser excluído porque é o destino de segurança',async()=>{
  const {genres}=createLibrary();
  await assert.rejects(()=>genres.remove('outros'),/necessário/);
});


test('excluir um gênero padrão transfere sua amostra visual para Outros e oculta a categoria removida',async()=>{
  const {genres,calls}=createLibrary();
  const sample=[['Orgulho e Preconceito','Jane Austen']];
  await genres.remove('romance');
  const current=genres.list({romance:sample});
  const others=current.find(item=>item.id==='outros');
  assert.equal(current.some(item=>item.id==='romance'),false);
  assert.ok(others.books.some(([title])=>title==='Orgulho e Preconceito'));
  assert.equal(genres.normalizeId('romance'),'outros');
  assert.deepEqual(calls[0],{ids:['romance'],target:'outros'});
});
