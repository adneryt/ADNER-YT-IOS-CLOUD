(()=>{
 'use strict';
 const card=document.createElement('article');card.className='panel';
 card.innerHTML='<h3>Anuncio en Inicio de la IPA</h3><label>Texto del anuncio<input id="ipa-announcement-text" maxlength="140" value="Colaboración con R Rojo"/></label><label><input type="checkbox" id="ipa-announcement-enabled" checked/> Mostrar anuncio</label><button type="button" id="publish-ipa-announcement">Publicar anuncio en la IPA</button><p>Requiere PANEL ADNER YT 4.9.18 o posterior. Publica solo el anuncio y conserva todos los paquetes.</p><p id="ipa-announcement-status" role="status"></p>';
 document.getElementById('view-pipeline').prepend(card);
 const text=card.querySelector('#ipa-announcement-text'),enabled=card.querySelector('#ipa-announcement-enabled'),button=card.querySelector('#publish-ipa-announcement'),status=card.querySelector('#ipa-announcement-status');
 button.onclick=async()=>{
  const a=window.ADNERAdminAPI,user=a?.state.user;
  const check=()=>{if(!user||a.state.user!==user||a.state.demo)throw Error('Inicia sesión como administrador Firebase.');};
  button.disabled=true;
  try{
   check();const notice={enabled:enabled.checked,text:text.value.trim()};
   const {sdk,db}=a.state,root='ADNER_IOS_CLOUD',ref=sdk.ref(db,root+'/public/production');
   const before=(await sdk.get(ref)).val(),stamp=new Date().toISOString();check();
   window.ADNERAnnouncementCore.mergeAnnouncement(before,notice,stamp);
   const backup='before-announcement-'+Date.now();
   await sdk.set(sdk.ref(db,root+'/history/'+backup),{action:'Respaldo antes de actualizar anuncio de colaboración',channel:before,createdAt:stamp});check();
   const result=await sdk.runTransaction(ref,current=>{check();return window.ADNERAnnouncementCore.mergeAnnouncement(current??before,notice,stamp)});
   if(!result.committed)throw Error('El anuncio no se publicó. Reintenta.');
   status.textContent=(notice.enabled?'Publicado: '+notice.text:'Anuncio desactivado')+'. Paquetes conservados. Respaldo: '+backup;
  }catch(error){status.textContent='No se completó: '+error.message;}
  finally{button.disabled=false;}
 };
})();
