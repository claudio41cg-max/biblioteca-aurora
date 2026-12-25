(() => {
  'use strict';
  const listKey = 'aurora-estantes-personalizadas-v1';
  const DEFAULT_SHELF_ID = 'libria-estante-principal-v2';
  const LEGACY_DEFAULT_SHELF_ID = 'libria-estante-principal-v1';
  const DEFAULT_SHELF = Object.freeze({
    id:DEFAULT_SHELF_ID,name:'Minha estante',genre:'',wall:'tijolos',wallTone:'noite',
    wood:'nogueira',shelfTone:'natural',shelfModel:'classic',light:85,sections:1,objects:[],published:true
  });
  const byId = id => document.getElementById(id);
  const canvas = byId('personalCanvas');
  const scene = byId('personalScene');
  const previous = byId('shelfPrevious');
  const next = byId('shelfNext');
  const addBook = byId('addShelfBook');
  const edit = byId('editPersonalShelf');
  let published = [];
  let position = 0;

  function readPublished() {
    try {
      const stored = window.AuroraEstantesSalvas.read();
      return stored.filter(shelf => shelf?.id && shelf.id !== DEFAULT_SHELF_ID && shelf.id !== LEGACY_DEFAULT_SHELF_ID && shelf.published === true)
        .sort((a, b) => (a.publishedAt || 0) - (b.publishedAt || 0));
    } catch { return []; }
  }

  function readDefaultShelf() {
    try {
      const saved = window.AuroraEstantesSalvas.read().find(item => item?.id === DEFAULT_SHELF_ID);
      return saved ? {...DEFAULT_SHELF,...saved,id:DEFAULT_SHELF_ID} : {...DEFAULT_SHELF};
    } catch { return {...DEFAULT_SHELF}; }
  }

  function navigateTo(index) {
    const url = new URL(location.href);
    const shelf = published[index - 1];
    url.searchParams.set('estantes','1');
    if (index > 0 && shelf) url.searchParams.set('estante', shelf.id);
    else url.searchParams.delete('estante');
    url.searchParams.delete('livros');
    history.pushState(null, '', url);
    showCurrentShelf();
  }

  function showCurrentShelf() {
    const url = new URL(location.href);
    const id = url.searchParams.get('estante');
    const chooseBook = url.searchParams.get('livros') === '1';
    published = readPublished();
    const isDefault = !id || id === DEFAULT_SHELF_ID;
    const foundIndex = published.findIndex(shelf => shelf.id === id);
    position = isDefault || foundIndex < 0 ? 0 : foundIndex + 1;
    const shelf = isDefault || foundIndex < 0 ? readDefaultShelf() : published[foundIndex];
    const total = published.length + 1;
    previous.hidden = next.hidden = total === 1;
    previous.disabled = position === 0;
    next.disabled = position === total - 1;
    byId('shelfTitle').textContent = shelf.name || 'Minha estante';
    shelf.genre=window.LibriaGenres?.normalizeId(shelf.genre)||shelf.genre;
    const genreName = (window.AuroraShelf?.categories || window.LibriaGenres?.list() || []).find(item => item.id === shelf.genre)?.name || '';
    byId('shelfPosition').textContent = [total > 1 ? 'Estante ' + (position + 1) + ' de ' + total : '',genreName].filter(Boolean).join(' · ');
    byId('shelfSwitcher').hidden = false;
    if (shelf && byId('arrangeButton')?.getAttribute('aria-pressed') === 'true') byId('arrangeButton').click();
    if (shelf && !byId('roomPanel').hidden) byId('roomButton').click();
    document.body.classList.add('personal-shelf-open');
    // A estante de exibição é independente do catálogo. O catálogo permanece no DOM,
    // fora da tela, para que os livros antigos continuem acessíveis pelos gêneros.
    byId('library').hidden = false;
    byId('personalShelf').hidden = edit.hidden = false;
    addBook.hidden = false;
    window.AuroraEstanteExemplares.clear();
    scene.replaceChildren();

    {
      edit.href = './nova-estante.html?id=' + encodeURIComponent(shelf.id);
      const wallId=shelf.wall||'tijolos';
      const wallPalette=window.AuroraShelfScene.getWallPaletteSelection(shelf,wallId);
      canvas.dataset.wall=wallId;
      canvas.dataset.wallTone=wallPalette.mode==='tone'?wallPalette.tone:'accent';
      document.body.dataset.wall=wallId;
      document.body.dataset.wallTone=wallPalette.mode==='tone'?wallPalette.tone:'accent';
      window.AuroraShelfScene.setWallAccent(canvas,wallPalette.accent);
      window.AuroraShelfScene.setWallAccent(document.body,wallPalette.accent);
      canvas.dataset.shelf = shelf.wood || 'nogueira';
      canvas.dataset.shelfTone = shelf.shelfTone || 'natural';
      canvas.dataset.shelfModel = shelf.shelfModel || 'classic';
      const light = Math.max(.55, Math.min(1.18, (Number(shelf.light) || 85) / 85));
      canvas.style.setProperty('--environment-brightness', light);
      window.AuroraShelfScene.setLighting(canvas,shelf.ledIntensity,shelf.ledColor);
      canvas.querySelector('.canvas-light').style.opacity = Math.min(1, light);
      const objects = Array.isArray(shelf.objects) ? shelf.objects : [];
      let sections = Math.max(0, Math.min(8, Math.trunc(Number(shelf.sections) || 0)));
      /* Estante salva sem o número de prateleiras, mas com objetos,
         mostra as prateleiras dos objetos em vez de só a parede. */
      if (!sections && objects.length)
        sections = Math.max(1, Math.min(8, Math.max(...objects.map(item => (Number(item?.section) || 0) + 1))));
      addBook.hidden = !sections || !shelf.genre;
      addBook.textContent = 'Adicionar livros';
      for (let i = 0; i < sections; i++) {
        try { scene.append(window.AuroraShelfScene.section(objects, i, {shelfModel:shelf.shelfModel || 'classic'})); }
        catch (error) {
          console.warn('Prateleira sem objetos:', error);
          const fallback = document.createElement('div');
          fallback.className = 'shelf-section';
          fallback.setAttribute('aria-label', 'Prateleira ' + (i + 1));
          const board = document.createElement('div');
          board.className = 'shelf-board';
          board.setAttribute('aria-hidden', 'true');
          fallback.append(board);
          scene.append(fallback);
        }
      }
      addBook.disabled = !sections || !shelf.genre;
      if (!sections) {
        const link = document.createElement('a');
        link.className = 'create-first-section';
        link.href = edit.href;
        link.textContent = 'Adicionar a primeira prateleira';
        scene.append(link);
      }
      try { window.AuroraEstanteExemplares.render(shelf, scene); }
      catch (error) { console.warn('Livros da estante indisponíveis:', error); }
      if (chooseBook && sections) window.AuroraEstanteExemplares.openPicker();
    }
    window.AuroraLombadas?.processAll();
    if (id || chooseBook || url.searchParams.get('estantes') === '1') {
      url.searchParams.set('estantes','1');
      if (chooseBook) url.searchParams.delete('livros');
      if (isDefault || foundIndex < 0) url.searchParams.delete('estante');
      if (url.href !== location.href) history.replaceState(history.state, '', url);
    }
  }

  previous.addEventListener('click', () => navigateTo(position - 1));
  next.addEventListener('click', () => navigateTo(position + 1));
  addBook.addEventListener('click', () => window.AuroraEstanteExemplares.openPicker());
  window.addEventListener('popstate', () => {
    const selectedId = new URL(location.href).searchParams.get('estante');
    const currentId = position === 0 ? null : published[position - 1]?.id || null;
    if (selectedId !== currentId) showCurrentShelf();
  });
  window.addEventListener('pageshow', event => { if (event.persisted) showCurrentShelf(); });
  window.addEventListener('storage', event => {
    if (event.key === listKey || event.key === null) showCurrentShelf();
  });
  window.AuroraMinhasEstantes={refresh:showCurrentShelf};
  showCurrentShelf();
})();
