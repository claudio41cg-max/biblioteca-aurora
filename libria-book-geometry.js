/* LIBRIA BOOK — proporções físicas compartilhadas entre estante, catálogo e leitores 3D.
   PDF/EPUB usam páginas quando disponíveis. Audiolivros usam partes, nunca bytes
   convertidos em "páginas", evitando volumes gigantes para arquivos grandes. */
(()=>{
  'use strict';
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,Number(value)||0));
  const formatOf=book=>String(book?.format||book?.source||'').toLowerCase();
  function units(book){
    if(formatOf(book)==='audio'){
      return Math.max(1,Number(book?.audioPartsCount)||Number(book?.audioParts?.length)||1);
    }
    return Math.max(1,Number(book?.total)||180);
  }
  function isAudio(book){return formatOf(book)==='audio';}
  function coverScale(book){
    return clamp(.94+Math.sqrt(units(book))/250,.96,1.04);
  }
  function webglThickness(book,height=3.13){
    const count=units(book);
    const estimated=isAudio(book)
      ?clamp(.36+Math.sqrt(count)*.010,.40,.58)
      :clamp(.32+Math.sqrt(count)*.012,.42,.74);
    const spineAspect=Number(book?.spineAspect)||0;
    if(!book?.spine||spineAspect<=0)return estimated;
    const measured=(height-.02)*spineAspect-.09;
    // Em uma arte completa, a largura da lombada é conhecida: respeitar a
    // medida original em vez de misturá-la com a espessura estimada do miolo.
    if(book?.artLayout==='wrap')return clamp(measured,.22,.82);
    const bounded=clamp(measured,.38,.82);
    return clamp(estimated*.82+bounded*.18,.40,.76);
  }
  function cssHalfDepth(book){
    const count=units(book);
    return isAudio(book)
      ?clamp(22+Math.sqrt(count)*.95,24,39)
      :clamp(22+Math.sqrt(count)*.95,27,44);
  }
  function shelfWidth(book,height=168){
    const count=units(book);
    const estimated=isAudio(book)
      ?clamp(29+Math.sqrt(count)*.55,31,40)
      :clamp(29+Math.sqrt(count)*.95,35,58);
    const spineAspect=Number(book?.spineAspect)||0;
    if(spineAspect<=0)return estimated;
    const measured=clamp(height*spineAspect,estimated*.82,estimated*1.18);
    return clamp(estimated*.82+measured*.18,estimated*.82,estimated*1.18);
  }
  function catalogDepth(width){
    return clamp((Number(width)||40)*.48,18,29);
  }
  window.AuroraBookGeometry={units,isAudio,coverScale,webglThickness,cssHalfDepth,shelfWidth,catalogDepth};
})();
