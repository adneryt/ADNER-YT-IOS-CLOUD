(function(root){
 'use strict';
 function channel(value){
  if(!value?.payload)throw Error('No hay canal publicado.');
  const m=JSON.parse(value.payload);
  if(m.schemaVersion!==1||m.channel!=='production'||!Array.isArray(m.items))throw Error('Canal incompatible.');
  return m;
 }
 function valid(a){return !!a&&typeof a.enabled==='boolean'&&typeof a.text==='string'&&a.text.trim().length>0&&a.text.length<=140;}
 function pack(previous,m,stamp){const payload=JSON.stringify(m);if(payload.length>900000)throw Error('Canal demasiado grande.');return {...previous,payload,itemCount:m.items.length,updatedAt:stamp};}
 function mergeAnnouncement(previous,a,stamp){
  if(!valid(a))throw Error('Escribe un anuncio de 1 a 140 caracteres.');
  const m=channel(previous);m.announcement={enabled:a.enabled,text:a.text.trim()};
  return pack(previous,m,stamp);
 }
 function mergeCatalog(previous,next,stamp){
  const m=JSON.parse(JSON.stringify(next));
  if(previous?.payload){const old=channel(previous);if(valid(old.announcement))m.announcement=old.announcement;}
  return {...pack(previous||{},m,stamp),version:m.version,status:m.status};
 }
 const api={valid,mergeAnnouncement,mergeCatalog};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ADNERAnnouncementCore=api;
})(typeof window!=='undefined'?window:globalThis);
