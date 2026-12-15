import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';

const lab=readFileSync(new URL('../aurora-desfragmentacao-lab.js',import.meta.url),'utf8');
const engine=readFileSync(new URL('../aurora-exclusao-particulas.js',import.meta.url),'utf8');
const actions=readFileSync(new URL('../aurora-acoes-livro.js',import.meta.url),'utf8');
const three=readFileSync(new URL('../aurora-livro-3d.mjs',import.meta.url),'utf8');
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const lazy=readFileSync(new URL('../libria-lazy-secundarios.js',import.meta.url),'utf8');

test('script do laboratório integrado tem sintaxe válida',()=>{
  assert.doesNotThrow(()=>new Script(lab));
});

test('laboratório abre o mesmo visor 3D da Biblioteca Aurora',()=>{
  assert.ok(lab.includes("window.AuroraShelfViewer.open(launch,createDemoBook())"));
  assert.ok(lab.includes("showcase.classList.add('aurora-lab-demo')"));
  assert.ok(lab.includes("window.AuroraBookActions?.capture(scene,cssBook,{volumePose:true,pitch:.16,yaw:.72})"));
  assert.ok(actions.includes('function capture(scene,css,options={})'));
  assert.ok(actions.includes('captureFrame?.(options)'));
  assert.ok(three.includes('function captureFrame(options={})'));
  assert.ok(three.includes('const useVolumePose=Boolean(options.volumePose&&currentBook&&!opening)'));
  assert.ok(three.includes('rotation={x:previous.x,y:previous.y}'));
  assert.ok(html.includes('libria-lazy-secundarios.js?v=1'));
  assert.ok(lazy.includes('aurora-desfragmentacao-lab.js?v=4'));
});

test('livro de teste é um modelo 3D temporário e não é salvo no acervo',()=>{
  assert.ok(lab.includes("format:'demo'"));
  assert.ok(lab.includes("id:'aurora-lab-demo-v117'"));
  assert.ok(lab.includes('cover:drawCover(false),back:drawCover(true),spine:drawSpine()'));
  assert.ok(lab.includes("window.addEventListener('aurora:book-closed',cleanup)"));
  assert.equal(lab.includes('indexedDB'),false);
  assert.equal(lab.includes('localStorage'),false);
  assert.equal(lab.includes('AuroraBookActions.erase'),false);
});

test('o toque na capa do exemplar temporário não abre o leitor',()=>{
  assert.ok(lab.includes("window.addEventListener('aurora:open-book',event=>"));
  assert.ok(lab.includes('event.stopImmediatePropagation()'));
  assert.ok(lab.includes('window.Aurora3D?.reset?.()'));
});

test('o laboratório usa o motor de poeira sem pedaços de capa',()=>{
  assert.ok(lab.includes('window.AuroraBookParticles?.play(shot)'));
  assert.ok(lab.includes('shot.dustParticleScale=Number(slider.value)||1'));
  assert.ok(lab.includes('shot.dustScale=1.12'));
  assert.ok(engine.includes('dustParticleScale=clamp(Number(snapshot.dustParticleScale)||1,.7,1)'));
  assert.equal(engine.includes('const chunks=[];'),false);
});

test('som externo e vibração são opcionais e controlados pelos checkboxes',()=>{
  assert.ok(lab.includes('shot.soundEnabled=sound.checked'));
  assert.ok(lab.includes('shot.hapticEnabled=vibration.checked'));
  assert.ok(engine.includes('https://spritepilot.com/free-assets/sound-effects/magic/spell-cast.ogg'));
  assert.ok(engine.includes('https://spritepilot.com/free-assets/sound-effects/magic/wind-spell.ogg'));
  assert.ok(engine.includes('https://spritepilot.com/free-assets/sound-effects/magic/buff.ogg'));
  assert.equal(engine.includes('assets.sfx.woven.video'),false);
  assert.ok(engine.includes('navigator.vibrate([8,34,7])'));
  assert.equal(lab.includes('AudioContext'),false);
});

test('a captura do livro 3D é a mesma função usada na exclusão normal',()=>{
  assert.match(actions,/window\.AuroraBookActions=\{[\s\S]*?erase,capture,mount/);
  assert.ok(actions.includes('function capture(scene,css,options={})'));
  assert.ok(three.includes('if(frontHinge)frontHinge.rotation.y=previous.hinge'));
});

