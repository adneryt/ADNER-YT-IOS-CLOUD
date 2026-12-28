(function(root){'use strict';
const avatarBase='Documents/contentcache/Compulsory/ios/gameassetbundles/avatar';
const holoBase='Documents/contentcache/Optional/ios';
const games=['com.dts.freefireth','com.dts.freefiremax'];
const presets=Object.freeze({
 head:Object.freeze({kind:'avatar',targetZone:'head',base:avatarBase,label:'Avatar · Cabeza'}),
 neck:Object.freeze({kind:'avatar',targetZone:'neck',base:avatarBase,label:'Avatar · Cuello'}),
 chest:Object.freeze({kind:'avatar',targetZone:'chest',base:avatarBase,label:'Avatar · Pecho'}),
 hologram:Object.freeze({kind:'hologram',base:holoBase,label:'Holograma · Shader'})
});
function assert(ok,message){if(!ok)throw Error(message)}
const sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');
const basename=path=>path.split('/').pop();
function baselineFor(items,game,target){
 const candidates=items.filter(x=>!x.archived&&x.package?.game===game&&x.package?.kind==='hologram'&&x.package?.delivery==='shader-only')
  .flatMap(x=>x.package.files||[]).filter(f=>f.target===target&&f.mode==='replace'&&f.baseline);
 const baselines=candidates.map(f=>f.baseline).filter(b=>Number.isSafeInteger(b.size)&&b.size>0&&/^[a-f0-9]{64}$/i.test(b.sha256)&&/^https:\/\//.test(b.url));
 const unique=new Set(baselines.map(b=>b.size+':'+b.sha256.toLowerCase()));
 assert(unique.size<=1,'Hay originales distintos para esta shader. Incluye el original correcto en originals/ dentro del ZIP.');
 return baselines[0];
}
function checkPreset(plan,key,game){
 const preset=presets[key];assert(preset&&games.includes(game),'Selecciona un destino y un juego válidos');
 assert(plan.game===game&&plan.kind===preset.kind&&plan.base===preset.base,'El paquete no corresponde al destino o al juego seleccionado');
 if(preset.kind==='avatar'){
  assert(plan.files.length===1&&plan.files[0].role==='avatar'&&plan.files[0].mode==='replace'&&/^assetindexer\.[A-Za-z0-9_.~-]+$/.test(plan.files[0].target),'Avatar necesita un único assetindexer en su carpeta de destino');
  if(plan.targetZone)assert(plan.targetZone===preset.targetZone,'La zona del manifiesto no coincide con la selección');
  plan.targetZone=preset.targetZone;
 }
 return plan;
}
async function prepare(file,{preset:key,game='com.dts.freefireth',items=[],packages=root.ADNERPackages}={}){
 const preset=presets[key],P=packages;assert(preset&&games.includes(game)&&P,'Selecciona un destino y un juego válidos');
 assert(file&&file.size>0&&file.size<=P.maxTotal,'Archivo vacío o demasiado grande');
 const contents=new Map(),warnings=[];let entries=[];
 if(/\.zip$/i.test(file.name)){
  entries=await P.listZip(file,true);
  if(entries.some(e=>basename(e.path)==='adner-package.json'))warnings.push('Se regeneró el manifiesto anterior con el juego y destino seleccionados. Comprueba el archivo y su compatibilidad antes de activar.');
  let total=0;for(const e of entries.filter(e=>!e.directory&&!e.path.split('/').includes('__MACOSX')&&basename(e.path)!=='adner-package.json')){
   total+=e.size;assert(total<=P.maxTotal,'Paquete demasiado grande');
   const original=e.path.split('/').slice(0,-1).some(part=>/^(original|originals)$/i.test(part));
   const source=(original?'originals/':'')+basename(e.path);
   assert(P.safePath(source),'Nombre de recurso no válido');assert(!contents.has(source),'Archivos duplicados con el mismo nombre');
   assert(contents.size<32,'Demasiados archivos en el ZIP');contents.set(source,await P.unzip(file,e));
  }
 }else{
  assert(P.safePath(file.name)&&!file.name.includes('/'),'Nombre de archivo no válido');
  assert(file.size<=P.maxFile,'Archivo demasiado grande');contents.set(file.name,new Uint8Array(await file.arrayBuffer()));
 }
 assert([...contents.values()].reduce((n,b)=>n+b.length,0)<=P.maxTotal,'Paquete demasiado grande');
 const paths=[...contents.keys()],isOriginal=p=>/^(original|originals)\//i.test(p),payloads=paths.filter(p=>!isOriginal(p));
 const id=preset.kind+'-'+crypto.randomUUID().replaceAll('-','');
 const plan={schemaVersion:1,id,name:file.name.replace(/\.zip$/i,'').slice(0,80),kind:preset.kind,game,base:preset.base,files:[]};
 if(preset.kind==='avatar'){
  assert(payloads.length===1&&/^assetindexer\.[A-Za-z0-9_.~-]+$/.test(basename(payloads[0])),'Sube un assetindexer o un ZIP que contenga únicamente ese avatar');
  assert(paths.length===1,'Para avatar no adjuntes originales ni otros archivos: el iPhone conserva su respaldo');
  const source=payloads[0];plan.targetZone=preset.targetZone;
  plan.files.push({source,target:basename(source),role:'avatar',mode:'replace'});
 }else{
  const shaders=payloads.filter(p=>/^shaders\.[A-Za-z0-9_.~-]+$/.test(basename(p)));
  assert(shaders.length===1&&payloads.length===1,'Sube una shader. Para paquetes antiguos con fileinfo usa el ZIP con manifiesto validado');
  const source=shaders[0],target='gameassetbundles/'+basename(source),bytes=contents.get(source),hash=await sha(bytes);
  const originals=paths.filter(isOriginal);assert(originals.length<=1,'Incluye un solo original de la shader');
  let baseline,originalSource;
  if(originals.length){originalSource=originals[0];assert(basename(originalSource)===basename(source),'El original debe tener el mismo nombre exacto de shader');const original=contents.get(originalSource);baseline={size:original.length,sha256:await sha(original)};}
  else baseline=baselineFor(items,game,target);
  assert(baseline,'No hay original verificado para esta shader. Inclúyelo en originals/ o registra primero el paquete original en el administrador');
  assert(baseline.size>0&&baseline.size<=P.maxFile,'Original vacío o demasiado grande');
  assert(hash.toLowerCase()!==baseline.sha256.toLowerCase(),'El archivo es el original, no un holograma modificado');
  plan.delivery='shader-only';plan.files.push({source,target,role:'shader',mode:'replace',size:bytes.length,sha256:hash,baseline,...(originalSource?{originalSource}:{})});
 }
 checkPreset(plan,key,game);P.validate(plan);return{plan,contents,warnings};
}
const api={presets,prepare,checkPreset,baselineFor};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ADNERRoutes=api;
})(typeof window!=='undefined'?window:globalThis);
