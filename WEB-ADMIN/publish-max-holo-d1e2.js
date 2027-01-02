/* Prepared publisher: deploy only after approval for both public shader files. Never touches game files. */
(() => {
 'use strict';
 const plan={"schemaVersion": 1, "id": "ff-max-holo-iphone-vip-d1e2d0636712", "name": "HOLO IPHONE VIP · FF MAX", "kind": "hologram", "game": "com.dts.freefiremax", "delivery": "shader-only", "base": "Documents/contentcache/Optional/ios", "requiresMatchingBaseline": true, "files": [{"source": "shaders.LJHS8Eq~2BbINXb70pCKJXKATCqWI~3D", "target": "gameassetbundles/shaders.LJHS8Eq~2BbINXb70pCKJXKATCqWI~3D", "mode": "replace", "role": "shader", "originalSource": "originals/shaders.LJHS8Eq~2BbINXb70pCKJXKATCqWI~3D", "size": 1637400, "sha256": "d1e2d063671295f85da74681f749a538357e9b7ba93e16be09db4ddee1713d6e", "url": "https://github.com/adneryt/ADNER-YT-IOS-CLOUD/releases/download/adner-ff-max-holo-d1e2d0636712/0-payload.bin", "baseline": {"size": 1637400, "sha256": "8215fc2734fcddd158f4643a479d12972356ae42d1d8ee6436f784dd3176dc94", "url": "https://github.com/adneryt/ADNER-YT-IOS-CLOUD/releases/download/adner-ff-max-holo-d1e2d0636712/1-original.bin"}}]};
 const target=x=>x?.id===plan.id;
 const item={id:plan.id,name:plan.name,type:'hologram',enabled:true,package:plan};
 function merge(channel,stamp){
  if(!channel?.payload)throw Error('No hay canal publicado.');
  const m=JSON.parse(channel.payload);
  if(m.schemaVersion!==1||m.channel!=='production'||m.status!=='active'||!Array.isArray(m.items))throw Error('El canal no esta activo o es incompatible.');
  if(m.items.some(x=>x.id===item.id&&!target(x)))throw Error('El ID ya pertenece a otro recurso.');
  m.items=m.items.filter(x=>!target(x));m.items.push(item);
  if(m.items.length>50)throw Error('El canal supera 50 recursos.');
  m.publishedAt=stamp;const payload=JSON.stringify(m);
  if(payload.length>900000)throw Error('El canal supera su limite de tamaño.');
  return{...channel,payload,itemCount:m.items.length,updatedAt:stamp};
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={plan,item,target,merge};return;}
 const card=document.createElement('article');card.className='panel';
 const title=document.createElement('h3');title.textContent='HOLO IPHONE VIP · Free Fire MAX';
 const note=document.createElement('p');note.textContent='Archivo del usuario: '+plan.files[0].target+' · '+plan.files[0].size+' bytes. Añade el holograma a MAX sin retirar los demás. Conserva los otros paquetes y guarda un respaldo del catalogo.';
 const button=document.createElement('button');button.type='button';button.id='publish-max-holo-d1e2';button.textContent='Publicar HOLO IPHONE VIP · FF MAX';
 const status=document.createElement('p');status.id='publish-max-holo-status';status.setAttribute('role','status');
 card.append(title,note,button,status);document.getElementById('view-catalog').prepend(card);
 button.onclick=async()=>{
  const a=window.ADNERAdminAPI,user=a?.state.user;
  const check=()=>{if(!user||a.state.user!==user||a.state.demo)throw Error('Inicia sesion con el administrador autorizado.');};
  button.disabled=true;let published=false;
  try{
   check();window.ADNERPackages.validate(plan,true);
   const {sdk,db}=a.state,root='ADNER_IOS_CLOUD',ref=sdk.ref(db,root+'/public/production');
   const before=(await sdk.get(ref)).val();merge(before,new Date().toISOString());check();
   const catalog=(await sdk.get(sdk.ref(db,root+'/catalog'))).val()||{};check();
   const previous={};for(const [id,value]of Object.entries(catalog))if(id===plan.id||target({id,...value}))previous[id]=value;
   const stamp=new Date().toISOString(),backup='before-max-holo-d1e2-'+Date.now();
   await sdk.set(sdk.ref(db,root+'/history/'+backup),{action:'Respaldo antes de publicar holograma de FF MAX',detail:plan.id,catalog:previous,channel:before,createdAt:stamp});check();
   const record={name:plan.name,type:'hologram',enabled:true,archived:false,description:'Shader único FF MAX · original distinto verificado · d1e2d0636712',routeId:'route-packages',url:'',filename:plan.id+'.json',size:plan.files[0].size,mime:'application/vnd.adner.package+json',sha256:'',package:plan,updatedAt:stamp};
   await sdk.set(sdk.ref(db,root+'/catalog/'+plan.id),record);check();
   const r=await sdk.runTransaction(ref,current=>{check();return merge(current??before,stamp)});
   if(!r.committed)throw Error('El catalogo online no se publico. Puedes reintentar.');published=true;check();
   const changes={};for(const id of Object.keys(previous))if(id!==plan.id){changes[id+'/enabled']=false;changes[id+'/archived']=true;}
   if(Object.keys(changes).length)await sdk.update(sdk.ref(db,root+'/catalog'),changes);check();
   for(const x of a.state.items)if(target(x)&&x.id!==plan.id)Object.assign(x,{enabled:false,archived:true});
   const existing=a.state.items.find(x=>x.id===plan.id);if(existing)Object.assign(existing,record);else a.state.items.push({id:plan.id,...record});a.render();
   status.textContent='Publicado: HOLO IPHONE VIP FF MAX · d1e2d0636712. Respaldo: '+backup+'. En la IPA selecciona Free Fire MAX y pulsa Actualizar. No se modifico el juego.';
  }catch(error){status.textContent=(published?'El canal online se actualizo, pero falta completar el registro del administrador: ':'No se completo: ')+error.message;}
  finally{button.disabled=false;}
 };
})();
