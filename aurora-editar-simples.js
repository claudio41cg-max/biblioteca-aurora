/* Editar estante simples: tocar de novo no mesmo lugar alterna entre
   livro e objeto sobrepostos (ex.: a coruja atrás dos livros), sem
   precisar tirar nada da frente. */
(() => {
  'use strict';
  const scene = document.getElementById('shelfScene');
  if (!scene) return;
  const selector = '[data-object-id], .editor-book-row > [data-personal-book-key]';
  let last = null;

  const keyOf = el => el.dataset.objectId ? 'objeto:' + el.dataset.objectId
    : 'livro:' + el.dataset.personalBookKey;

  function candidates(x, y) {
    const found = [];
    for (const node of document.elementsFromPoint(x, y)) {
      const el = node.closest?.(selector);
      if (el && scene.contains(el) && !found.includes(el)) found.push(el);
    }
    return found;
  }

  /* Devolve o elemento que o toque deve pegar. Na primeira vez é o de
     cima; tocando de novo no mesmo lugar, sem arrastar, é o próximo
     escondido atrás dele. */
  function pick(event, fallback) {
    if (!event || !Number.isFinite(event.clientX)) return fallback;
    /* Vários trechos do editor perguntam pelo mesmo toque: a resposta
       tem que ser a mesma, sem alternar de novo a cada pergunta. */
    if (last && last.pointerId === event.pointerId && last.picked &&
        Date.now() - last.time < 100 &&
        last.x === event.clientX && last.y === event.clientY) return last.picked;
    const list = candidates(event.clientX, event.clientY);
    if (list.length < 2) { last = null; return fallback || list[0] || null; }
    const ids = list.map(keyOf).join('|');
    const repeat = last && last.ids === ids && last.tapped &&
      Date.now() - last.time < 4000 &&
      Math.hypot(event.clientX - last.x, event.clientY - last.y) < 32;
    const index = repeat ? (last.index + 1) % list.length : 0;
    last = {ids, index, x: event.clientX, y: event.clientY,
      time: Date.now(), tapped: false, pointerId: event.pointerId,
      picked: list[index]};
    return list[index];
  }

  /* Só alterna quando o gesto anterior foi um toque, não um arrasto:
     arrastar o chapéu não pode trocar a seleção no meio do caminho. */
  window.addEventListener('pointerup', event => {
    if (last && last.pointerId === event.pointerId) {
      last.tapped = Math.hypot(event.clientX - last.x, event.clientY - last.y) < 8;
      last.time = Date.now();
    }
  }, true);
  window.addEventListener('pointercancel', () => { if (last) last.tapped = false; }, true);

  /* Um botão só, "Ajustar", fixo embaixo: aparece quando algo está
     selecionado e é o único caminho para abrir o painel. Tocar e
     arrastar só move; tocar sem arrastar só seleciona. */
  const ajustar = document.createElement('button');
  ajustar.type = 'button';
  ajustar.id = 'editarSimplesAjustar';
  ajustar.textContent = 'Ajustar';
  ajustar.hidden = true;
  document.body.append(ajustar);
  let alvo = null;
  ajustar.addEventListener('click', () => {
    if (!alvo) return;
    ajustar.hidden = true;
    if (alvo.tipo === 'objeto') window.AuroraObjectAdjust?.open(alvo.id);
    else window.AuroraBookAdjust?.open(alvo.id);
  });
  function mostrarAjustar(tipo, id) { alvo = {tipo, id}; ajustar.hidden = false; }
  function esconderAjustar() { alvo = null; ajustar.hidden = true; }
  /* Tocar num lugar vazio da estante limpa a seleção e some o botão. */
  scene.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    if (!candidates(event.clientX, event.clientY).length) {
      esconderAjustar();
      window.AuroraObjectAdjust?.close();
      window.AuroraBookAdjust?.close();
    }
  });

  window.AuroraEditarSimples = {pick, mostrarAjustar, esconderAjustar};
})();
