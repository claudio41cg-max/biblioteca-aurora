import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import test from 'node:test';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const notebook=read('aurora-reader-notes.js');
const formats=read('aurora-formatos.js');
const epub=read('aurora-epub-reader.js');
const pdf=read('meus-livros.html');
const backup=read('aurora-backup-acervo.js');
const sw=read('sw.js');

test('módulo do caderno e integração EPUB mantêm sintaxe válida',()=>{
  assert.doesNotThrow(()=>new Script(notebook));
  assert.doesNotThrow(()=>new Script(formats));
  assert.doesNotThrow(()=>new Script(epub));
});

test('o caderno é carregado nos leitores PDF e EPUB sem alterar os arquivos dos livros',()=>{
  assert.match(formats,/aurora-reader-notes\.js\?v=1/);
  assert.match(formats,/classList\.contains\('epub-reader'\)/);
  assert.match(formats,/getElementById\('reader'\)/);
  assert.match(pdf,/id="reader"/);
  assert.match(notebook,/libriaNotebookButton/);
  assert.match(notebook,/libria-notebook-backdrop/);
  assert.match(notebook,/O trecho fica guardado junto à anotação/);
});

test('marcadores, anotações e trechos são salvos por livro no perfil local',()=>{
  assert.match(notebook,/libria-reader-notebook-v1:/);
  assert.match(notebook,/bookData\.bookmarks/);
  assert.match(notebook,/bookData\.notes/);
  assert.match(notebook,/localStorage\.setItem/);
  assert.match(notebook,/Trecho destacado/);
  assert.match(notebook,/Usar trecho selecionado/);
  assert.match(backup,/readLocalStorage\(\)/);
  assert.match(backup,/localStorageEntries/);
});

test('o caderno pode voltar à página anotada em PDF e EPUB',()=>{
  assert.match(notebook,/LibriaEPUBReader\.goTo/);
  assert.match(notebook,/getElementById\('pageNumber'\)/);
  assert.match(notebook,/getElementById\('goto'\)/);
  assert.match(epub,/window\.LibriaEPUBReader/);
  assert.match(epub,/libria:reader-jump/);
});

test('o módulo do caderno é incluído no cache offline v139',()=>{
  assert.match(sw,/libria-v139/);
  assert.match(sw,/aurora-reader-notes\.js\?v=1/);
});
