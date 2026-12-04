import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const helper=read('aurora-estantes-salvas.js');
const settings=read('configuracoes.html');
const css=read('aurora-configuracoes.css');
const packageJson=JSON.parse(read('package.json'));
const values=new Map([
  ['aurora-estantes-personalizadas-v1',JSON.stringify([
    {id:'draft-a',name:'Rascunho A',published:false},
    {id:'published-b',name:'Fantasia',published:true},
    {id:'libria-estante-principal-v2',name:'Minha estante',published:true}
  ])],
  ['aurora-books','dados-dos-livros-preservados'],
  ['aurora-pdf-library','dados-pdf-preservados']
]);
const localStorage={
  getItem:key=>values.has(key)?values.get(key):null,
  setItem:(key,value)=>values.set(key,String(value)),
  removeItem:key=>values.delete(key)
};
const window={};
vm.runInNewContext(helper,{window,localStorage,Date});
const shelves=window.AuroraEstantesSalvas;

assert.equal(typeof shelves.remove,'function','a biblioteca de estantes expõe a exclusão segura');
assert.equal(shelves.remove('draft-a'),true,'remove a estante selecionada');
assert.equal(JSON.stringify(shelves.read()),JSON.stringify([
  {id:'published-b',name:'Fantasia',published:true},
  {id:'libria-estante-principal-v2',name:'Minha estante',published:true}
]),'mantém todas as demais estantes');
assert.equal(values.get('aurora-books'),'dados-dos-livros-preservados','não altera o catálogo de livros');
assert.equal(values.get('aurora-pdf-library'),'dados-pdf-preservados','não altera os arquivos PDF');
assert.equal(shelves.remove('id-inexistente'),false,'não altera a lista quando o ID não existe');
assert.throws(()=>shelves.remove('libria-estante-principal-v2'),/principal/i,'protege a estante principal atual');
assert.throws(()=>shelves.remove('libria-estante-principal-v1'),/principal/i,'protege a estante principal antiga');
assert.throws(()=>shelves.remove('legado'),/principal/i,'protege o registro principal legado');

values.set('aurora-estantes-personalizadas-v1',JSON.stringify([{id:'ultima-estante'}]));
values.set('aurora-nova-estante-v1',JSON.stringify({name:'Estante legada'}));
assert.equal(shelves.remove('ultima-estante'),true,'remove a última estante personalizada');
assert.equal(values.get('aurora-estantes-personalizadas-v1'),'[]','persiste a lista vazia');
assert.equal(JSON.stringify(shelves.read()),'[]','não ressuscita dados legados depois da exclusão da última estante');

assert.ok(settings.includes('window.confirm('),'solicita confirmação antes de excluir');
assert.ok(settings.includes('window.AuroraEstantesSalvas.remove(shelf.id)'),'remove pelo ID da estante escolhida');
assert.ok(settings.includes('renderSavedShelves()'),'atualiza a lista depois da exclusão');
assert.ok(settings.includes('Os livros e arquivos do catálogo'),'informa que os livros serão preservados');
assert.ok(settings.includes('deleteButton.disabled=protectedShelf'),'protege a estante principal na interface');
assert.ok(css.includes('.config-shelf-delete'),'exibe um controle próprio para excluir');
assert.ok(packageJson.scripts['test:catalogo'].includes('tests/exclusao-estantes-v160.test.mjs'),'inclui o teste na suíte principal');
assert.doesNotMatch(helper,/indexedDB|objectStore\(['"]books['"]\).*delete/i,'o módulo de exclusão não acessa nem apaga livros');

new Function(helper);
console.log('LIBRIA v160: exclusão individual, confirmação, proteção da estante principal e preservação do catálogo verificados.');
