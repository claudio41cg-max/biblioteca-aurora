import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';

const source=readFileSync(new URL('../libria-generos.js',import.meta.url),'utf8');

function createLibrary(){
  const store=new Map();
  const localStorage={
    getItem:key=>store.has(key)?store.get(key):null,
    setItem:(key,value)=>store.set(key,String(value)),
    removeItem:key=>store.delete(key)
  };
  const window={dispatchEvent:()=>{},addEventListener:()=>{}};
  const document={readyState:'complete',getElementById:()=>null,querySelectorAll:()=>[]};
  runInNewContext(source,{window,document,localStorage,Event:class Event{constructor(type){this.type=type;}},Math,Date});
  return {genres:window.LibriaGenres,store};
}

test('o catálogo inicial contém exatamente os 15 gêneros escolhidos',()=>{
  const {genres}=createLibrary();
  assert.deepEqual(Array.from(genres.topLevel(),item=>item.name),[
    'Romance','Romance adulto','Drama','Suspense','Terror','Fantasia','Aventura','Ficção',
    'Literatura brasileira','Literatura estrangeira','Desenvolvimento pessoal','Psicologia',
    'Religioso','Cursos','Outros'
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
  assert.equal(genres.topLevel().length,17);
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
  assert.equal(genres.topLevel().length,15);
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
