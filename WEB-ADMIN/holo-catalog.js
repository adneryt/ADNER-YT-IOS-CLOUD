/* Catalog-only operations: never writes to a game container. */
(() => {
  const root = 'ADNER_IOS_CLOUD';
  const isHolo = x => x.type === 'hologram' || x.package?.kind === 'hologram';
  const vip = {id:'holo-vip',name:'HOLO VIP',type:'hologram',enabled:false,
    integrationStatus:'pending-shader-replacement',routeId:'route-hologram',
    description:'Shader VIP y original subidos. Pendiente de adaptar la IPA para reemplazo reversible sin fileinfo.',
    url:'https://github.com/adneryt/ADNER-YT-IOS-CLOUD/releases/download/adner-holo-vip-c3e904c634a9/holo-vip.zip',
    filename:'holo-vip.zip',size:1651694,mime:'application/zip',
    sha256:'fea13ebf2066a940ce0ecea7f9b21c02f57c6b650d7345bc0a9fedbf1750dc11',
    originalUrl:'https://github.com/adneryt/ADNER-YT-IOS-CLOUD/releases/download/adner-holo-vip-c3e904c634a9/shader-original.zip'};
  function authorized() {
    const a=window.ADNERAdminAPI;
    if(!a?.state.user || a.state.demo)throw Error('Inicia sesión como administrador Firebase.');
    return a;
  }
  function merge(channel,item,clean=false) {
    if(!channel?.payload)throw Error('No hay canal de producción.');
    const m=JSON.parse(channel.payload);
    if(m.status!=='active'||!Array.isArray(m.items))throw Error('El canal no está activo.');
    m.items=m.items.filter(x=>clean?!isHolo(x):x.id!==item.id);
    if(item)m.items.push({id:item.id,name:item.name,type:'hologram',enabled:true,package:item.package});
    if(m.items.length>50)throw Error('Máximo 50 recursos.');
    m.publishedAt=new Date().toISOString();const payload=JSON.stringify(m);
    if(payload.length>900000)throw Error('Catálogo demasiado grande.');
    return {...channel,payload,itemCount:m.items.length,updatedAt:m.publishedAt};
  }
  async function channelChange(a,item,clean) {
    const {sdk,db}=a.state,ref=sdk.ref(db,root+'/public/production');
    const before=(await sdk.get(ref)).val();merge(before,item,clean);
    const r=await sdk.runTransaction(ref,current=>merge(current??before,item,clean));
    if(!r.committed)throw Error('No se publicó. Puedes reintentar.');
  }
  async function publish(item) {
    const a=authorized(),user=a.state.user;
    const plan=window.ADNERPackages.validate(item.package,true);
    if(plan.kind!=='hologram'||item.id!==plan.id)throw Error('Holograma inválido.');
    await channelChange(a,item,false);
    if(a.state.user!==user)throw Error('La sesión cambió.');
    await a.state.sdk.update(a.state.sdk.ref(a.state.db,root+'/catalog/'+item.id),{enabled:true,archived:false});
    const existing=a.state.items.find(x=>x.id===item.id);
    if(existing)Object.assign(existing,{enabled:true,archived:false});
    a.render();
  }
  async function clean() {
    const a=authorized(),{sdk,db}=a.state,user=a.state.user;
    const catalog=(await sdk.get(sdk.ref(db,root+'/catalog'))).val()||{};
    const keep=catalog[vip.id]?.package?{id:vip.id,...catalog[vip.id]}:vip;
    const key='before-holo-vip-'+Date.now();
    const channel=(await sdk.get(sdk.ref(db,root+'/public/production'))).val();
    await sdk.set(sdk.ref(db,root+'/history/'+key),{action:'Respaldo antes de limpiar hologramas',detail:'Catálogo y canal conservados para restauración',catalog,channel,createdAt:new Date().toISOString()});
    if(a.state.user!==user)throw Error('La sesión cambió.');
    const changes={};
    for(const [id,item] of Object.entries(catalog))if(isHolo(item)&&id!==vip.id){
      changes['catalog/'+id+'/enabled']=false;changes['catalog/'+id+'/archived']=true;
    }
    changes['catalog/'+vip.id]={...keep,archived:false,updatedAt:new Date().toISOString()};
    await sdk.update(sdk.ref(db,root),changes);
    await channelChange(a,keep.enabled&&keep.package?keep:null,true);
    for(const item of a.state.items)if(isHolo(item)&&item.id!==vip.id)Object.assign(item,{enabled:false,archived:true});
    const old=a.state.items.find(x=>x.id===vip.id);
    if(old)Object.assign(old,keep,{archived:false});else a.state.items.push({...keep,archived:false});
    a.render();return key;
  }
  window.ADNERHoloCatalog={publish,clean,merge};
  const panel=document.createElement('article');panel.className='panel';
  panel.innerHTML='<h3>Hologramas · catálogo limpio</h3><p>Retira los hologramas anteriores y conserva HOLO VIP. Se guarda un respaldo. Los nuevos paquetes HOLO validados se publican al subirlos.</p><button id="clean-holo-catalog" type="button">Dejar solo HOLO VIP en el administrador</button><p id="clean-holo-status" role="status"></p>';
  document.getElementById('view-catalog').prepend(panel);
  document.getElementById('clean-holo-catalog').onclick=async()=>{
    const b=document.getElementById('clean-holo-catalog'),s=document.getElementById('clean-holo-status');b.disabled=true;
    try{await clean();s.textContent='Catálogo actualizado: anteriores archivados con respaldo. Solo HOLO VIP en el administrador. Su estado de publicación se conserva.';}
    catch(e){s.textContent='No se completó: '+e.message;}finally{b.disabled=false;}
  };
})();
