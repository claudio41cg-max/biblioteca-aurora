/* Módulos secundários da home: animação de exclusão e laboratório de
   desfragmentação só são necessários depois da abertura. Carregá-los no
   tempo ocioso deixa a estante aparecer sem baixar nem executar esses
   arquivos no caminho crítico. Todas as chamadas a AuroraBookParticles
   já são opcionais (?.), então excluir um livro antes do carregamento
   simplesmente pula a animação, sem afetar a exclusão em si. */
(() => {
  'use strict';
  const files = [
    './aurora-exclusao-particulas.js?v=10',
    './aurora-desfragmentacao-lab.js?v=4'
  ];
  let started = false;
  function loadNext(index) {
    if (index >= files.length) return;
    const script = document.createElement('script');
    script.src = files[index];
    script.onload = () => loadNext(index + 1);
    script.onerror = () => loadNext(index + 1);
    document.head.append(script);
  }
  function start() {
    if (started) return;
    started = true;
    loadNext(0);
  }
  if (typeof requestIdleCallback === 'function') {
    requestIdleCallback(start, {timeout: 3000});
  } else if (document.readyState === 'complete') {
    setTimeout(start, 800);
  } else {
    window.addEventListener('load', () => setTimeout(start, 800), {once: true});
  }
  // Quem interagir antes do tempo ocioso também recebe os módulos.
  window.addEventListener('pointerdown', start, {once: true, passive: true});
})();
