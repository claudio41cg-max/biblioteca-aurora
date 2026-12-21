/* Objetos vivos novos: pêndulo de Newton, relógio e ampulheta.
   Mesmo padrão leve do aquário e das velas: a foto PNG transparente fica
   como base e só a parte que se mexe é desenhada por cima, sem biblioteca. */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let sequence = 0;

  function svg(tag, attributes = {}) {
    const node = document.createElementNS(NS, tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    return node;
  }
  function layer(width, height) {
    return svg('svg', {
      class: 'objeto-vivo', viewBox: `0 0 ${width} ${height}`,
      preserveAspectRatio: 'xMidYMax meet', 'aria-hidden': 'true', focusable: 'false'
    });
  }

  /* Pêndulo de Newton: as bolinhas das pontas são recortadas da própria
     foto e giram em volta do ponto onde o fio prende na barra de cima,
     alternando a batida como no objeto de mesa de verdade. */
  function pendulum(element, image, editable) {
    const width = 1280, height = 978;
    const ends = [
      {x: 313, y: 55, w: 142, h: 675, anchorX: 384, cls: 'pendulo-esquerda'},
      {x: 832, y: 55, w: 142, h: 675, anchorX: 902, cls: 'pendulo-direita'}
    ];
    const id = 'aurora-pendulo-' + (++sequence);
    const root = layer(width, height);
    const defs = svg('defs');
    defs.append(svg('image', {id: id + '-foto', href: image.getAttribute('src'), width, height}));
    const body = svg('clipPath', {id: id + '-corpo'});
    let cutout = `M0 0h${width}v${height}H0Z`;
    for (const e of ends) cutout += `M${e.x} ${e.y}h${e.w}v${e.h}h-${e.w}Z`;
    body.append(svg('path', {d: cutout, 'clip-rule': 'evenodd'}));
    defs.append(body);
    root.append(defs, svg('use', {href: '#' + id + '-foto', 'clip-path': `url(#${id}-corpo)`}));
    for (const e of ends) {
      const tip = svg('g', {class: e.cls});
      tip.style.transformOrigin = e.anchorX + 'px 44px';
      const crop = svg('svg', {x: e.x, y: e.y, width: e.w, height: e.h,
        viewBox: `${e.x} ${e.y} ${e.w} ${e.h}`, overflow: 'hidden'});
      crop.append(svg('use', {href: '#' + id + '-foto'}));
      tip.append(crop);
      root.append(tip);
    }
    element.append(root);
    element.classList.add('objeto-vivo-pendulo');
    /* Tocar começa a bater e vai parando aos poucos, como o de verdade.
       No Editar estante não: lá arrastar só move. */
    if (!editable && !reduced()) {
      const tips = root.querySelectorAll('.pendulo-esquerda,.pendulo-direita');
      let raf = 0, started = 0;
      const swing = now => {
        if (!root.isConnected) return;
        const t = (now - started) / 1000;
        const amplitude = 27 * Math.exp(-t / 7);
        if (amplitude < 0.4) {
          tips.forEach(tip => { tip.style.transform = 'rotate(0deg)'; });
          raf = 0; return;
        }
        const phase = Math.sin(2 * Math.PI * t / 2.4);
        tips[0].style.transform = `rotate(${-amplitude * Math.max(0, phase)}deg)`;
        tips[1].style.transform = `rotate(${amplitude * Math.max(0, -phase)}deg)`;
        raf = requestAnimationFrame(swing);
      };
      element.addEventListener('click', () => {
        started = performance.now();
        if (!raf) raf = requestAnimationFrame(swing);
      });
      element.style.cursor = 'pointer';
      element.title = 'Toque para o pêndulo bater';
    }
  }

  /* Relógio: o mostrador é redesenhado sobre a foto e os ponteiros
     seguem a hora real do aparelho, com o ponteiro de segundos andando. */
  function clock(element) {
    const cx = 559, cy = 531, rx = 475, ry = 455;
    const root = layer(1118, 1155);
    const id = 'aurora-relogio-' + (++sequence);
    const defs = svg('defs');
    const face = svg('radialGradient', {id: id + '-mostrador', cx: '42%', cy: '38%', r: '75%'});
    face.append(svg('stop', {offset: 0, 'stop-color': '#fbf5e4'}),
                svg('stop', {offset: 0.78, 'stop-color': '#f3ead2'}),
                svg('stop', {offset: 1, 'stop-color': '#e4d5b2'}));
    defs.append(face);
    root.append(defs);
    root.append(svg('ellipse', {cx, cy, rx, ry, fill: `url(#${id}-mostrador)`}));
    root.append(svg('ellipse', {cx, cy, rx, ry, fill: 'none', stroke: '#b08d4f', 'stroke-width': 6, opacity: 0.55}));
    for (let i = 0; i < 60; i++) {
      const a = i * Math.PI / 30, hour = i % 5 === 0;
      const r1 = hour ? 0.875 : 0.925, r2 = 0.965;
      root.append(svg('line', {
        x1: cx + rx * r1 * Math.sin(a), y1: cy - ry * r1 * Math.cos(a),
        x2: cx + rx * r2 * Math.sin(a), y2: cy - ry * r2 * Math.cos(a),
        stroke: '#4a3823', 'stroke-width': hour ? 8 : 3.4, 'stroke-linecap': 'round'
      }));
    }
    for (let n = 1; n <= 12; n++) {
      const a = n * Math.PI / 6;
      const text = svg('text', {
        x: cx + rx * 0.73 * Math.sin(a), y: cy - ry * 0.73 * Math.cos(a) + 32,
        'text-anchor': 'middle', class: 'relogio-numero'
      });
      text.textContent = String(n);
      root.append(text);
    }
    const hand = (length, width, color, cls) => {
      const g = svg('g', {class: cls});
      g.style.transformOrigin = cx + 'px ' + cy + 'px';
      g.append(svg('path', {
        d: `M${cx - width} ${cy + 40} L${cx} ${cy - length} L${cx + width} ${cy + 40} Z`,
        fill: color
      }));
      root.append(g);
      return g;
    };
    const hourHand = hand(230, 18, '#2b2118', 'relogio-hora');
    const minuteHand = hand(340, 13, '#2b2118', 'relogio-minuto');
    const secondHand = svg('g', {class: 'relogio-segundo'});
    secondHand.style.transformOrigin = cx + 'px ' + cy + 'px';
    secondHand.append(svg('line', {x1: cx, y1: cy + 64, x2: cx, y2: cy - 385,
      stroke: '#a33b2a', 'stroke-width': 6.5, 'stroke-linecap': 'round'}));
    secondHand.append(svg('circle', {cx, cy: cy + 84, r: 15, fill: '#a33b2a'}));
    root.append(secondHand);
    root.append(svg('circle', {cx, cy, r: 25, fill: '#8a6a34', stroke: '#5d451d', 'stroke-width': 5}));
    element.append(root);

    const tick = () => {
      if (!root.isConnected) { clearInterval(timer); return; }
      const now = new Date();
      const s = now.getSeconds() + now.getMilliseconds() / 1000;
      const m = now.getMinutes() + s / 60;
      const h = (now.getHours() % 12) + m / 60;
      hourHand.style.transform = `rotate(${h * 30}deg)`;
      minuteHand.style.transform = `rotate(${m * 6}deg)`;
      secondHand.style.transform = `rotate(${s * 6}deg)`;
    };
    const timer = setInterval(tick, 100);
    tick();
  }

  /* Ampulheta: a areia cai em fio contínuo por cinco minutos, o monte
     de baixo cresce e o de cima diminui. Quando a areia acaba, tocar
     nela vira a ampulheta e a areia cai de novo. */
  function hourglass(element, image, editable) {
    const wrap = document.createElement('span');
    wrap.className = 'objeto-vivo-wrap';
    element.insertBefore(wrap, image);
    wrap.append(image);
    const cx = 358;
    const root = layer(718, 1391);
    const id = 'aurora-ampulheta-' + (++sequence);
    const defs = svg('defs');
    const sand = svg('linearGradient', {id: id + '-areia', x1: 0, y1: 0, x2: 0, y2: 1});
    sand.append(svg('stop', {offset: 0, 'stop-color': '#e3b356'}),
                svg('stop', {offset: 1, 'stop-color': '#b57f22'}));
    const grain = svg('pattern', {id: id + '-grao', width: 26, height: 26, patternUnits: 'userSpaceOnUse'});
    for (const [gx, gy, gr, go] of [[5,7,2.6,.5],[16,4,1.8,.35],[22,15,2.4,.45],[9,19,1.7,.3],[19,23,2.1,.4],[3,24,1.5,.3]])
      grain.append(svg('circle', {cx: gx, cy: gy, r: gr, fill: '#8a5a12', opacity: go}));
    defs.append(sand, grain);
    root.append(defs);
    const topSand = svg('path', {fill: `url(#${id}-areia)`, opacity: 0.98});
    const bottomSand = svg('path', {fill: `url(#${id}-areia)`, opacity: 0.98});
    const topGrain = svg('path', {fill: `url(#${id}-grao)`});
    const bottomGrain = svg('path', {fill: `url(#${id}-grao)`});
    const stream = svg('line', {x1: cx, x2: cx, y1: 730, y2: 1094, class: 'ampulheta-fio'});
    root.append(bottomSand, bottomGrain, topSand, topGrain, stream);
    wrap.append(root);
    element.classList.add('objeto-vivo-ampulheta');

    const CYCLE = 300000, FLIP = 1150;
    let start = performance.now();
    let flipping = false;
    const draw = progress => {
      const levelY = 430 + progress * 170;
      const halfTop = 195 - progress * 140;
      topSand.setAttribute('d',
        `M${cx - halfTop} ${levelY} L${cx + halfTop} ${levelY} L${cx + 14} 730 L${cx - 14} 730 Z`);
      const peakY = 1180 - progress * 180;
      const halfBottom = 100 + progress * 105;
      bottomSand.setAttribute('d',
        `M${cx - halfBottom} 1210 Q${cx - halfBottom * 0.45} ${peakY + 40} ${cx} ${peakY} ` +
        `Q${cx + halfBottom * 0.45} ${peakY + 40} ${cx + halfBottom} 1210 ` +
        `Q${cx} 1245 ${cx - halfBottom} 1210 Z`);
      topGrain.setAttribute('d', topSand.getAttribute('d'));
      bottomGrain.setAttribute('d', bottomSand.getAttribute('d'));
      stream.setAttribute('y2', String(peakY + 4));
      stream.style.opacity = progress >= 1 ? '0' : '1';
    };
    draw(0);
    if (reduced()) { draw(0.35); return; }
    let done = false;
    const frame = now => {
      if (!root.isConnected) return;
      if (!flipping && !done) {
        const elapsed = now - start;
        if (elapsed >= CYCLE) { done = true; draw(1); }
        else draw(elapsed / CYCLE);
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    /* Tocar vira a ampulheta e a areia cai de novo. No Editar, não. */
    if (!editable) {
      element.addEventListener('click', () => {
        if (flipping) return;
        flipping = true;
        wrap.style.transform = 'rotate(180deg)';
        setTimeout(() => {
          wrap.style.transition = 'none';
          wrap.style.transform = 'rotate(0deg)';
          draw(0);
          start = performance.now();
          done = false;
          flipping = false;
          requestAnimationFrame(() => { wrap.style.transition = ''; });
        }, FLIP);
      });
      element.style.cursor = 'pointer';
      element.title = 'Toque para virar a ampulheta';
    }
  }

  const recipes = {
    'pendulo-newton': pendulum,
    'relogio-mesa': clock,
    'ampulheta': hourglass
  };
  function mount(element, image, editable) {
    const src = image.getAttribute('src') || '';
    const match = /(?:^|\/)assets\/customizador\/(pendulo-newton|relogio-mesa|ampulheta)\.(?:png|svg)(?:[?#].*)?$/.exec(src);
    if (!match || element.classList.contains('objeto-vivo-pronto')) return false;
    element.classList.add('objeto-vivo-pronto');
    recipes[match[1]](element, image, editable);
    return true;
  }
  window.AuroraObjetosVivos = {mount};
})();
