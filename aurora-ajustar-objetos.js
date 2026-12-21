/* Editar estante simples (objetos): tocar mostra a barra de baixo,
   arrastar move livre e cada mexida salva sozinha. Nada trava o
   resto da tela e não há tarefa para concluir no meio do caminho. */
(() => {
  const canvas=document.getElementById('canvas'),scene=document.getElementById('shelfScene');
  if(!scene)return;
  const api=()=>window.AuroraObjectEditor;
  let session,dialog,press,fechando=false;
  const buttonFor=id=>[...scene.querySelectorAll('[data-object-id]')].find(node=>node.dataset.objectId===id);
  const itemFor=id=>api().items().find(item=>item.id===id);

  function select(id){
    if(!session||!itemFor(id))return;
    buttonFor(session.id)?.classList.remove('object-adjust-selected');
    session.id=id;
    buttonFor(id)?.classList.add('object-adjust-selected');
    const item=itemFor(id);
    dialog.querySelector('h2').textContent=item.name;
    dialog.querySelector('output').textContent=Math.round((item.size||88)/88*100)+'%';
    dialog.querySelector('input').value=item.yaw||0;
    dialog.querySelector('.object-angle').textContent=(item.yaw||0)+'°';
    for(const button of dialog.querySelectorAll('[data-orientation]'))button.setAttribute('aria-pressed',String((item.orientation||'vertical')===button.dataset.orientation));
    if(!dialog.open)window.AuroraEditarSimples?.mostrarAjustar('objeto',id);
  }

  /* Salva na hora: soltou ou tocou num botão, ficou. */
  function apply(changes){
    if(!session)return;
    const item={...itemFor(session.id),...changes};
    try{
      api().commit(new Map([[item.id,item]]));
      const button=buttonFor(item.id);
      if(button)window.AuroraShelfScene.position(button,itemFor(item.id));
      window.AuroraEstanteExemplares.layout();
      dialog.querySelector('[role=status]').textContent='';
      select(item.id);
    }catch(error){
      dialog.querySelector('[role=status]').textContent=error.message;
    }
  }

  function close(){
    if(!session)return;
    buttonFor(session.id)?.classList.remove('object-adjust-selected');
    session=null;press=null;
    window.AuroraEditarSimples?.esconderAjustar();
    if(dialog?.open){fechando=true;dialog.close();}
  }

  /* Só o botão Ajustar chama open(): tocar/arrastar nunca abre painel. */
  function open(id,painel=true){
    if(!itemFor(id))return;
    window.AuroraBookAdjust?.close();
    if(session){select(id);if(painel){if(!dialog.open)dialog.show();window.AuroraEditarSimples?.esconderAjustar();}return;}
    if(!dialog){
      dialog=document.createElement('dialog');dialog.id='objectAdjustDialog';dialog.setAttribute('closedby','closerequest');
      dialog.setAttribute('aria-labelledby','object-adjust-title');
      dialog.innerHTML=`
        <header class="medidas-cabecalho"><div><p>Objeto</p><h2 id="object-adjust-title"></h2></div><button class="medidas-fechar" aria-label="Fechar">×</button></header>
        <p class="medidas-instrucao">Arraste o objeto com o dedo para onde quiser. Tocando de novo no mesmo lugar, você pega o que está atrás.</p>
        <div class="editar-simples-barra" role="group" aria-label="Ajustes do objeto">
          <button data-action="front">▴ Frente</button>
          <button data-action="back">▾ Trás</button>
          <span class="medidas-zoom"><button data-action="smaller" aria-label="Diminuir objeto">−</button><output></output><button data-action="larger" aria-label="Aumentar objeto">+</button></span>
          <button data-action="more" aria-expanded="false">Mais</button>
          <button class="medidas-excluir" data-action="remove">Excluir</button>
        </div>
        <div class="editar-simples-mais" hidden>
          <div class="medidas-ferramentas"><button data-action="rotate">↻ Girar 5°</button><button data-action="reset">Redefinir</button></div>
          <div class="medidas-camadas"><button data-orientation="vertical">Vertical</button><button data-orientation="horizontal">Horizontal</button></div>
          <div class="medidas-giro"><label for="object-yaw">Giro 3D</label><span class="object-angle"></span><input id="object-yaw" type="range" min="0" max="360" step="1"></div>
        </div>
        <p class="medidas-status" role="status"></p>`;
      document.body.append(dialog);
      dialog.querySelector('.medidas-fechar').onclick=close;
      dialog.addEventListener('close',()=>{if(fechando){fechando=false;return;}if(session)window.AuroraEditarSimples?.mostrarAjustar('objeto',session.id);});
      dialog.querySelector('input').oninput=event=>{
        const item=itemFor(session.id),button=buttonFor(session.id);
        if(button)window.AuroraShelfScene.position(button,{...item,yaw:event.target.valueAsNumber});
        dialog.querySelector('.object-angle').textContent=event.target.valueAsNumber+'°';
      };
      dialog.querySelector('input').onchange=event=>apply({yaw:event.target.valueAsNumber});
      dialog.addEventListener('click',event=>{
        const button=event.target.closest('button');
        if(!button||!session)return;
        const item=itemFor(session.id),action=button.dataset.action;
        if(button.dataset.orientation)apply({orientation:button.dataset.orientation,rotation:0});
        if(action==='smaller'||action==='larger')apply({size:Math.max(44,Math.min(160,(item.size||88)+(action==='larger'?8:-8)))});
        if(action==='rotate')apply({rotation:((item.rotation||0)+5)%360});
        if(action==='front'||action==='back'){
          const layers=api().items().filter(other=>other.section===item.section).map(other=>Number.isFinite(other.layer)?other.layer:4);
          apply({layer:action==='front'?Math.max(...layers)+10:Math.min(...layers)-10});
        }
        if(action==='more'){
          const extra=dialog.querySelector('.editar-simples-mais');
          extra.hidden=!extra.hidden;
          button.setAttribute('aria-expanded',String(!extra.hidden));
        }
        if(action==='reset')apply({size:88,rotation:0,orientation:'vertical',yaw:0,layer:4,bottom:0});
        if(action==='remove'){
          const id=item.id;
          try{
            api().commit(new Map(),new Set([id]));
            buttonFor(id)?.remove();
            close();
          }catch(error){dialog.querySelector('[role=status]').textContent=error.message;}
        }
      });
    }
    session={id:null};
    select(id);
    if(painel){
      if(!dialog.open)dialog.show();
      window.AuroraEditarSimples?.esconderAjustar();
    }
  }

  /* Tocar sem arrastar só seleciona e mostra o botão Ajustar. */
  function selectOnly(id){
    if(!itemFor(id))return;
    window.AuroraBookAdjust?.close();
    if(session){select(id);return;}
    open(id,false);
    window.AuroraEditarSimples?.mostrarAjustar('objeto',id);
  }

  /* Tocar sem arrastar só seleciona. Arrastar é com o dedo, livre,
     no arrasto que já existe na tela da estante. */
  scene.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0)return;
    const picked=window.AuroraEditarSimples?.pick(event,event.target.closest('[data-object-id]'));
    const button=picked?.dataset.objectId?picked:null;
    press=button?{id:button.dataset.objectId,pointerId:event.pointerId,x:event.clientX,y:event.clientY}:null;
    if(button&&session)select(button.dataset.objectId);
  },true);
  window.addEventListener('pointerup',event=>{
    if(!press||press.pointerId!==event.pointerId)return;
    const tapped=Math.hypot(event.clientX-press.x,event.clientY-press.y)<8;
    const id=press.id;press=null;
    if(tapped)selectOnly(id);
  },true);
  window.addEventListener('pointercancel',()=>{press=null;},true);
  scene.addEventListener('click',event=>{
    const button=event.target.closest('[data-object-id]');
    if(button&&event.detail===0)selectOnly(button.dataset.objectId);
  });
  document.addEventListener('keydown',event=>{
    if(session&&event.key==='Escape')close();
  },true);
  window.AuroraObjectAdjust={active:()=>Boolean(session),open,close,select:selectOnly};
})();
