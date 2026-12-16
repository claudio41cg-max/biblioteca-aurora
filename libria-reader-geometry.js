/* Geometria dos leitores LIBRIA (v192).
   Regras do Claudio: a página do PDF aparece INTEIRA, sem cortar palavra
   nenhuma; em tela cheia a FOLHA ocupa a tela toda do telefone, de ponta
   a ponta, sem faixa marrom sobrando, e as LETRAS CRESCEM de verdade
   (as margens brancas da página são aparadas com respiração antes de
   ampliar). Funções puras, testáveis sem DOM. */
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
    // Reserva 56px de altura para a folha VIRANDO (ela gira e passa um
    // pouco da altura da folha parada): sem essa folga, a viewport
    // cortava a folha embaixo durante o folheio (relato do Claudio).
    const availableHeight = Math.max(200, viewportHeight - (portrait ? 56 : 45));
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

  // Aparo das margens brancas do PDF (v192): recebe as caixas do texto de
  // páginas de amostra, normalizadas 0..1 (left/top/right/bottom), e
  // devolve o recorte seguro da página. O recorte NUNCA entra no texto:
  // fica sempre com respiração ao redor da união das caixas, e o aparo
  // máximo por lado é limitado — se o texto encosta na borda, quase nada
  // é aparado. Amostra esparsa (capa, capítulo, página de imagem) não
  // apara: devolve a página inteira. Ampliar o recorte até a largura da
  // tela é o que faz a letra crescer na tela cheia.
  function contentCrop(boxes) {
    const full = {left: 0, top: 0, right: 1, bottom: 1, width: 1, height: 1, trimmed: false};
    const valid = (Array.isArray(boxes) ? boxes : []).filter(box => box
      && [box.left, box.top, box.right, box.bottom].every(Number.isFinite)
      && box.right > box.left && box.bottom > box.top);
    if (!valid.length) return full;
    const union = {
      left: Math.min(...valid.map(box => box.left)),
      top: Math.min(...valid.map(box => box.top)),
      right: Math.max(...valid.map(box => box.right)),
      bottom: Math.max(...valid.map(box => box.bottom)),
    };
    // Texto ocupando menos da metade da largura ou 40% da altura é
    // amostra não confiável (título de capítulo, legenda): não apara.
    if (union.right - union.left < 0.5 || union.bottom - union.top < 0.4) return full;
    const padX = 0.015, padY = 0.012;
    // Tetos de aparo por lado: o recorte pode aparar no máximo isto,
    // mesmo que a amostra sugira mais — margem de segurança para
    // cabeçalho, número de página e arte fora do bloco de texto.
    const left = clamp(Math.min(union.left - padX, 0.2), 0, 0.45);
    const right = clamp(Math.max(union.right + padX, 0.8), 0.55, 1);
    const top = clamp(Math.min(union.top - padY, 0.18), 0, 0.45);
    const bottom = clamp(Math.max(union.bottom + padY, 0.82), 0.55, 1);
    const width = right - left, height = bottom - top;
    if (width >= 0.99 && height >= 0.99) return full;
    return {left, top, right, bottom, width, height, trimmed: true};
  }

  // Proporção da folha depois do aparo e ganho de tamanho da letra ao
  // ampliar o recorte até a mesma largura em que a página inteira cabia.
  function croppedRatio(pageRatio, crop) {
    const ratio = clamp(Number(pageRatio) || 0.72, 0.1, 5);
    if (!crop || !crop.trimmed) return ratio;
    return ratio * (crop.width / crop.height);
  }
  function letterGain(crop) {
    return crop && crop.trimmed ? 1 / crop.width : 1;
  }

  return {pdfLeafSize, containedPage, epubLeafSize, contentCrop, croppedRatio, letterGain};
});
