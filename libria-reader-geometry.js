/* Geometria dos leitores LIBRIA (v191).
   Regras do Claudio: a página do PDF aparece INTEIRA, sem cortar palavra
   nenhuma; em tela cheia a FOLHA ocupa a tela toda do telefone, de ponta
   a ponta, sem faixa marrom sobrando. Funções puras, testáveis sem DOM. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.LibriaReaderGeometry = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  // Tamanho da folha do PDF.
  // - Tela cheia: a folha é exatamente a janela (retrato: 100dvw x 100dvh;
  //   paisagem: cada folha da dupla ocupa metade da largura e toda a altura).
  // - Normal: a folha usa quase toda a largura livre; só reserva o espaço
  //   do volume decorativo (folha virada à esquerda + corte à direita).
  function pdfLeafSize({innerWidth, innerHeight, viewportWidth, viewportHeight,
                        portrait = true, ratio = 0.72, fullscreen = false} = {}) {
    const pageRatio = clamp(Number(ratio) || 0.72, 0.3, 2.5);
    if (fullscreen) {
      const width = portrait ? Math.floor(innerWidth) : Math.floor(innerWidth / 2);
      return {width: Math.max(1, width), height: Math.max(1, Math.floor(innerHeight))};
    }
    const availableWidth = portrait
      ? Math.min(540, innerWidth - 36, viewportWidth - 36)
      : Math.min(540, Math.min(innerWidth - 84, viewportWidth - 24) / 2);
    const availableHeight = Math.max(200, viewportHeight - (portrait ? 8 : 45));
    const width = Math.max(150, Math.floor(Math.min(availableWidth, availableHeight * pageRatio)));
    const height = Math.max(200, Math.floor(width / pageRatio));
    return {width, height};
  }

  // Página do PDF contida INTEIRA dentro da folha, sem deformar nem cortar:
  // devolve o retângulo onde a página é desenhada (object-fit: contain).
  // insetFraction deixa uma respiração mínima para o texto nunca encostar
  // na borda da folha nem sumir sob a sombra da dobra.
  function containedPage({leafWidth, leafHeight, pageRatio, insetFraction = 0.015} = {}) {
    const ratio = clamp(Number(pageRatio) || 0.72, 0.1, 5);
    const inset = clamp(Number(insetFraction) || 0, 0, 0.2);
    const usableWidth = leafWidth * (1 - inset * 2);
    const usableHeight = leafHeight * (1 - inset * 2);
    const width = Math.min(usableWidth, usableHeight * ratio);
    const height = width / ratio;
    return {
      width, height,
      x: (leafWidth - width) / 2,
      y: (leafHeight - height) / 2,
      right: (leafWidth + width) / 2,
      bottom: (leafHeight + height) / 2,
    };
  }

  // Tamanho da folha EPUB/TXT.
  // - Tela cheia: folha exatamente do tamanho da área livre (a tela toda,
  //   pois o palco ocupa 100dvw x 100dvh sem padding nesse modo).
  // - Normal: proporção de livro, cabendo inteira na área livre.
  function epubLeafSize({availableWidth, availableHeight, innerWidth,
                         fullscreen = false} = {}) {
    if (fullscreen) {
      return {
        width: Math.max(1, Math.floor(availableWidth)),
        height: Math.max(1, Math.floor(availableHeight)),
      };
    }
    const ratio = innerWidth <= 670 ? 0.64 : 0.72;
    const width = Math.max(155, Math.floor(Math.min(availableWidth, availableHeight * ratio, 520)));
    return {width, height: Math.floor(width / ratio)};
  }

  return {pdfLeafSize, containedPage, epubLeafSize};
});
