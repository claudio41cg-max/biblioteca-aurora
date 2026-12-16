import {readFileSync} from 'node:fs';
import {Script,runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const html=read('index.html');
const css=read('libria-book.css');
const catalog=read('libria-catalogo.js');
const catalog3d=read('aurora-catalogos.js');
const catalogCss=read('aurora-catalogos.css');
const onboarding=read('libria-onboarding.js');
const viewer=read('aurora-sala-3d.js');
const readerReturn=read('libria-reader-return.js');
const epubReaderHtml=read('ler-epub.html');
const pdfReaderHtml=read('meus-livros.html');
const shelves=read('aurora-minhas-estantes.js');
const shelfEditor=read('aurora-nova-estante.js');
const shelfPicker=read('aurora-estante-exemplares.js');
const shelfEditorHtml=read('nova-estante.html');
const shelfCore=read('aurora-estante.js');
const genres=read('libria-generos.js');
const formatsCore=read('aurora-formatos.js');
const pdfImport=read('aurora-pdf-import.js');
const epubAudioImport=read('aurora-novos-formatos.js');
const txt=shelfCore;
const pdf=read('aurora-pdf-import.js');
const formats=read('aurora-novos-formatos.js');
const onlineSearch=read('aurora-online.js');
const onlineEstante=read('aurora-online-estante.js');
const manifest=JSON.parse(read('manifest.webmanifest'));
const sw=read('sw.js');
const settings=read('configuracoes.html');

test('scripts novos do protótipo têm sintaxe JavaScript válida',()=>{
  assert.doesNotThrow(()=>new Script(read('libria-catalogo.js')));
  assert.doesNotThrow(()=>new Script(catalog));
  assert.doesNotThrow(()=>new Script(catalog3d));
  assert.doesNotThrow(()=>new Script(onboarding));
  assert.doesNotThrow(()=>new Script(viewer));
  assert.doesNotThrow(()=>new Script(readerReturn));
  assert.doesNotThrow(()=>new Script(shelves));
  assert.doesNotThrow(()=>new Script(shelfEditor));
  assert.doesNotThrow(()=>new Script(shelfPicker));
  assert.doesNotThrow(()=>new Script(shelfCore));
  assert.doesNotThrow(()=>new Script(genres));
  assert.doesNotThrow(()=>new Script(formatsCore));
  assert.doesNotThrow(()=>new Script(pdfImport));
  assert.doesNotThrow(()=>new Script(epubAudioImport));
  assert.doesNotThrow(()=>new Script(onlineSearch));
});

test('a identidade LIBRIA - BOOK está no cabeçalho e no PWA',()=>{
  assert.ok(html.includes('<span>LIBRIA</span><span class="libria-brand-book"> - BOOK</span>'));
  assert.equal(manifest.name,'LIBRIA - BOOK');
  assert.equal(manifest.short_name,'LIBRIA');
  assert.ok(html.includes('apple-mobile-web-app-title" content="LIBRIA - BOOK"'));
  assert.ok(settings.includes('Configurações • LIBRIA - BOOK'));
});

test('o menu principal fica limpo e os controles antigos permanecem ocultos',()=>{
  assert.ok(html.includes('id="libriaMenuToggle"'));
  assert.ok(html.includes('id="libriaAppMenu"'));
  assert.ok(html.includes('href="./explorar-livros.html">⌕ <span>Buscar livros</span>'));
  assert.ok(html.includes('Abrir catálogo do Notion'));
  assert.ok(html.includes('id="statsButton"'));
  assert.ok(html.includes('href="./configuracoes.html">⚙ <span>Configurações</span>'));
  assert.equal(html.includes('class="library-tools"'),false);
  assert.ok(html.includes('id="arrangeButton"')&&html.includes('libria-legacy-controls" hidden'));
  assert.ok(html.includes('id="roomButton"')&&html.includes('libria-legacy-controls" hidden'));
});

test('o catálogo geral é único e pode ser aberto pela home e por cada estante',()=>{
  assert.ok(html.includes('id="openCatalogButton"'));
  assert.ok(html.includes('id="shelfCatalogButton"'));
  assert.ok(html.includes('id="libriaCatalogHome"'));
  assert.ok(catalog.includes("$('openCatalogButton')?.addEventListener('click',()=>goCatalog())"));
  assert.ok(catalog.includes("$('shelfCatalogButton')?.addEventListener('click',()=>window.AuroraEstanteExemplares?.openPicker())"));
  assert.ok(catalog.includes('preview.homeSectionFor(category,items'));
  assert.ok(shelfPicker.includes('preview.homeSectionFor(category,items'));
  assert.ok(html.includes('id="libriaGoShelves"'));
  assert.match(catalogCss,/\.libria-home-book-grid\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.ok(html.indexOf('id="libriaGenreGrid"')<html.indexOf('id="libriaGoShelves"'));
  assert.ok(!html.includes('id="libriaCatalogClose"'));
  assert.ok(catalog.includes('window.AuroraShelf.categories'));
  assert.ok(html.includes('class="library libria-catalog-source"'));
  assert.equal(html.includes('id="libriaCatalogMore"'),false);
  assert.ok(css.includes('.libria-catalog-source'));
});

test('a primeira estante é vazia, editável e usa o mesmo editor das demais',()=>{
  assert.ok(shelves.includes("DEFAULT_SHELF_ID = 'libria-estante-principal-v2'"));
  assert.ok(shelves.includes("LEGACY_DEFAULT_SHELF_ID = 'libria-estante-principal-v1'"));
  assert.ok(shelves.includes("name:'Minha estante',genre:''"));
  assert.ok(shelves.includes('sections:1,objects:[]'));
  assert.ok(shelves.includes('shelf.id !== LEGACY_DEFAULT_SHELF_ID'));
  assert.ok(shelfEditor.includes("const DEFAULT_SHELF_ID='libria-estante-principal-v2'"));
  assert.ok(shelfEditorHtml.includes('id="shelfGenreInput"'));
  assert.ok(shelfEditorHtml.includes('id="closeNameDialog"'));
  assert.ok(shelfEditorHtml.includes('id="cancelShelfName" type="button"'));
  assert.ok(shelfEditorHtml.includes('id="addShelfGenre"'));
  assert.ok(shelfEditorHtml.includes('id="manageShelfGenres"'));
  assert.ok(shelfEditorHtml.includes('id="genreManageDialog"'));
  assert.ok(shelfEditorHtml.includes('id="genreEditDialog"'));
  assert.ok(shelfEditorHtml.includes('id="genreManagerList"'));
  assert.ok(shelfEditorHtml.indexOf('libria-generos.js?v=4') < shelfEditorHtml.indexOf('aurora-nova-estante.js?v=33'));
  assert.ok(shelfEditorHtml.includes('aurora-formatos.js?v=18'));
  assert.ok(shelfEditor.includes('window.LibriaGenres.rename'));
  assert.ok(shelfEditor.includes('window.LibriaGenres.remove'));
  assert.ok(shelfEditor.includes('window.confirm('));
  assert.ok(formatsCore.includes('reclassifyCategories'));
  assert.ok(formatsCore.includes('restoreBookRecords'));
  assert.ok(shelfEditor.includes("genreInput.replaceChildren"));
  assert.ok(shelfEditor.includes("if(!state.name?.trim()||!state.genre)"));
  assert.ok(shelfPicker.includes('Todos os gêneros estão disponíveis.'));
  assert.ok(shelfPicker.includes('const books = [...catalog().values()].filter(book =>'));
  assert.equal(shelfPicker.includes('book.category !== active.genre'),false);
  assert.equal(shelfPicker.includes("choose('Gênero','category')"),false);
  assert.equal(shelfPicker.includes('picker.category'),false);
  assert.ok(shelves.includes('window.AuroraEstanteExemplares.render(shelf, scene)'));
  assert.ok(shelves.includes("edit.href = './nova-estante.html?id=' + encodeURIComponent(shelf.id)"));
  assert.ok(shelves.includes("byId('library').hidden = false"));
  assert.ok(shelves.includes("byId('personalShelf').hidden = edit.hidden = false"));
  assert.ok(shelves.includes('addBook.hidden = !sections || !shelf.genre'));
  assert.ok(shelves.includes("addBook.textContent = 'Adicionar livros'"));
  assert.ok(css.includes('#shelfSwitcher .shelf-actions #addShelfBook'));
  assert.ok(css.includes('background:transparent!important'));
  assert.ok(css.includes('text-decoration:underline!important'));
});

test('cada estante permite escolher livros de qualquer gênero e adicionar ou retirar',()=>{
  assert.ok(catalog.includes("$('shelfCatalogButton')?.addEventListener('click',()=>window.AuroraEstanteExemplares?.openPicker())"));
  assert.ok(shelfPicker.includes('const books = [...catalog().values()].filter(book =>'));
  assert.equal(shelfPicker.includes('(saved.has(book.key) || (active.genre && book.category === active.genre))'),false);
  assert.equal(shelfPicker.includes('book.category !== active.genre'),false);
  assert.ok(shelfPicker.includes("element('h2','','Catálogo da estante')"));
  assert.ok(shelfPicker.includes("placed?'Retirar':'Adicionar'"));
  assert.ok(shelfPicker.includes('saved.has(book.key)'));
});

test('a importação permite deixar o gênero em Todos e a busca online não classifica automaticamente',()=>{
  assert.ok(html.includes('<select id="importCategory" aria-label="Gênero do livro">'));
  assert.ok(genres.includes("{id:'todos',name:'Todos',groupOnly:true}"));
  assert.ok(genres.includes("Todos (sem gênero definido)"));
  assert.ok(html.includes('id="courseAreaWrap"'));
  assert.ok(html.includes('id="courseArea"'));
  assert.ok(html.includes('id="libriaAddGenreButton"'));
  assert.ok(html.includes('id="libriaGenreDialog"'));
  assert.ok(genres.includes("libria-custom-genres-v1"));
  assert.ok(genres.includes("parentId==='cursos'"));
  assert.ok(genres.includes('selectedImportCategory'));
  assert.ok(pdfImport.includes('selectedImportCategory'));
  assert.ok(epubAudioImport.includes('selectedImportCategory'));
  assert.ok(shelfCore.includes('selectedImportCategory'));
  assert.ok(onlineSearch.includes('Gênero no catálogo: '));
  assert.ok(onlineSearch.includes('＋ Adicionar ao catálogo'));
  assert.ok(onlineSearch.includes('if(!selector.value)'));
  assert.ok(onlineSearch.includes('O arquivo não foi baixado para o aparelho.'));
  assert.equal(onlineSearch.includes('selector.value=category(item.title,item.author)'),false);
  assert.ok(onlineSearch.includes('window.AuroraShelf?.categories'));
  assert.equal(onlineSearch.includes("['filmes','Filmes inspirado em livros']"),false);
  assert.ok(pdfImport.includes('category:chosenCategory'));
  assert.ok(epubAudioImport.includes('category:chosenCategory'));
  assert.ok(shelfCore.includes('categories[title]=category'));
  assert.ok(onlineSearch.includes('category:selector.value'));
  assert.ok(onlineEstante.includes('shelf.getCategory(book.category,book.title)'));
});

test('a configuração inicial é simples, local e não interrompe acervos antigos',()=>{
  assert.ok(html.includes('id="libriaWelcome"'));
  assert.ok(onboarding.includes("PROFILE_KEY='libria-profile-v1'"));
  assert.ok(onboarding.includes("country:country.value,language:language.value,setupComplete:true"));
  assert.ok(onboarding.includes("localStorage.getItem('aurora-estantes-personalizadas-v1')"));
  assert.ok(onboarding.includes("localStorage.getItem('aurora-books')"));
  assert.ok(onboarding.includes('migratedFromLegacy:true'));
  assert.ok(settings.includes('id="profileCountry"'));
  assert.ok(settings.includes('id="profileLanguage"'));
});

test('importações entram no catálogo e não abrem automaticamente a leitura',()=>{
  assert.ok(pdf.includes("location.href='./index.html?catalogo=1&importado='+encodeURIComponent(id)"));
  assert.ok(formats.includes("location.href='./index.html?catalogo=1&importado='+encodeURIComponent(book.id)"));
  assert.ok(txt.includes("if(sample)sample.replaceWith(button)"));
  assert.ok(txt.includes("window.LibriaCatalogo?.open()"));
  assert.ok(txt.includes("window.LibriaCatalogo?.open()"));
  assert.equal(txt.includes('draw();\n      toggleMenu(false);'),false);
  assert.ok(catalog.includes("const importedReturn=params.get('catalogo')==='1'"));
  assert.ok(catalog.includes("const readerReturn=params.get('retornoCatalogo')==='1'"));
});

test('o retorno do leitor preserva a estante de origem e não inventa estante para livros do catálogo',()=>{
  assert.ok(viewer.includes('LibriaReaderReturn?.decorate'));
  assert.ok(shelfCore.includes('LibriaReaderReturn?.decorate'));
  assert.ok(readerReturn.includes('retornoEstante'));
  assert.ok(readerReturn.includes('estanteOrigem'));
  assert.ok(readerReturn.includes('libria-reader-origin-shelf-v1'));
  assert.ok(readerReturn.includes('restoreShelfPosition'));
  assert.ok(epubReaderHtml.includes('data-libria-reader-back'));
  assert.ok(pdfReaderHtml.includes('LibriaReaderReturn?.backURL()'));
});

test('o visor 3D aceita gêneros personalizados ao abrir e reclassificar livros',()=>{
  assert.ok(viewer.includes('const categoryIds=()=>'));
  assert.ok(viewer.includes('window.AuroraShelf?.categories?.length'));
  assert.ok(viewer.includes('window.LibriaGenres?.list()'));
  assert.ok(viewer.includes('availableCategories.includes(book.category)'));
  assert.ok(viewer.includes('categoryIds().includes(category)'));
  assert.equal(viewer.includes("const categories=['romance','adulto'"),false);
});

test('o seletor de livros preserva a rolagem da página e do catálogo aberto',()=>{
  assert.ok(shelfPicker.includes('dialogTop:picker.dialog.scrollTop'));
  assert.ok(shelfPicker.includes('resultsTop:picker.results.scrollTop'));
  assert.ok(shelfPicker.includes('window.scrollTo(resume.x,resume.y)'));
});

test('a versão de cache do protótipo não substitui o aplicativo publicado',()=>{
  assert.equal(sw.includes("const CACHE = 'libria-v192';"),true);
  assert.ok(sw.includes('libria-reader-return.js?v=3'));
  assert.ok(sw.includes("const HOME = './index\.html\?v=192';"));
  assert.ok(sw.includes("const EDITOR = './nova-estante\.html\?v=192';"));
  assert.ok(html.includes('./manifest.webmanifest?v=192'));
});

test('todos os livros da home usam o volume 3D completo e abrem o mesmo leitor',()=>{
  assert.ok(catalog3d.includes('const {holder,wasTurning}=volumeFor(button,title,card)'));
  assert.ok(catalog3d.includes("holder.classList.add('libria-home-cover')"));
  assert.ok(catalog3d.includes("button.__auroraCatalogOrigin=holder.getBoundingClientRect()"));
  assert.ok(catalog3d.includes("button.__auroraCatalogFocus=card"));
  assert.ok(catalog3d.includes('card.append(holder,name,author,type)'));
  assert.ok(catalog3d.includes('aurora-catalog-pages'));
  assert.ok(catalog3d.includes('aurora-catalog-spine'));
  assert.ok(catalog3d.includes('aurora-catalog-back-face'));
  assert.ok(catalogCss.includes('.libria-home-cover{position:relative;display:block'));
});

test('cada gênero mostra 15 livros por lote e pagina separadamente',()=>{
  assert.ok(catalog3d.includes('const homePageSize=15'));
  assert.ok(catalog.includes('const visibleByGenre=new Map()'));
  assert.ok(catalog3d.includes('moreButton.dataset.moreGenre=category.id'));
  assert.ok(catalog.includes('visibleByGenre.set(id,(visibleByGenre.get(id)||PAGE_SIZE)+PAGE_SIZE)'));
  assert.ok(catalog3d.includes('Mostrar mais '));
});

test('o catálogo inicial agrupa livros por gênero, filtra e navega para as estantes',()=>{
  class Node {
    constructor(tag='div'){
      this.tagName=tag;this.children=[];this.dataset={};this.attrs={};this.listeners={};
      this.hidden=false;this.value='';this.textContent='';this.className='';this.classList={add(){},remove(){},toggle(){}};
    }
    append(...items){this.children.push(...items);}
    replaceChildren(...items){this.children=[...items];}
    setAttribute(k,v){this.attrs[k]=v;}
    addEventListener(k,fn){(this.listeners[k]??=[]).push(fn);}
    fire(k,target=this){for(const fn of this.listeners[k]||[])fn({target,key:'',preventDefault(){}});}
    closest(selector){
      if(selector==='button[data-genre]'&&this.dataset.genre!==undefined)return this;
      if(selector==='button[data-more-genre]'&&this.dataset.moreGenre!==undefined)return this;
      return null;
    }
    contains(node){return node===this||this.children.some(child=>child?.contains?.(node)||child===node);}
    querySelectorAll(selector){return selector==='.book-spine'?this.children:[];}
    querySelector(){return null;}
    focus(){}
  }
  const ids=Object.fromEntries(['libriaCatalogHome','libriaGenreGrid','libriaHomeBooks','libriaGenreSearch','libriaHomeSearchWrap','libriaSearchToggle','libriaCatalogTotal','libriaCatalogHeading','libriaAppMenu','libriaMenuToggle','openCatalogButton','libriaGoShelves','shelfCatalogButton','shelf-romance','shelf-ficcao','library'].map(id=>[id,new Node()]));
  ids.libriaAppMenu.hidden=true;ids.libriaHomeSearchWrap.hidden=true;
  const book=(title,author,source,id)=>{const n=new Node('button');n.className='book-spine';n.dataset={rawTitle:title,author,source,bookId:id};return n;};
  for(let i=1;i<=65;i++)ids['shelf-romance'].append(book('Romance '+String(i).padStart(3,'0'),'Autora','pdf','r'+i));
  ids['shelf-ficcao'].append(book('A Máquina do Tempo','H. G. Wells','epub','f1'),book('A Ilha Misteriosa','Jules Verne','epub','f2'));
  const classes=new Set(),doc=new Node();
  doc.getElementById=id=>ids[id]||null;
  doc.createElement=tag=>new Node(tag);
  doc.body={classList:{toggle:(name,on)=>on?classes.add(name):classes.delete(name)}};
  const location={href:'https://example.com/app/index.html'};
  const history={pushState:(_s,_t,url)=>{location.href=String(url);},replaceState:(_s,_t,url)=>{location.href=String(url);},state:null};
  let refreshed=0,picked=0;
  const window=new Node();
  window.AuroraShelf={categories:[{id:'romance',name:'Romances'},{id:'ficcao',name:'Ficção'}]};
  runInNewContext(catalog3d,{document:doc,window,console});
  const homeSectionFor=window.AuroraCatalogPreview.homeSectionFor;
  window.AuroraCatalogPreview.homeSectionFor=(category,items,options)=>homeSectionFor(category,items,{
    ...options,
    makeCard:button=>{const n=new Node('button');n.textContent=button.dataset.rawTitle;return n;}
  });
  window.AuroraMinhasEstantes={refresh:()=>refreshed++};
  window.AuroraEstanteExemplares={layout(){},openPicker:()=>picked++};
  window.scrollTo=()=>{};
  runInNewContext(catalog,{document:doc,window,location,history,URL,URLSearchParams,requestAnimationFrame:fn=>{fn();return 0;},console});
  assert.equal(ids.libriaCatalogHome.hidden,false);
  assert.equal(ids.libriaHomeBooks.children[0].textContent,'Carregando seus livros salvos…');
  doc.fire('aurora:library-data');
  assert.equal(ids.libriaCatalogTotal.textContent,'67 livros');
  assert.equal(ids.libriaHomeBooks.children.length,2);
  const romanceSection=ids.libriaHomeBooks.children.find(section=>section.dataset.genreSection==='romance');
  const fictionSection=ids.libriaHomeBooks.children.find(section=>section.dataset.genreSection==='ficcao');
  assert.equal(romanceSection.children[1].children.length,15);
  assert.equal(romanceSection.children[2].textContent,'Mostrar mais 15 livros');
  assert.equal(fictionSection.children[1].children.length,2);
  ids.libriaHomeBooks.fire('click',romanceSection.children[2]);
  const romanceAfterOneMore=ids.libriaHomeBooks.children.find(section=>section.dataset.genreSection==='romance');
  assert.equal(romanceAfterOneMore.children[1].children.length,30);
  assert.equal(romanceAfterOneMore.children[2].textContent,'Mostrar mais 15 livros');
  ids.libriaHomeBooks.fire('click',romanceAfterOneMore.children[2]);
  const romanceAfterTwoMore=ids.libriaHomeBooks.children.find(section=>section.dataset.genreSection==='romance');
  assert.equal(romanceAfterTwoMore.children[1].children.length,45);
  assert.equal(romanceAfterTwoMore.children[2].textContent,'Mostrar mais 15 livros');
  ids.libriaHomeBooks.fire('click',romanceAfterTwoMore.children[2]);
  const romanceAfterThreeMore=ids.libriaHomeBooks.children.find(section=>section.dataset.genreSection==='romance');
  assert.equal(romanceAfterThreeMore.children[1].children.length,60);
  assert.equal(romanceAfterThreeMore.children[2].textContent,'Mostrar mais 5 livros');
  ids.libriaHomeBooks.fire('click',romanceAfterThreeMore.children[2]);
  const romanceComplete=ids.libriaHomeBooks.children.find(section=>section.dataset.genreSection==='romance');
  assert.equal(romanceComplete.children[1].children.length,65);
  assert.equal(romanceComplete.children.length,2);
  assert.equal(ids.libriaHomeBooks.children.find(section=>section.dataset.genreSection==='ficcao').children[1].children.length,2);
  const romanceTab=ids.libriaGenreGrid.children.find(tab=>tab.dataset.genre==='romance');
  ids.libriaGenreGrid.fire('click',romanceTab);
  assert.equal(ids.libriaHomeBooks.children.length,1);
  assert.equal(ids.libriaCatalogTotal.textContent,'65 livros');
  ids.libriaGenreSearch.value='romance 001';ids.libriaGenreSearch.fire('input');
  assert.equal(ids.libriaCatalogTotal.textContent,'1 livro');
  assert.equal(ids.libriaHomeBooks.children[0].children[1].children.length,1);
  ids.libriaGoShelves.fire('click');
  assert.equal(new URL(location.href).searchParams.get('estantes'),'1');
  assert.equal(ids.libriaCatalogHome.hidden,true);
  assert.equal(classes.has('libria-catalog-view'),false);
  assert.equal(refreshed,1);
  ids.shelfCatalogButton.fire('click');assert.equal(picked,1);
  ids.openCatalogButton.fire('click');
  assert.equal(ids.libriaCatalogHome.hidden,false);
  assert.equal(new URL(location.href).searchParams.has('estantes'),false);
  window.LibriaCatalogo.open();
  assert.equal(ids.libriaCatalogTotal.textContent,'67 livros');
  ids['shelf-romance'].append(book('Romance 066','Autora','pdf','r66'));
  doc.fire('aurora:library-data');
  assert.equal(ids.libriaCatalogTotal.textContent,'68 livros');
});
