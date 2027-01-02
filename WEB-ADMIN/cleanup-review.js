/* Read-only inventory for an explicit, reviewable cleanup. Never deletes data. */
(() => {
 const keep=['ff-normal-avatar-head','ff-normal-avatar-neck-3315b0247299','ff-normal-avatar-chest','ff-max-avatar-head-3ab33cc3315a','neck-rojos-al-pecho','avatar-pecho-v480','holo-vip'];
 const card=document.createElement('article');card.className='panel';
 card.innerHTML='<h3>Revisar versiones antiguas</h3><p>Conserva los siete paquetes elegidos. Esta revision no elimina nada y no accede a respaldos del iPhone.</p><button type="button" id="review-obsolete-packages">Preparar lista de limpieza</button><pre id="obsolete-package-report" role="status" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre>';
 document.getElementById('view-catalog').prepend(card);
 document.getElementById('review-obsolete-packages').onclick=async()=>{
  const a=window.ADNERAdminAPI,user=a?.state.user,out=document.getElementById('obsolete-package-report');
  if(!user||a.state.demo){out.textContent='Inicia sesion como administrador.';return;}
  try{
   const {sdk,db}=a.state,catalog=(await sdk.get(sdk.ref(db,'ADNER_IOS_CLOUD/catalog'))).val()||{};
   if(a.state.user!==user)throw Error('La sesion cambio.');
   const old=Object.entries(catalog).filter(([id,x])=>!keep.includes(id)&&x.archived===true),oldIDs=new Set(old.map(x=>x[0]));
   const history=(await sdk.get(sdk.ref(db,'ADNER_IOS_CLOUD/history'))).val()||{};
   if(a.state.user!==user)throw Error('La sesion cambio.');
   const snapshots=Object.entries(history).filter(([key,x])=>{
    if(x.catalog&&Object.keys(x.catalog).some(id=>oldIDs.has(id)))return true;
    try{return JSON.parse(x.channel?.payload||'{}').items?.some(item=>oldIDs.has(item.id))===true}catch{return false}
   }).map(([key])=>key);
   out.textContent=JSON.stringify({keep,archived:old.map(([id,x])=>({id,name:x.name||'',kind:x.package?.kind||x.type||'',game:x.package?.game||''})),snapshotKeys:snapshots,deleted:false},null,2);
  }catch(error){out.textContent=error.message;}
 };
})();
