/* Finite, owner-prepared batch. Authentication and package validation remain mandatory. */
(() => {
  'use strict';
  const ids = ['ff-normal-avatar-head','ff-normal-avatar-neck-3315b0247299','ff-normal-avatar-chest'];
  const zones = {'ff-normal-avatar-head':'head','ff-normal-avatar-neck-3315b0247299':'neck','ff-normal-avatar-chest':'chest'};
  const section = document.createElement('article');section.className = 'panel';
  section.innerHTML = '<h3>Free Fire normal · cabeza, cuello y pecho</h3><p>Cabeza HEAD, cuello NECK y pecho CHEST. Archivos publicados y verificados en GitHub Releases. Conserva MAX y los hologramas; no modifica el juego.</p><button type="button" id="link-normal-avatars">Publicar los tres avatar · FF NORMAL</button><p id="link-normal-status" role="status"></p>';
  document.getElementById('view-catalog').prepend(section);
  const button = document.getElementById('link-normal-avatars'), status = document.getElementById('link-normal-status');
  button.onclick = async () => {
    const api = window.ADNERAdminAPI, user = api?.state.user;
    if (!user || api.state.demo) { status.textContent = 'Inicia sesión como administrador Firebase.';return; }
    const stillAuthorized = () => {
      if (api.state.user !== user || api.state.demo) throw Error('La sesión cambió. Vuelve a iniciar sesión.');
    };
    button.disabled = true;
    try {
      status.textContent = 'Comprobando los tres manifiestos…';
      const response = await fetch('./ff-normal-avatar-batch.json', {cache:'no-store'});
      if (!response.ok) throw Error('No se pudo leer el lote preparado.');
      const batch = await response.json();
      if (!Array.isArray(batch) || batch.length !== ids.length || new Set(batch.map(x => x.id)).size !== ids.length) throw Error('Lote incompleto o duplicado.');
      for (const item of batch) {
        const plan = window.ADNERPackages.validate(item.package, true);
        if (!ids.includes(item.id) || item.id !== plan.id || plan.kind !== 'avatar' || plan.game !== 'com.dts.freefireth' || plan.base !== 'Documents/contentcache/Compulsory/ios/gameassetbundles/avatar' || plan.targetZone !== zones[item.id] || item.targetZone !== zones[item.id]) throw Error('Identidad o ruta del paquete incorrecta.');
        for (const file of plan.files) {
          const url = new URL(file.url);
          const prefix = '/adneryt/ADNER-YT-IOS-CLOUD/releases/download/adner-ff-normal-avatar-' + plan.targetZone + '-' + file.sha256.slice(0,12) + '/';
          if (url.origin !== 'https://github.com' || !url.pathname.startsWith(prefix)) throw Error('Archivo fuera del Release verificado.');
        }
      }
      stillAuthorized();
      const sdk = api.state.sdk, db = api.state.db;
      const publicRef = sdk.ref(db, 'ADNER_IOS_CLOUD/public/production');
      const before = (await sdk.get(publicRef)).val();
      if (!before?.payload || JSON.parse(before.payload).status !== 'active') throw Error('El canal de producción no está activo.');
      const catalog=(await sdk.get(sdk.ref(db,'ADNER_IOS_CLOUD/catalog'))).val()||{};stillAuthorized();
      const target=x=>x?.package?.kind==='avatar'&&x.package.game==='com.dts.freefireth'&&['head','neck','chest'].includes(x.targetZone||x.package.targetZone);
      const previous={};for(const [id,x]of Object.entries(catalog))if(target({id,...x}))previous[id]=x;
      const backup='before-normal-avatar-3315-'+Date.now();
      await sdk.set(sdk.ref(db,'ADNER_IOS_CLOUD/history/'+backup),{action:'Respaldo antes de actualizar los tres avatares de FF normal',catalog:previous,channel:before,createdAt:new Date().toISOString()});stillAuthorized();
      const records = batch.map(item => ({...item,type:'avatar',enabled:true,archived:false,routeId:'route-packages',url:'',filename:item.id+'.json',size:item.package.files.reduce((n,f)=>n+f.size,0),mime:'application/vnd.adner.package+json',sha256:'',updatedAt:new Date().toISOString()}));
      for (const record of records) {
        stillAuthorized();
        const {id, ...value} = record;
        await sdk.set(sdk.ref(db, 'ADNER_IOS_CLOUD/catalog/' + id), value);
      }
      stillAuthorized();
      status.textContent = 'Vinculando al canal de la IPA…';
      const result = await sdk.runTransaction(publicRef, current => {
        const channel = current ?? before; // RTDB may call the first updater with an empty local cache.
        if (!channel?.payload) return;
        const manifest = JSON.parse(channel.payload);
        if (manifest.status !== 'active' || !Array.isArray(manifest.items)) return;
        const items = manifest.items.filter(x => !target(x)).concat(batch.map(item => ({...item,enabled:true})));
        if (items.length > 50) throw Error('El canal supera 50 recursos.');
        manifest.items = items;manifest.publishedAt = new Date().toISOString();
        const payload = JSON.stringify(manifest);
        if (payload.length > 900000) throw Error('El canal supera el tamaño permitido.');
        return {...channel,payload,itemCount:items.length,updatedAt:manifest.publishedAt};
      });
      if (!result.committed) throw Error('No se publicó el canal. Los registros preparados pueden reintentarse.');
      const changes={};for(const id of Object.keys(previous))if(!ids.includes(id)){changes[id+'/enabled']=false;changes[id+'/archived']=true;}
      for(const id of ['neck-rojos-al-pecho','avatar-pecho-v480']){const online=JSON.parse(before.payload).items.find(x=>x.id===id),saved=catalog[id];if(online?.package?.game==='com.dts.freefiremax'&&saved?.package?.files?.[0]?.sha256===online.package.files[0].sha256){changes[id+'/enabled']=true;changes[id+'/archived']=false;}}
      if(Object.keys(changes).length)await sdk.update(sdk.ref(db,'ADNER_IOS_CLOUD/catalog'),changes);stillAuthorized();
      for(const x of api.state.items){if(target(x)&&!ids.includes(x.id))Object.assign(x,{enabled:false,archived:true});if(changes[x.id+'/enabled']===true)Object.assign(x,{enabled:true,archived:false});}
      for (const record of records) {
        const old = api.state.items.find(x => x.id === record.id);
        if (old) Object.assign(old, record);else api.state.items.push(record);
      }
      api.render();
      status.textContent = 'Publicados los tres avatares de FF normal: Cabeza, Cuello nuevo 3315b0247299 y Pecho. MAX y HOLO conservados. Respaldo: '+backup+'. Pulsa Actualizar en la IPA.';
    } catch (error) {
      status.textContent = 'No se completó: ' + error.message;
    } finally { button.disabled = false; }
  };
})();
