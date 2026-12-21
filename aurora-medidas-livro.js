/* Painel de ajustes e seleção dos exemplares durante uma edição da estante. */
(() => {
  'use strict';
  const scene = document.getElementById('shelfScene');
  if (!scene) return;
  const canvas = scene.closest('.shelf-canvas');
  const selector = '.editor-book-row > [data-personal-book-key]';
  const choices = {
    height:[['original','Original'],['bolso','Bolso','17,5 cm'],['brochura','Brochura','21,6 cm'],['capa-dura','Capa dura','22,9 cm'],['grande','Grande','27,9 cm']],
    width:[['original','Original'],['fino','Fino'],['medio','Médio'],['grande','Grande']]
  };
  const yawFaces = {0:'Lombada',90:'Capa',180:'Corte das páginas',270:'Contracapa',360:'Lombada'};
  const api = () => window.AuroraEstanteExemplares;
  let sheet, session, encerrando=false;

  function setTab(name, focus = false) {
    for (const tab of sheet.querySelectorAll('[role=tab]')) {
      const selected = tab.dataset.tab === name;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !selected;
      if (selected && focus) tab.focus({preventScroll:true});
    }
    revealBook();
  }

  function showChoice() {
    for (const input of sheet.querySelectorAll('.medidas-opcoes input')) input.checked = session.draft[input.name] === input.value;
    sheet.querySelector('#medidas-prateleira').value = String(session.section);
    const pending = api().removalPending(session.key);
    const remove = sheet.querySelector('[data-action=remove]');
    remove.textContent = pending ? 'Desfazer exclusão' : 'Excluir da estante';
    remove.setAttribute('aria-pressed',String(pending));
    sheet.querySelector('.medidas-remocao-aviso').textContent = pending ? 'Excluindo da estante… O arquivo continuará no acervo.' : 'Excluir da estante mantém o livro no acervo.';
    const pose = session.pose;
    const yaw = pose.yaw ?? (pose.face === 'cover' ? 90 : 0);
    const slider = sheet.querySelector('#medidas-giro');
    slider.value = yaw;
    slider.setAttribute('aria-valuetext',yaw+' graus'+(yawFaces[yaw] ? ', '+yawFaces[yaw] : ''));
    sheet.querySelector('#medidas-giro-leitura').textContent = yaw+'°'+(yawFaces[yaw] ? ' · '+yawFaces[yaw] : '');
    for (const button of sheet.querySelectorAll('[data-field]')) {
      const selected = button.dataset.field === 'face' && pose.yaw != null ?
        yaw % 360 === (button.value === 'cover' ? 90 : 0) : button.value === pose[button.dataset.field];
      button.setAttribute('aria-pressed',String(selected));
    }
    sheet.querySelector('[data-action=unstack]').hidden = !pose.stackOn;
    sheet.querySelector('.medidas-deslocamento').hidden = !pose.stackOn;
    const offset = Math.round((pose.stackOffset || 0)*100);
    sheet.querySelector('#medidas-deslocamento').value = offset;
    sheet.querySelector('#medidas-deslocamento').setAttribute('aria-valuetext',offset===0?'Centralizado':Math.abs(offset)+'% para a '+(offset<0?'esquerda':'direita'));
    sheet.querySelector('.medidas-escala').textContent = Math.round(pose.scale * 100)+'%';
    sheet.querySelector('[data-action=smaller]').disabled = pose.scale <= .5;
    sheet.querySelector('[data-action=larger]').disabled = pose.scale >= 1.5;
    sheet.querySelector('.medidas-angulo').textContent = pose.angle ? ((pose.angle + 360) % 360)+'°' : '';
  }

  let saveTimer;
  /* Salva sozinho a cada mexida, sem Pronto e sem fechar a edição:
     a pessoa continua mexendo em livros e objetos na mesma tela. */
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      if (!session || session.saving) return;
      session.saving = true;
      try {
        await api().saveAppearanceSession({keepSession:true});
        session.saved = true;
        const button = [...scene.querySelectorAll(selector)]
          .find(node => node.dataset.personalBookKey === session.key);
        if (button) { session.button = button; markSelected(button,true); }
        sheet.querySelector('.medidas-status').textContent = '';
      } catch (error) {
        sheet.querySelector('.medidas-status').textContent =
          'Não foi possível salvar agora. Mexa de novo para tentar outra vez.';
      } finally {
        if (session) session.saving = false;
      }
    }, 500);
  }

  function preview(next, kind = 'size', reveal = true) {
    if (!session || session.saving || !next) return;
    const pose = kind === 'pose';
    const updated = pose ? api().previewPose(session.key, next) : api().previewSize(session.key, next);
    if (!updated) {
      const missing = !api().getSize(session.key);
      sheet.querySelector('.medidas-status').textContent = missing ? 'Este livro saiu da estante.' : 'Este ajuste precisa de mais espaço ou de um apoio livre na pilha.';
      sheet.querySelector('.medidas-pronto').disabled = missing;
      showChoice();
      return false;
    }
    if (pose) session.pose = next;
    else session.draft = next;
    sheet.querySelector('.medidas-status').textContent = '';
    showChoice();
    if (reveal) revealBook();
    scheduleSave();
    return true;
  }

  function revealBook() {
    if (!session || !sheet.open || !session.button.isConnected) return;
    const box = session.button.getBoundingClientRect();
    const bounds = canvas.getBoundingClientRect();
    const top = bounds.top + 6, bottom = bounds.bottom - 10;
    if (box.top < top) canvas.scrollTop += Math.floor(box.top - top);
    else if (box.bottom > bottom) canvas.scrollTop += Math.ceil(Math.min(box.bottom - bottom,box.top - top));
    const row = session.button.parentElement;
    if (row.dataset.placement || row.scrollWidth <= row.clientWidth) return;
    const lane = row.getBoundingClientRect();
    if (box.left < lane.left) row.scrollLeft += Math.floor(box.left - lane.left);
    else if (box.right > lane.right) row.scrollLeft += Math.ceil(box.right - lane.right);
  }

  function fitCanvas() {
    if (!session) return;
    canvas.style.setProperty('--medidas-altura-parede',scene.offsetHeight+'px');
    revealBook();
  }

  function closeStackOptions() {
    sheet.querySelector('#medidas-pilha-opcoes').hidden = true;
    sheet.querySelector('[data-action=stack]').setAttribute('aria-expanded','false');
  }

  function openStackOptions() {
    const form = sheet.querySelector('#medidas-pilha-opcoes');
    if (!form.hidden) { closeStackOptions(); return; }
    const base = form.querySelector('select');
    const targets = new Map();
    for (const orientation of ['horizontal','vertical']) {
      for (const book of api().stackTargets(session.key,orientation)) targets.set(book.key,book.title);
    }
    const placeholder = new Option('Escolha um livro','');
    placeholder.disabled = true;
    base.replaceChildren(placeholder);
    for (const [key,title] of targets) base.add(new Option(title,key));
    const current = session.pose.stackOn;
    base.value = current || '';
    base.disabled = !targets.size;
    for (const radio of form.querySelectorAll('input')) {
      radio.checked = radio.value === (current ? session.pose.orientation : 'horizontal');
      radio.disabled = !targets.size;
    }
    form.querySelector('.medidas-pilha-aviso').textContent = !targets.size ?
      'Nenhum apoio disponível. Deite um livro nesta prateleira e deixe o topo dele livre, com espaço acima.' : '';
    form.hidden = false;
    sheet.querySelector('[data-action=stack]').setAttribute('aria-expanded','true');
    if (targets.size) base.focus({preventScroll:true});
    const scroller = sheet.querySelector('.medidas-conteudo');
    scroller.scrollTop += Math.max(0,form.getBoundingClientRect().bottom-scroller.getBoundingClientRect().bottom+4);
  }

  function chooseSupport() {
    const form = sheet.querySelector('#medidas-pilha-opcoes');
    const base = form.querySelector('select');
    const orientation = form.querySelector('input:checked')?.value;
    const message = form.querySelector('.medidas-pilha-aviso');
    if (!base.value || !orientation) {
      message.textContent = base.value ? 'Escolha a posição do livro sobre a base.' : 'Escolha o livro de apoio.';
      return;
    }
    const next = api().stackPose(session.key,base.value,orientation);
    if (!next) {
      message.textContent = 'Esta posição não cabe sobre a base escolhida. Tente outra posição ou outro apoio.';
      return;
    }
    if (preview(next,'pose')) message.textContent = 'Apoiado em '+base.selectedOptions[0].textContent+'.';
  }

  function editPose(button) {
    const {action,field} = button.dataset;
    if (field === 'orientation') {
      closeStackOptions();
      const changed = preview({...session.pose,orientation:button.value,angle:0},'pose');
      if (changed && button.value === 'vertical' && session.pose.face === 'cover') {
        preview({height:'brochura',width:'medio'},'size');
        sheet.querySelector('.medidas-status').textContent = 'Capa frontal vertical ajustada ao tamanho médio (21,6 cm).';
      }
      return changed;
    }
    if (field === 'face') {
      const yaw = session.pose.yaw == null ? null : button.value === 'cover' ? 90 : 0;
      const changed = preview({...session.pose,face:button.value,yaw},'pose');
      if (changed && button.value === 'cover' && session.pose.orientation === 'vertical') {
        preview({height:'brochura',width:'medio'},'size');
        sheet.querySelector('.medidas-status').textContent = 'Capa frontal vertical ajustada ao tamanho médio (21,6 cm).';
      }
      return changed;
    }
    const {scale,angle} = session.pose;
    switch (action) {
      case 'remove': {
        const removing = !api().removalPending(session.key);
        api().previewRemoval(session.key,removing);
        showChoice();
        if (removing) { scheduleSave(); setTimeout(() => { if (session) sheet.close(); }, 700); }
        return;
      }
      case 'smaller':
      case 'larger':
        return preview({...session.pose,scale:Math.round(scale * 10 + (action === 'larger' ? 1 : -1))/10},'pose');
      case 'rotate-left': return preview({...session.pose,angle:angle === -180 ? 175 : angle-5},'pose');
      case 'rotate-right': return preview({...session.pose,angle:angle === 180 ? -175 : angle+5},'pose');
      case 'front':
      case 'back': return preview(api().layerPose(session.key,action),'pose');
      case 'stack': return openStackOptions();
      case 'unstack':
        if (preview(api().unstackPose(session.key),'pose')) {
          closeStackOptions();
          sheet.querySelector('[data-action=stack]').focus({preventScroll:true});
          sheet.querySelector('.medidas-status').textContent = 'Livro retirado da pilha.';
        }
        break;
    }
  }

  function makeSheet() {
    const dialog = document.createElement('dialog');
    dialog.id = 'bookSizeDialog';
    dialog.setAttribute('closedby','closerequest');
    dialog.setAttribute('aria-labelledby','medidas-caption medidas-title');
    const shelfOptions = Array.from(scene.querySelectorAll('.shelf-section'),(_,index) =>
      '<option value="'+index+'">Prateleira '+(index+1)+'</option>').join('');
    dialog.innerHTML = `
      <header class="medidas-cabecalho">
        <div><p id="medidas-caption">Livro</p><h2 id="medidas-title" aria-live="polite"></h2></div>
        <button class="medidas-fechar" type="button" aria-label="Fechar">×</button>
      </header>
      <p class="medidas-instrucao">Arraste o livro com o dedo para onde quiser. Tocando de novo no mesmo lugar, você pega o que está atrás. Tudo salva sozinho.</p>
      <p class="medidas-origem-arte" aria-live="polite"></p>
      <div class="medidas-conteudo">
      <div class="medidas-abas" role="tablist" aria-label="Medida do livro">
        <button type="button" role="tab" id="medidas-tab-height" aria-controls="medidas-panel-height" data-tab="height">Altura</button>
        <button type="button" role="tab" id="medidas-tab-width" aria-controls="medidas-panel-width" data-tab="width">Largura</button>
      </div>
      <div class="medidas-mover-prateleira">
        <label for="medidas-prateleira">Mover para prateleira</label>
        <select id="medidas-prateleira" aria-label="Mover para prateleira">${shelfOptions}</select>
      </div>
      <div class="medidas-paineis"></div>
      <div class="medidas-posicao" role="group" aria-label="Posição e aparência do livro">
        <div class="medidas-ferramentas">
          <div class="medidas-zoom" role="group" aria-label="Escala">
            <button type="button" data-action="smaller" aria-label="Diminuir livro">−</button>
            <span class="medidas-escala" aria-live="polite"></span>
            <button type="button" data-action="larger" aria-label="Aumentar livro">+</button>
          </div>
          <div class="medidas-rotacao" role="group" aria-label="Rotação do livro">
            <button type="button" data-action="rotate-left" aria-label="Girar 5° para a esquerda" title="Girar 5° para a esquerda"><span aria-hidden="true">↶</span> 5°</button>
            <button type="button" data-action="rotate-right" aria-label="Girar 5° para a direita" title="Girar 5° para a direita"><span aria-hidden="true">↷</span> 5° <small class="medidas-angulo"></small></button>
          </div>
        </div>
        <div class="medidas-pares">
          <div role="group" aria-label="Orientação">
            <button type="button" data-field="orientation" value="vertical">Vertical</button>
            <button type="button" data-field="orientation" value="horizontal">Horizontal</button>
          </div>
          <div role="group" aria-label="Face visível">
            <button type="button" data-field="face" value="spine">Lombada</button>
            <button type="button" data-field="face" value="cover">Capa</button>
          </div>
        </div>
        <div class="medidas-giro">
          <label for="medidas-giro">Giro 3D</label><span id="medidas-giro-leitura" aria-hidden="true"></span>
          <input id="medidas-giro" type="range" min="0" max="360" step="1" value="0">
        </div>
        <div class="medidas-camadas" role="group" aria-label="Camada do livro">
          <button type="button" data-action="front"><span aria-hidden="true">▴</span> Para frente</button>
          <button type="button" data-action="back"><span aria-hidden="true">▾</span> Para trás</button>
        </div>
        <button type="button" class="medidas-excluir" data-action="remove">Excluir da estante</button>
        <p class="medidas-remocao-aviso"></p>
        <div class="medidas-deslocamento" hidden>
          <label for="medidas-deslocamento">Deslocamento lateral na pilha</label>
          <input id="medidas-deslocamento" type="range" min="-35" max="35" step="1" value="0">
          <div><span>Esquerda</span><span>Direita</span></div>
        </div>
        <div class="medidas-pilha-acoes">
          <button type="button" data-action="stack" aria-expanded="false" aria-controls="medidas-pilha-opcoes">Empilhar</button>
          <button type="button" data-action="unstack" hidden>Retirar da pilha</button>
        </div>
        <div class="medidas-pilha-opcoes" id="medidas-pilha-opcoes" hidden>
          <label for="medidas-apoio">Livro de apoio</label>
          <select id="medidas-apoio"></select>
          <fieldset>
            <legend>Posição sobre a base</legend>
            <label><input type="radio" name="apoio-orientacao" value="horizontal"> Deitado</label>
            <label><input type="radio" name="apoio-orientacao" value="vertical"> Em pé</label>
          </fieldset>
          <p class="medidas-pilha-aviso" aria-live="polite"></p>
        </div>
      </div>
      </div>
      <p class="medidas-status" role="status"></p>
      <footer><button class="medidas-redefinir" type="button">Redefinir</button><button class="medidas-pronto" type="button">Fechar</button></footer>
`;

    for (const [axis, options] of Object.entries(choices)) {
      const panel = document.createElement('div');
      panel.id = 'medidas-panel-' + axis;
      panel.setAttribute('role','tabpanel');
      panel.setAttribute('aria-labelledby','medidas-tab-' + axis);
      const group = document.createElement('div');
      group.className = 'medidas-opcoes';
      group.setAttribute('role','radiogroup');
      group.setAttribute('aria-labelledby','medidas-tab-' + axis);
      for (const [value,label,measurement] of options) {
        const option = document.createElement('label');
        option.className = 'medidas-opcao';
        option.dataset.sample = value;
        option.innerHTML = `<input type="radio" name="${axis}" value="${value}" aria-label="${label}">
          <span class="medidas-cartao"><span class="medidas-amostra" aria-hidden="true"><i></i></span><span>${label}</span></span>`;
        if (measurement) {
          const note = document.createElement('small');
          note.id = 'medidas-cm-' + value;
          note.textContent = measurement;
          option.querySelector('input').setAttribute('aria-describedby',note.id);
          option.querySelector('.medidas-cartao').append(note);
        }
        group.append(option);
      }
      panel.append(group);
      dialog.querySelector('.medidas-paineis').append(panel);
    }
    dialog.addEventListener('change', event => {
      if (event.target.matches('.medidas-opcoes input')) preview({...session.draft, [event.target.name]:event.target.value});
    });
    dialog.querySelector('#medidas-prateleira').addEventListener('change',event => {
      if (!session || session.saving) return;
      const target = Number(event.target.value);
      if (!api().previewSection(session.key,target)) {
        event.target.value = String(session.section);
        sheet.querySelector('.medidas-status').textContent = 'Retire o livro da pilha antes de movê-lo para outra prateleira.';
        return;
      }
      session.section = target;
      scheduleSave();
      sheet.querySelector('.medidas-status').textContent = 'Livro movido para a prateleira '+(target+1)+'.';
      showChoice();
      revealBook();
    });
    dialog.querySelector('#medidas-giro').addEventListener('input', event => {
      preview({...session.pose,yaw:event.target.valueAsNumber},'pose');
    });
    dialog.querySelector('#medidas-deslocamento').addEventListener('input',event=>{
      preview({...session.pose,stackOffset:event.target.valueAsNumber/100},'pose');
    });
    dialog.querySelector('#medidas-pilha-opcoes').addEventListener('change',chooseSupport);
    dialog.querySelector('.medidas-posicao').addEventListener('click', event => {
      const button = event.target.closest('button');
      if (button && !session.saving) editPose(button);
    });
    const tabs = dialog.querySelector('[role=tablist]');
    tabs.addEventListener('click', event => {
      if (event.target.dataset.tab) setTab(event.target.dataset.tab, true);
    });
    tabs.addEventListener('keydown', event => {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 'height' : event.key === 'End' ? 'width' : event.target.dataset.tab === 'height' ? 'width' : 'height';
      setTab(next, true);
    });
    dialog.querySelector('.medidas-fechar').addEventListener('click', () => dialog.close());
    dialog.querySelector('.medidas-redefinir').addEventListener('click', () => {
      closeStackOptions();
      preview({height:'original',width:'original'});
      preview(api().defaultPose(),'pose');
    });
    dialog.querySelector('.medidas-pronto').addEventListener('click', () => dialog.close());
    dialog.addEventListener('cancel',event => { if (session?.saving) event.preventDefault(); });
    dialog.addEventListener('close', async () => {
      if (!session) return;
      /* Fechar o painel volta para a mesma tela, com o livro ainda
         selecionado e o botão Ajustar de volta. Só encerrar a seleção
         (tocar em lugar vazio ou trocar para objeto) fecha a sessão. */
      if (!encerrando) {
        window.AuroraEditarSimples?.mostrarAjustar('livro',session.key);
        return;
      }
      encerrando = false;
      const closing = session;
      session = null;
      clearTimeout(saveTimer);
      window.AuroraMoverExemplar.desativar();
      try { await api().saveAppearanceSession(); } catch { api().cancelAppearanceSession(); }
      markSelected(closing.button,false);
      for (const prop of ['--medidas-capa','--medidas-lombada','--medidas-posicao','--medidas-textura']) dialog.style.removeProperty(prop);
    });
    document.body.append(dialog);
    return dialog;
  }

  function markSelected(button, selected) {
    if (!button) return;
    button.classList.toggle('medidas-livro-selecionado',selected);
    if (selected) button.setAttribute('aria-pressed','true');
    else button.removeAttribute('aria-pressed');
  }

  function selectBook(button) {
    if (!session || session.saving || !button?.isConnected) return false;
    if (button === session.button) return true;
    const key = button.dataset.personalBookKey;
    const appearance = api().getDraftAppearance(key);
    if (!appearance) return false;
    markSelected(session.button,false);
    Object.assign(session,{button,key,draft:{...appearance.size},pose:{...appearance.pose},section:appearance.section});
    markSelected(button,true);
    const title = button.querySelector('.spine-title')?.textContent.trim() || button.dataset.rawTitle;
    sheet.querySelector('h2').textContent = title;
    const cover = button.querySelector('.shelf-book-cover img')?.src;
    const style = getComputedStyle(button);
    sheet.style.setProperty('--medidas-lombada', style.backgroundImage);
    sheet.style.setProperty('--medidas-capa', cover ? 'url('+JSON.stringify(cover)+')' : style.backgroundImage);
    sheet.style.setProperty('--medidas-posicao', style.backgroundPosition);
    sheet.style.setProperty('--medidas-textura', style.backgroundSize);
    sheet.toggleAttribute('data-sem-capa', !cover);
    const coverOrigin = button.dataset.coverSource === 'original' ? 'Capa frontal: original do arquivo' :
      button.dataset.coverSource === 'custom' ? 'Capa frontal: personalizada' :
      button.dataset.coverSource === 'generated' ? 'Capa frontal: ilustrativa' :
      button.dataset.source === 'demo' ? 'Capa frontal: livro demonstrativo' : 'Capa frontal: origem não confirmada';
    const spineOrigin = button.dataset.realSpine === 'true' ? 'Lombada: imagem original encontrada no arquivo' :
      button.dataset.coverDerived === 'true' ? 'Lombada: reconstruída a partir da capa; não é foto original' :
      'Lombada: nenhuma imagem original identificada';
    sheet.querySelector('.medidas-origem-arte').textContent = coverOrigin+'\n'+spineOrigin;
    sheet.querySelector('.medidas-status').textContent = '';
    closeStackOptions();
    sheet.querySelector('.medidas-pronto').disabled = false;
    showChoice();
    if(!sheet.open)window.AuroraEditarSimples?.mostrarAjustar('livro',key);
    return true;
  }

  /* Só o botão Ajustar abre o painel (painel=true). Tocar e arrastar
     só seleciona/move, sem abrir nada. */
  function open(button, hold, painel = false) {
    if (!button?.isConnected) return;
    if (session) {
      selectBook(button);
      if (painel && !sheet.open) { sheet.show(); window.AuroraEditarSimples?.esconderAjustar(); }
      return;
    }
    if (!api()?.beginAppearanceSession()) return;
    window.AuroraObjectAdjust?.close();
    window.AuroraObjectEditor?.clearSelection();
    if (!sheet) sheet = makeSheet();
    session = {origin:button, waitingForRelease:false};
    if (!selectBook(button)) {
      api().cancelAppearanceSession();
      session = null;
      return;
    }
    /* Sem travar nada: ferramentas, objetos e outros livros continuam
       respondendo com a barra aberta. */
    sheet.querySelector('.medidas-conteudo').scrollTop = 0;
    setTab('height');
    if (painel) { sheet.show(); window.AuroraEditarSimples?.esconderAjustar(); }
    window.AuroraMoverExemplar.ativar({
      area:canvas, hold, getBook:() => session.button, selectBook,
      getDraft:() => session.pose, preview:next => preview(next,'pose',false)
    });
  }

  document.addEventListener('pointerdown', () => { if (session) session.waitingForRelease = false; },true);
  document.addEventListener('keydown', event => {
    if (!session) return;
    session.waitingForRelease = false;
    if (event.key === 'Escape' && !session.saving) {
      event.preventDefault();
      event.stopPropagation();
      if (sheet.open) sheet.close();
      else closeSelection();
    }
  },true);
  document.addEventListener('click', event => {
    // A soltura da pressão que abre o painel pode coincidir com outro livro ou controle.
    if (!session?.waitingForRelease || event.detail === 0) return;
    session.waitingForRelease = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  },true);

  /* Tocar já mostra as opções e o mesmo dedo arrasta: ninguém precisa
     saber que era para ficar pressionando. */
  scene.addEventListener('pointerdown', event => {
    if (session || !event.isPrimary || event.button !== 0) return;
    const picked = window.AuroraEditarSimples?.pick(event, event.target.closest(selector));
    const button = picked?.dataset.personalBookKey ? picked : null;
    if (button) open(button, {pointerId:event.pointerId,clientX:event.clientX,clientY:event.clientY});
  });
  scene.addEventListener('contextmenu', event => { if (event.target.closest(selector)) event.preventDefault(); });
  function closeSelection() {
    if (!session) return;
    window.AuroraEditarSimples?.esconderAjustar();
    if (sheet?.open) { encerrando = true; sheet.close(); return; }
    const closing = session;
    session = null;
    clearTimeout(saveTimer);
    window.AuroraMoverExemplar.desativar();
    api().saveAppearanceSession().catch(() => api().cancelAppearanceSession());
    markSelected(closing.button,false);
  }
  window.AuroraBookAdjust={open(key){
    const book=[...scene.querySelectorAll(selector)].find(button=>button.dataset.personalBookKey===key);
    if(book)open(book,null,true);
  },select(key){
    const book=[...scene.querySelectorAll(selector)].find(button=>button.dataset.personalBookKey===key);
    if(book)open(book);
  },close:closeSelection,active:()=>Boolean(session)};
  scene.addEventListener('click', event => {
    if (event.detail === 0) open(event.target.closest(selector));
  });
})();
