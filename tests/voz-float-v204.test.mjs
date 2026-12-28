import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const voz=read('aurora-voz-bonita.js'),sw=read('sw.js');
function loadVoz(extra={}){
  const store={};
  const el=()=>({style:{},dataset:{},classList:{toggle(){},add(){},remove(){}},appendChild(){},addEventListener(){},setAttribute(){},contains:()=>false});
  const sandbox={navigator:{onLine:true},console,setTimeout,clearTimeout,setInterval,clearInterval,Promise,Math,JSON,Error,Date,
    localStorage:{getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v);}},
    document:{createElement:el,createTextNode:t=>({text:t}),head:{appendChild(){}},documentElement:{appendChild(){}}},
    getComputedStyle:()=>({position:'relative'}),
    fetch:extra.fetch||(()=>Promise.reject(new Error('sem rede'))),
    Audio:extra.Audio||class{play(){return Promise.resolve();}pause(){}},
    SpeechSynthesisUtterance:class{constructor(t){this.text=t;}}};
  sandbox.window=sandbox;
  sandbox.speechSynthesis=extra.speechSynthesis||{speak(){},cancel(){},pause(){},resume(){}};
  vm.createContext(sandbox);vm.runInContext(voz,sandbox);
  return sandbox.window.LibriaVoz;
}
test('v204: estilos de voz sensual/grossa/bonita/cinema mudam prosody e guardam',()=>{
  const v=loadVoz();const e=v.analyzeEmotion('Ele entrou devagar.');
  const nat=v._finalProsody(e,'romance',0.9,'narrador','natural');
  const sen=v._finalProsody(e,'romance',0.9,'narrador','sensual');
  const gro=v._finalProsody(e,'romance',0.9,'narrador','grossa');
  const bon=v._finalProsody(e,'romance',0.9,'narrador','bonita');
  const cin=v._finalProsody(e,'romance',0.9,'narrador','cinema');
  assert.ok(sen.rate<nat.rate&&sen.pitch<nat.pitch&&sen.pause>nat.pause,'sensual lento suave grave respirado');
  assert.ok(gro.pitch<sen.pitch&&gro.volume>nat.volume,'grossa mais grave e forte');
  assert.ok(bon.pitch>nat.pitch&&bon.rate<nat.rate,'bonita suave');
  assert.ok(cin.pitch<nat.pitch&&cin.volume>nat.volume,'cinema grave');
  assert.equal(v.setVoiceStyle('sensual'),'sensual');assert.equal(v.getVoiceStyle(),'sensual');
  assert.equal(v.setVoiceStyle('x'),'natural');
  assert.match(voz,/Romance sensual|romance sensual/);assert.match(voz,/libria-voz-estilo-voz/);
});
test('v204: pausa congela e retoma no mesmo trecho, parar encerra',async()=>{
  const calls=[];let audio;
  class FakeAudio{constructor(){audio=this;this.duration=2;this.currentTime=0;}
    play(){calls.push('play');return Promise.resolve();}
    pause(){calls.push('pause');}}
  const fetch=async()=>({ok:true,json:async()=>({audio:'ZmFrZQ=='})});
  const v=loadVoz({fetch,Audio:FakeAudio});
  let ended=false;const states=[];
  v.onState(s=>states.push(s));
  v.speak('Ela abriu a porta devagar e olhou para ele com carinho.',{onend:()=>{ended=true;}});
  await new Promise(r=>setTimeout(r,60));
  assert.equal(v.speaking,true);
  assert.equal(v.pause(),true);assert.equal(v.paused,true);
  await new Promise(r=>setTimeout(r,80));
  assert.equal(ended,false,'pausado não termina');
  assert.equal(v.resume(),true);assert.equal(v.paused,false);
  assert.ok(calls.includes('pause')&&calls.filter(c=>c==='play').length>=2,'pausou e retomou o áudio');
  v.stop();if(audio&&audio.onended)audio.onended();assert.equal(v.speaking,false);assert.equal(v.paused,false);
  assert.ok(states.includes('playing')&&states.includes('paused'));
});
test('v204: controle flutuante nos três leitores, some em 3s',()=>{
  assert.match(voz,/mountFloating/);assert.match(voz,/libria-voz-float-on/);
  assert.match(voz,/3000/);assert.match(voz,/pointerdown/);
  for(const f of ['aurora-epub-reader.js','aurora-estante.js','meus-livros.html'])
    assert.match(read(f),/mountFloating/,f);
  assert.match(sw,/libria-v204/);
  assert.match(read('index.html'),/aurora-voz-bonita\.js\?v=5/);
});
