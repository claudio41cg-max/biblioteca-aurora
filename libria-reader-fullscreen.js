/* Tela cheia dos leitores LIBRIA: usa a Fullscreen API quando o aparelho
   permite e, sem ela (ex.: iPhone), ocupa a janela inteira por CSS.
   A folha nunca é cortada: quem chama decide como reajustar o tamanho.
   O botão de sair é pequeno, semitransparente e SOME SOZINHO após 2,5s
   para não esconder o texto (relato do Claudio na v191): tocar na tela
   traz o botão de volta, e esse toque de revelar não vira a página. */
(() => {
  'use strict';
  const HIDE_AFTER_MS = 2500;
  function attach({button, root, onChange} = {}) {
    if (!button || !root) return null;
    let active = false;
    let native = false;
    let hideTimer = null;
    let buttonHidden = false;
    const setButtonHidden = hidden => {
      buttonHidden = hidden;
      button.classList.toggle('libria-fs-button-hidden', hidden);
      button.setAttribute('aria-hidden', String(hidden));
      button.tabIndex = hidden ? -1 : 0;
    };
    const scheduleHide = () => {
      clearTimeout(hideTimer);
      if (!active) return;
      hideTimer = setTimeout(() => setButtonHidden(true), HIDE_AFTER_MS);
    };
    const revealButton = () => {
      if (!active) return;
      setButtonHidden(false);
      scheduleHide();
    };
    const sync = () => {
      root.classList.toggle('libria-reader-fullscreen', active);
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('aria-label', active ? 'Sair da tela cheia' : 'Ler em tela cheia');
      button.title = active ? 'Sair da tela cheia' : 'Tela cheia';
      button.textContent = active ? '⤢' : '⛶';
    };
    const notify = () => {
      sync();
      if (active) revealButton();
      else { clearTimeout(hideTimer); setButtonHidden(false); }
      requestAnimationFrame(() => onChange?.(active));
      setTimeout(() => onChange?.(active), 320);
    };
    // Toque com o botão escondido só revela o botão: não vira a página
    // nem aciona o folheio nesse toque.
    root.addEventListener('pointerdown', event => {
      if (!active) return;
      if (buttonHidden && !button.contains(event.target)) {
        event.preventDefault();
        event.stopPropagation();
        revealButton();
        const swallowClick = click => {
          click.preventDefault();
          click.stopPropagation();
        };
        root.addEventListener('click', swallowClick, {capture: true, once: true});
        setTimeout(() => root.removeEventListener('click', swallowClick, true), 400);
      } else {
        scheduleHide();
      }
    }, true);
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
