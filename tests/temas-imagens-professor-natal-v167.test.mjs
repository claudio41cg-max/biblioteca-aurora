import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url));
const editor=read('aurora-nova-estante.js').toString('utf8');
const worker=read('sw.js').toString('utf8');
const pkg=JSON.parse(read('package.json').toString('utf8'));

const professor=editor.match(/    professor:\[([\s\S]*?)\n    \],/)?.[1]||'';
const natal=editor.match(/    natal:\[([\s\S]*?)\n    \]/)?.[1]||'';
const professorFiles=['corujinha-professora.png','livros-maca-lapis.png','globo-academico.png','diploma-professor.png','quadro-professor.png','diploma-formatura.png','quadro-academico.png','caneca-material-escolar.png','caneca-professor-personalizada.png'];
const natalFiles=['arvore-natalina.png','boneco-de-neve.png','papai-noel.png','rena-natalina.png'];

assert.match(editor,/id:'professor',[^\n]*available:true/);
assert.match(editor,/if\(\(decorItems\[category\.id\]\|\|\[\]\)\.length\)/);
for(const file of professorFiles){
  const path='assets/customizador/professor/'+file;
  assert.ok(professor.includes('./'+path),'Professor não lista '+file);
  assert.equal(read(path).toString('hex',0,8),'89504e470d0a1a0a',path+' deve ser PNG válido');
  assert.ok(worker.includes('async function asset(request)')&&worker.includes('await cache.put(request, response.clone())'),'o arquivo é armazenado sob demanda: '+path);
}
for(const file of natalFiles){
  const path='assets/customizador/natal/'+file;
  assert.ok(natal.includes('./'+path),'Natal não lista '+file);
  assert.equal(read(path).toString('hex',0,8),'89504e470d0a1a0a',path+' deve ser PNG válido');
  assert.ok(worker.includes('async function asset(request)')&&worker.includes('await cache.put(request, response.clone())'),'o arquivo é armazenado sob demanda: '+path);
}
for(const path of ['01_corujinha_professora.png','02_livros_maca_lapis.png','03_globo_terrestre.png','04_diploma_canudo.png','04_quadro_professor.png','05_diploma_canudo.png','05_quadro_academico.png','06_caneca_material_escolar.png','06_caneca_professor.png','caneca-professor.png','corujinha-professora.png','diploma-professor.png','globo-academico.png','livros-maca-lapis.png','quadro-academico.png','arvore-natalina.png','boneco-de-neve.png','papai-noel.png','rena-natalina.png']){
  assert.equal(existsSync(new URL('../'+path,import.meta.url)),false,'Arquivo solto/repetido permaneceu na raiz: '+path);
}
assert.ok(pkg.scripts['test:catalogo'].includes('tests/temas-imagens-professor-natal-v167.test.mjs'));
new Function(editor);
console.log('LIBRIA: imagens de Natal e Professor organizadas, arquivos repetidos removidos e cache offline validado.');
