/* Pranchas, peças e pontos de apoio usados na oficina e na biblioteca. */
(() => {
  'use strict';
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const ledColors = Object.freeze({warm:[255,209,138],white:[255,248,232],green:[74,220,116],blue:[70,158,255],pink:[255,111,176],lilac:[184,139,255],orange:[255,143,64],red:[255,75,75],cyan:[66,220,229],gold:[232,184,77],violet:[129,61,223],turquoise:[37,199,181]});
  function setLighting(target,intensity=70,color='warm'){
    if(!target?.style?.setProperty)return;
    const rgb=ledColors[color]||ledColors.warm;
    const rgba=alpha=>'rgba('+rgb.join(',')+','+alpha+')';
    const values={
      '--led-intensity':clamp(Number(intensity)||0,0,100)/100,
      '--led-edge':rgba(.28),'--led-mid':rgba(.72),'--led-core':rgba(.82),
      '--led-line-halo':rgba(.42),'--led-line-glow':rgba(.28),
      '--led-wash-strong':rgba(.48),'--led-wash-mid':rgba(.34),
      '--led-wash-soft':rgba(.20),'--led-wash-fade':rgba(.085),'--led-wash-end':rgba(0),
      '--led-radial-strong':rgba(.46),'--led-radial-mid':rgba(.25),'--led-radial-end':rgba(0),
      '--led-near-strong':rgba(.34),'--led-near-mid':rgba(.22),'--led-near-end':rgba(0)
    };
    for(const [name,value] of Object.entries(values))target.style.setProperty(name,String(value));
  }
  const wallAccentPalettes = Object.freeze({
    tijolos:[{label:'Terracota',value:'#B87962'},{label:'Ferrugem',value:'#A66E5C'},{label:'Cobre',value:'#B58A73'},{label:'Areia',value:'#C7B29A'},{label:'Carvão',value:'#827B73'},{label:'Tijolo queimado',value:'#9B6554'}],
    ripas:[{label:'Mel',value:'#CBAA82'},{label:'Caramelo',value:'#B99270'},{label:'Mogno',value:'#96725E'},{label:'Café',value:'#887365'},{label:'Nogueira',value:'#806C5B'},{label:'Madeira natural',value:'#D1B58F'}],
    reboco:[{label:'Areia',value:'#D4C2A8'},{label:'Argila',value:'#C19B7F'},{label:'Taupe',value:'#A99B8C'},{label:'Cinza quente',value:'#AAA49C'},{label:'Marfim',value:'#E5DCCB'},{label:'Camurça',value:'#C1AA8D'}],
    botanico:[{label:'Musgo',value:'#879078'},{label:'Oliva',value:'#9A9A79'},{label:'Sálvia',value:'#AEB9A5'},{label:'Floresta',value:'#71897A'},{label:'Folha seca',value:'#B5A083'},{label:'Eucalipto',value:'#9BAFA6'}],
    rose:[{label:'Nude',value:'#D9C2B5'},{label:'Blush',value:'#D9B8BD'},{label:'Rosé antigo',value:'#C29AA1'},{label:'Malva',value:'#AE98A8'},{label:'Vinho',value:'#987984'},{label:'Champanhe',value:'#DDCBB4'}],
    cimento:[{label:'Concreto',value:'#AEB4B5'},{label:'Grafite',value:'#858B8E'},{label:'Prata',value:'#C4C9C8'},{label:'Aço',value:'#9AA5A9'},{label:'Cinza quente',value:'#A9A39B'},{label:'Chumbo',value:'#777F83'}],
    boiserie:[{label:'Esmeralda',value:'#6E9686'},{label:'Oliva',value:'#919A7A'},{label:'Verde profundo',value:'#5F8577'},{label:'Marfim',value:'#E8E0D2'},{label:'Ouro envelhecido',value:'#BBA77D'},{label:'Jade',value:'#87A99A'}],
    travertino:[{label:'Bege',value:'#DCCFB8'},{label:'Areia',value:'#D4C2A4'},{label:'Marfim',value:'#ECE5D7'},{label:'Taupe',value:'#B8AA98'},{label:'Bronze',value:'#AE9475'},{label:'Pedra clara',value:'#E2DACC'}],
    linho:[{label:'Palha',value:'#E2D5B9'},{label:'Champanhe',value:'#E9DCC0'},{label:'Dourado suave',value:'#D2BD91'},{label:'Bege',value:'#D8C9AF'},{label:'Castanho',value:'#B09A7A'},{label:'Creme',value:'#EEE5D6'}],
    original:[{label:'Petróleo',value:'#66847D'},{label:'Jade',value:'#83A699'},{label:'Verde profundo',value:'#55776D'},{label:'Ouro velho',value:'#BDAA7F'},{label:'Cinza esverdeado',value:'#A5B2A8'},{label:'Musgo',value:'#89967B'}]
  });
  function setWallAccent(target,color){
    if(!target?.style?.setProperty)return;
    const match=/^#([0-9a-f]{6})$/i.exec(String(color||''));
    const hex=match?'#'+match[1].toUpperCase():'transparent';
    const wash=match?'rgba('+parseInt(match[1].slice(0,2),16)+','+parseInt(match[1].slice(2,4),16)+','+parseInt(match[1].slice(4,6),16)+',.50)':'transparent';
    target.style.setProperty('--aurora-wall-accent-wash',wash);
    target.style.setProperty('--aurora-wall-accent-color',hex);
    target.style.setProperty('--aurora-wall-accent-opacity',match?'0.58':'0');
    if(target.dataset)target.dataset.wallAccent=match?'#'+match[1].toUpperCase():'';
  }
  function getWallPaletteSelection(shelf,wall=shelf?.wall||'tijolos'){
    const tones=shelf?.wallTones||{};
    const accents=shelf?.wallAccents||{};
    const modes=shelf?.wallPaletteModes||{};
    const accent=accents[wall]||(wall===shelf?.wall?shelf?.wallAccent:'')||'';
    const tone=tones[wall]||(wall===shelf?.wall?shelf?.wallTone:'')||'noite';
    const requestedMode=modes[wall]||(accent?'accent':'tone');
    const mode=requestedMode==='accent'&&accent?'accent':'tone';
    return {mode,tone,accent:mode==='accent'?accent:''};
  }
  const onBoard = item => item.mount === 'board' ||
    (item.mount !== 'wall' && String(item.src || '').startsWith('./assets/customizador/'));

  const svgNamespace='http://www.w3.org/2000/svg';
  // Pontos posicionados sobre as lâmpadas quentes já presentes na arte original.
  // As coordenadas são relativas à área da própria imagem, não ao tamanho do objeto.
  const natalBulbs=Object.freeze([
    [.48,.29,'#fff0c8'],[.34,.31,'#ffd98d'],[.41,.39,'#fff0c8'],
    [.59,.39,'#ffd98d'],[.72,.41,'#fff0c8'],[.50,.45,'#ffd98d'],
    [.61,.52,'#fff0c8'],[.82,.54,'#ffd98d'],[.21,.58,'#fff0c8'],
    [.38,.60,'#ffd98d'],[.53,.60,'#fff0c8'],[.72,.63,'#ffd98d'],
    [.15,.69,'#fff0c8'],[.33,.70,'#ffd98d'],[.59,.73,'#fff0c8'],
    [.85,.76,'#ffd98d'],[.41,.79,'#fff0c8'],[.64,.84,'#ffd98d'],
    [.84,.81,'#fff0c8'],[.15,.81,'#ffd98d'],[.31,.91,'#fff0c8']
  ]);

  function createNatalLights(image){
    const layer=document.createElementNS(svgNamespace,'svg');
    layer.classList.add('aurora-natal-luzes');
    layer.setAttribute('aria-hidden','true');
    layer.setAttribute('focusable','false');
    layer.setAttribute('preserveAspectRatio','xMidYMax meet');

    const paint=()=>{
      const ratio=image.naturalWidth&&image.naturalHeight
        ?image.naturalWidth/image.naturalHeight:.72;
      const width=ratio*100;
      layer.setAttribute('viewBox','0 0 '+width+' 100');
      layer.replaceChildren();
      natalBulbs.forEach(([x,y,color],index)=>{
        const lamp=document.createElementNS(svgNamespace,'g');
        lamp.classList.add('aurora-natal-lamp');
        lamp.style.setProperty('--natal-cor',color);
        lamp.style.setProperty('--natal-atraso','-'+((index*.43)%3.7).toFixed(2)+'s');
        lamp.style.setProperty('--natal-duracao',(2.7+(index%5)*.29).toFixed(2)+'s');
        const cx=width*x,cy=y*100;
        const halo=document.createElementNS(svgNamespace,'circle');
        halo.classList.add('aurora-natal-lamp-halo');
        halo.setAttribute('cx',String(cx));halo.setAttribute('cy',String(cy));halo.setAttribute('r','2.25');
        const core=document.createElementNS(svgNamespace,'circle');
        core.classList.add('aurora-natal-lamp-core');
        core.setAttribute('cx',String(cx));core.setAttribute('cy',String(cy));core.setAttribute('r','0.9');
        lamp.append(halo,core);
        layer.append(lamp);
      });
    };
    image.addEventListener('load',paint,{once:true});
    paint();
    return layer;
  }

  function position(element, item) {
    const size = clamp(Number(item.size) || 88, 44, 160);
    element.style.setProperty('--object-size', size + 'px');
    element.style.setProperty('--object-left', clamp(Number(item.x) || 0, 0, 100) + '%');
    /* Altura livre: o objeto fica onde a pessoa soltou, inclusive
       acima da prateleira. Sem altura salva, apoia na tábua (0). */
    element.style.setProperty('--object-bottom', clamp(Number(item.bottom) || 0, 0, 100) + '%');
    element.style.setProperty('--object-rotation', ((Number(item.rotation) || 0)+(item.orientation==='horizontal'?90:0)) + 'deg');
    element.style.setProperty('--object-yaw',(Number(item.yaw)||0)+'deg');
    element.style.zIndex=String(Number.isFinite(item.layer)?item.layer:4);
    element.style.setProperty('--object-fit-x','0px');
    element.style.setProperty('--object-fit-y','0px');
    if(item.rotation || item.orientation==='horizontal' || item.yaw) requestAnimationFrame(()=>{
      if(!element.isConnected)return;
      const box=element.getBoundingClientRect(),area=element.parentElement.getBoundingClientRect();
      const dx=box.left<area.left?area.left-box.left:box.right>area.right?area.right-box.right:0;
      element.style.setProperty('--object-fit-x',dx+'px');
      if(onBoard(item)&&!(Number(item.bottom)>0))element.style.setProperty('--object-fit-y',(area.bottom-box.bottom)+'px');
    });
  }

  function objects(items, sectionIndex, {editable = false, selectedId = null} = {}) {
    const layer = document.createElement('div');
    layer.className = 'shelf-object-layer';
    layer.dataset.section = String(sectionIndex);
    for (const savedItem of items || []) {
      if (!savedItem || Number(savedItem.section) !== sectionIndex || !savedItem.src) continue;
      /* v199: nunca reatribuir a constante do laço — isso lançava
         TypeError e a estante inteira ficava só com a parede. */
      const item = {...savedItem, src: String(savedItem.src).replace(/\/(pendulo-newton|relogio-mesa|ampulheta|oculos-leitura|vela-pote-vidro|planta-flores-coloridas)\.png$/, '/$1.svg')};
      const element = document.createElement(editable ? 'button' : 'span');
      element.className = 'shelf-object';
      if (editable) {
        element.type = 'button';
        element.dataset.objectId = item.id;
        element.setAttribute('aria-label', item.name + ' na prateleira ' + (sectionIndex + 1) + '. Arraste para reposicionar.');
        element.classList.toggle('selected', item.id === selectedId);
      }
      if (onBoard(item)) {
        element.classList.add('on-board');
        // Distância da borda do PNG à base física do vaso, do castiçal ou do globo.
        const overhang = {'folhagem-pendente.png':18.75,'velas-marfim.png':2.7,'globo-antigo.png':2.5};
        element.style.setProperty('--overhang', (overhang[item.src.split('/').pop()] || 0) + '%');
      }
      position(element,item);
      const image = document.createElement('img');
      image.src = item.src;
      image.alt = editable ? '' : item.name || '';
      image.draggable = false;
      try {
        if (item.src === './assets/customizador/aquario.webp' && window.AuroraAquario) {
          element.append(window.AuroraAquario.create(image));
        } else {
          element.append(image);
          const sourcePath=String(item.src).split(/[?#]/,1)[0];
          if(sourcePath.endsWith('/assets/customizador/natal-arvore.png')){
            element.classList.add('aurora-natal-arvore');
            element.append(createNatalLights(image));
          }
          if (item.src === './assets/customizador/velas-marfim.png' || item.src === './assets/customizador/velas-bandeja.webp' || (item.src === './assets/customizador/vela-pote-vidro.png' || item.src === './assets/customizador/vela-pote-vidro.svg')) {
            window.AuroraChamas?.mount(element, image);
          }
          window.AuroraObjetosVivos?.mount(element, image, editable);
        }
      } catch (error) {
        /* Um objeto com problema continua visível como imagem simples;
           ele nunca pode derrubar as prateleiras e os livros. */
        console.warn('Objeto da estante sem animação:', item.name || item.src, error);
        if (!image.isConnected) element.append(image);
      }
      layer.append(element);
    }
    return layer;
  }

  function setModel(section, model = 'classic') {
    const board = section?.querySelector('.shelf-board');
    if (!board) return;
    const enabled = model === 'led-3';
    section.dataset.shelfModel = enabled ? 'led-3' : 'classic';
    board.dataset.shelfModel = enabled ? 'led-3' : 'classic';
    let led = Array.from(section.children).find(child => child.classList?.contains('shelf-led'));
    if (enabled && !led) {
      led = document.createElement('span');
      led.className = 'shelf-led';
      led.setAttribute('aria-hidden','true');
      section.append(led);
    } else if (!enabled && led) {
      led.remove();
    }
  }

  function section(items, sectionIndex, options) {
    const section = document.createElement('div');
    section.className = 'shelf-section';
    section.setAttribute('aria-label', 'Prateleira ' + (sectionIndex + 1));
    const board = document.createElement('div');
    board.className = 'shelf-board';
    board.setAttribute('aria-hidden','true');
    section.append(objects(items,sectionIndex,options),board);
    setModel(section,options?.shelfModel);
    return section;
  }

  window.AuroraShelfScene = {section,objects,position,onBoard,setModel,setLighting,ledColors,setWallAccent,getWallPaletteSelection,wallAccentPalettes};
})();
