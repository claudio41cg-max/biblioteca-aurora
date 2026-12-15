import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const shelf=read('aurora-estante.js'),html=read('index.html');
const showcase=read('aurora-sala-3d.js'),catalog=read('aurora-catalogos.js');
const worker=read('sw.js'),css=read('aurora-estante-realista.css');
const genres=read('libria-generos.js');
// Os gêneros viraram personalizáveis: 'Romance hot'/'adulto' e 'filmes'
// foram substituídos pelos padrões atuais, com migração dos ids antigos.
assert.match(genres,/\{id:'romance-adulto',name:'Romance adulto'\}/);
assert.match(genres,/LEGACY_IDS=\{adulto:'romance-adulto'/);
assert.match(genres,/filmes:'outros'/);
assert.match(shelf,/window\.LibriaGenres\?\.list\(sampleBooks\)/);
assert.match(showcase,/window\.AuroraShelf\?\.categories/);
assert.match(shelf,/categories\.forEach\(\(category,index\)/);
assert.match(shelf,/section\.classList\.add\('shelf-premium'\)/);
assert.match(catalog,/shelf\.categories\.find\(item=>item\.id===current\)/);
assert.match(css,/\.category\.shelf-premium \.book-spine/);
assert.match(html,/aurora-estante\.js\?v=\d+/);
assert.match(html,/aurora-sala-3d\.js\?v=\d+/);
assert.match(worker,/(?:aurora|libria)-v\d+/);
assert.match(worker,/index\.html\?v=\d+/);
console.log('V51: gêneros personalizáveis, migração dos ids antigos, 3D e catálogos confirmados.');
