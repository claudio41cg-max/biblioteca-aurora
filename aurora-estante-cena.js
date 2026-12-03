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
    tijolos:[{label:'Terracota',value:'#B85C3B'},{label:'Ferrugem',value:'#8B3F2D'},{label:'Cobre',value:'#B8734D'},{label:'Areia',value:'#C7A27A'},{label:'Carvão',value:'#5B514B'},{label:'Tijolo queimado',value:'#7B3429'}],
    ripas:[{label:'Mel',value:'#D4A373'},{label:'Caramelo',value:'#A66B42'},{label:'Mogno',value:'#75462F'},{label:'Café',value:'#593522'},{label:'Nogueira',value:'#38251D'},{label:'Madeira natural',value:'#C18A5A'}],
    reboco:[{label:'Areia',value:'#D6C1A3'},{label:'Argila',value:'#B98569'},{label:'Taupe',value:'#8C7B70'},{label:'Cinza quente',value:'#8A827B'},{label:'Marfim',value:'#E8DDCA'},{label:'Camurça',value:'#B59A7C'}],
    botanico:[{label:'Musgo',value:'#65764B'},{label:'Oliva',value:'#85834D'},{label:'Sálvia',value:'#9EAD8F'},{label:'Floresta',value:'#2F5540'},{label:'Folha seca',value:'#A17B4D'},{label:'Eucalipto',value:'#78978B'}],
    rose:[{label:'Nude',value:'#D7B6A6'},{label:'Blush',value:'#D99AA8'},{label:'Rosé antigo',value:'#B97786'},{label:'Malva',value:'#9C718C'},{label:'Vinho',value:'#713E55'},{label:'Champanhe',value:'#D7C0A4'}],
    cimento:[{label:'Concreto',value:'#92999C'},{label:'Grafite',value:'#4E555B'},{label:'Prata',value:'#B7BFC2'},{label:'Aço',value:'#6E7A82'},{label:'Cinza quente',value:'#8A8178'},{label:'Chumbo',value:'#3D444A'}],
    boiserie:[{label:'Esmeralda',value:'#176B52'},{label:'Oliva',value:'#667447'},{label:'Verde profundo',value:'#164436'},{label:'Marfim',value:'#E8DEC9'},{label:'Ouro envelhecido',value:'#A8874D'},{label:'Jade',value:'#4D8A76'}],
    travertino:[{label:'Bege',value:'#D7C3A1'},{label:'Areia',value:'#CBB18B'},{label:'Marfim',value:'#EAE1D0'},{label:'Taupe',value:'#A99A86'},{label:'Bronze',value:'#9B7651'},{label:'Pedra clara',value:'#D9D0C0'}],
    linho:[{label:'Palha',value:'#DCC99F'},{label:'Champanhe',value:'#E7D3A9'},{label:'Dourado suave',value:'#C6A56B'},{label:'Bege',value:'#CBB89A'},{label:'Castanho',value:'#9A7956'},{label:'Creme',value:'#E6D9C2'}],
    original:[{label:'Petróleo',value:'#24534D'},{label:'Jade',value:'#4E8A78'},{label:'Verde profundo',value:'#1E443D'},{label:'Ouro velho',value:'#A88A51'},{label:'Cinza esverdeado',value:'#788A80'},{label:'Musgo',value:'#64765A'}]
  });
  function setWallAccent(target,color){
    if(!target?.style?.setProperty)return;
    const match=/^#([0-9a-f]{6})$/i.exec(String(color||''));
    const hex=match?'#'+match[1].toUpperCase():'transparent';
    const wash=match?'rgba('+parseInt(match[1].slice(0,2),16)+','+parseInt(match[1].slice(2,4),16)+','+parseInt(match[1].slice(4,6),16)+',.62)':'transparent';
    target.style.setProperty('--aurora-wall-accent-wash',wash);
    target.style.setProperty('--aurora-wall-accent-color',hex);
    target.style.setProperty('--aurora-wall-accent-opacity',match?'0.72':'0');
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

  function position(element, item) {
    const size = clamp(Number(item.size) || 88, 44, 160);
    element.style.setProperty('--object-size', size + 'px');
    element.style.setProperty('--object-left', clamp(Number(item.x) || 0, 0, 100) + '%');
    element.style.setProperty('--object-bottom', (onBoard(item) ? 0 : clamp(Number(item.bottom) || 0, 0, 100)) + '%');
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
      if(onBoard(item))element.style.setProperty('--object-fit-y',(area.bottom-box.bottom)+'px');
    });
  }

  function objects(items, sectionIndex, {editable = false, selectedId = null} = {}) {
    const layer = document.createElement('div');
    layer.className = 'shelf-object-layer';
    layer.dataset.section = String(sectionIndex);
    for (const item of items || []) {
      if (!item || Number(item.section) !== sectionIndex || !item.src) continue;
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
      if (item.src === './assets/customizador/aquario.webp' && window.AuroraAquario) {
        element.append(window.AuroraAquario.create(image));
      } else {
        element.append(image);
        if (item.src === './assets/customizador/velas-marfim.png' || item.src === './assets/customizador/velas-bandeja.webp') {
          window.AuroraChamas?.mount(element, image);
        }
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
