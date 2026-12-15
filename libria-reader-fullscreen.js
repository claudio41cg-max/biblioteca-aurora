/* Tela cheia dos leitores LIBRIA: usa a Fullscreen API quando o aparelho
   permite e, sem ela (ex.: iPhone), ocupa a janela inteira por CSS.
   A folha nunca é cortada: quem chama decide como reajustar o tamanho. */
(() => {
  'use strict';
  function attach({button, root, onChange} = {}) {
    if (!button || !root) return null;
    let active = false;
    let native = false;
    const sync = () => {
      root.classList.toggle('libria-reader-fullscreen', active);
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('aria-label', active ? 'Sair da tela cheia' : 'Ler em tela cheia');
      button.title = active ? 'Sair da tela cheia' : 'Tela cheia';
      button.textContent = active ? '⤢' : '⛶';
    };
    const notify = () => {
      sync();
      requestAnimationFrame(() => onChange?.(active));
      setTimeout(() => onChange?.(active), 320);
    };
    async function enter() {
      active = true;
      notify();
      try {
        if (root.requestFullscreen && !document.fullscreenElement) {
          await root.requestFullscreen({navigationUI: 'hide'});
          native = Boolean(document.fullscreenElement);
        }
      } catch {
        native = false; // fallback CSS já está ativo
      }
      notify();
    }
    async function exit() {
      active = false;
      notify();
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
      } catch {}
      native = false;
      notify();
    }
    button.addEventListener('click', () => { void (active ? exit() : enter()); });
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && active && native) {
        // Saiu pelo gesto/ESC do sistema: acompanha sem perder a página.
        active = false;
        native = false;
        notify();
      }
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && active && !document.fullscreenElement) void exit();
    });
    sync();
    return {
      get active() { return active; },
      enter,
      exit,
      toggle: () => (active ? exit() : enter()),
    };
  }
  window.LibriaReaderFullscreen = {attach};
})();
