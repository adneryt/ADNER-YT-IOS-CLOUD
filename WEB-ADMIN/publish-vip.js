(() => {
 const panel=document.createElement('article');panel.className='panel';
 panel.innerHTML='<h3>HOLO VIP · shader único</h3><p>Reemplazo con original verificado y restauración. Requiere PANEL IPHONE 4.9.11 o posterior. Los próximos HOLO se añaden sin recuperar los archivados.</p><button id="publish-vip-shader" type="button">Publicar HOLO VIP para IPA 4.9.11</button><p id="publish-vip-status" role="status"></p>';
 document.getElementById('view-catalog').prepend(panel);
 document.getElementById('publish-vip-shader').onclick=async()=>{
  const button=document.getElementById('publish-vip-shader'),status=document.getElementById('publish-vip-status');button.disabled=true;
  try{
   const api=window.ADNERAdminAPI;if(!api?.state.user||api.state.demo)throw Error('Inicia sesión como administrador.');
   const r=await fetch('./holo-vip-package.json',{cache:'no-store'});if(!r.ok)throw Error('No se encontró el paquete.');
   const plan=window.ADNERPackages.validate(await r.json(),true);
   if(plan.id!=='holo-vip'||plan.game!=='com.dts.freefireth'||plan.delivery!=='shader-only'||plan.files[0].sha256!=='c3e904c634a94f00416845ec79ade206065a9bac1560fba1ee93ccabde1dba9e'||plan.files[0].baseline.sha256!=='b27deed858979e5611f0f2d75137f1affe65a02157431a4ecaf5350f472cf23b')throw Error('No coincide el par VIP/original verificado.');
   const record={name:'HOLO VIP',type:'hologram',enabled:false,archived:false,routeId:'route-packages',integrationStatus:'ready-4.9.11',description:'Solo shader · Free Fire normal · requiere IPA 4.9.11 · original verificable y restauración.',url:'',filename:'holo-vip.json',size:plan.files[0].size,mime:'application/vnd.adner.package+json',sha256:'',package:plan,updatedAt:new Date().toISOString()};
   await api.state.sdk.set(api.state.sdk.ref(api.state.db,'ADNER_IOS_CLOUD/catalog/holo-vip'),record);
   const old=api.state.items.find(x=>x.id===plan.id);if(old)Object.assign(old,record);else api.state.items.push({id:plan.id,...record});
   await window.ADNERHoloCatalog.publish({id:plan.id,...record});
   status.textContent='HOLO VIP publicado. Instala IPA 4.9.11 y sincroniza. El juego no fue modificado.';
  }catch(e){status.textContent='No se completó: '+e.message;}finally{button.disabled=false;}
 };
})();
