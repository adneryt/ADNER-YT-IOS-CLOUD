/* Publish only the user-authorized MAX head package. Never touches game files. */
(() => {
 'use strict';
 const plan={"schemaVersion": 1, "id": "ff-max-avatar-head-3ab33cc3315a", "name": "Free Fire MAX · Avatar cabeza HEAD", "kind": "avatar", "game": "com.dts.freefiremax", "targetZone": "head", "base": "Documents/contentcache/Compulsory/ios/gameassetbundles/avatar", "files": [{"source": "assetindexer.JV5ox4JAgWmTes~2BQunuAmJqR5S8~3D", "target": "assetindexer.JV5ox4JAgWmTes~2BQunuAmJqR5S8~3D", "mode": "replace", "role": "avatar", "size": 46720, "sha256": "3ab33cc3315aaf8015087ad392ec8828ff19da55580c16d09ca098ecab76c3cf", "url": "https://github.com/adneryt/ADNER-YT-IOS-CLOUD/releases/download/adner-ff-max-head-3ab33cc3315a/0-payload.bin"}]};
 const target=x=>x?.package?.kind==='avatar'&&x.package.game==='com.dts.freefiremax'&&(x.targetZone||x.package.targetZone)==='head';
 const item={id:plan.id,name:plan.name,type:'avatar',targetZone:'head',enabled:true,package:plan};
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
 const title=document.createElement('h3');title.textContent='Cabeza · Free Fire MAX · nueva';
 const note=document.createElement('p');note.textContent='Archivo del usuario: '+plan.files[0].target+' · '+plan.files[0].size+' bytes. Sustituye solo la opcion anterior de cabeza de MAX. Conserva los otros paquetes y guarda un respaldo del catalogo.';
 const button=document.createElement('button');button.type='button';button.id='publish-max-head-3ab33';button.textContent='Publicar nueva Cabeza · FF MAX';
 const status=document.createElement('p');status.id='publish-max-head-status';status.setAttribute('role','status');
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
   const stamp=new Date().toISOString(),backup='before-max-head-3ab33-'+Date.now();
   await sdk.set(sdk.ref(db,root+'/history/'+backup),{action:'Respaldo antes de actualizar cabeza de FF MAX',detail:plan.id,catalog:previous,channel:before,createdAt:stamp});check();
   const record={name:plan.name,type:'avatar',targetZone:'head',enabled:true,archived:false,description:'Cabeza FF MAX · archivo actualizado del usuario · 3ab33cc3315a',routeId:'route-packages',url:'',filename:plan.id+'.json',size:plan.files[0].size,mime:'application/vnd.adner.package+json',sha256:'',package:plan,updatedAt:stamp};
   await sdk.set(sdk.ref(db,root+'/catalog/'+plan.id),record);check();
   const r=await sdk.runTransaction(ref,current=>{check();return merge(current??before,stamp)});
   if(!r.committed)throw Error('El catalogo online no se publico. Puedes reintentar.');published=true;check();
   const changes={};for(const id of Object.keys(previous))if(id!==plan.id){changes[id+'/enabled']=false;changes[id+'/archived']=true;}
   if(Object.keys(changes).length)await sdk.update(sdk.ref(db,root+'/catalog'),changes);check();
   for(const x of a.state.items)if(target(x)&&x.id!==plan.id)Object.assign(x,{enabled:false,archived:true});
   const existing=a.state.items.find(x=>x.id===plan.id);if(existing)Object.assign(existing,record);else a.state.items.push({id:plan.id,...record});a.render();
   status.textContent='Publicado: Cabeza FF MAX · 3ab33cc3315a. Respaldo: '+backup+'. En la IPA selecciona Free Fire MAX y pulsa Actualizar. No se modifico el juego.';
  }catch(error){status.textContent=(published?'El canal online se actualizo, pero falta completar el registro del administrador: ':'No se completo: ')+error.message;}
  finally{button.disabled=false;}
 };
})();
