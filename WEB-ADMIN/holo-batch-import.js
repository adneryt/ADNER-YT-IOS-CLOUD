/* Finite, owner-prepared batch. Authentication and package validation remain mandatory. */
(() => {
  'use strict';
  const ids = ['holo-ondas-celeste-azul','holo-ondas-moradas-fuccia','holo-ondas-rojo-dorado','holo-video1-blanco-negro','holo-video2-verde-negro'];
  const section = document.createElement('article');section.className = 'panel';
  section.innerHTML = '<h3>Vincular los cinco hologramas preparados</h3><p>Celeste/azul, morado/fucsia, rojo/dorado, blanco/negro y verde/negro. Archivos publicados y verificados en GitHub Releases. Conserva las otras entradas; no modifica el juego.</p><button type="button" id="link-five-holograms">Vincular y publicar los cinco HOLO</button><p id="link-five-status" role="status"></p>';
  document.getElementById('view-catalog').prepend(section);
  const button = document.getElementById('link-five-holograms'), status = document.getElementById('link-five-status');
  button.onclick = async () => {
    const api = window.ADNERAdminAPI, user = api?.state.user;
    if (!user || api.state.demo) { status.textContent = 'Inicia sesión como administrador Firebase.';return; }
    const stillAuthorized = () => {
      if (api.state.user !== user || api.state.demo) throw Error('La sesión cambió. Vuelve a iniciar sesión.');
    };
    button.disabled = true;
    try {
      status.textContent = 'Comprobando los cinco manifiestos…';
      const response = await fetch('./holo-batch-20261216.json', {cache:'no-store'});
      if (!response.ok) throw Error('No se pudo leer el lote preparado.');
      const batch = await response.json();
      if (!Array.isArray(batch) || batch.length !== ids.length || new Set(batch.map(x => x.id)).size !== ids.length) throw Error('Lote incompleto o duplicado.');
      for (const item of batch) {
        const plan = window.ADNERPackages.validate(item.package, true);
        if (!ids.includes(item.id) || item.id !== plan.id || plan.kind !== 'hologram' || plan.game !== 'com.dts.freefiremax' || plan.base !== 'Documents/contentcache/Optional/ios') throw Error('Identidad o ruta del paquete incorrecta.');
        for (const file of plan.files) {
          const url = new URL(file.url);
          const prefix = '/adneryt/ADNER-YT-IOS-CLOUD/releases/download/adner-import-20261216-' + item.id + '/';
          if (url.origin !== 'https://github.com' || !url.pathname.startsWith(prefix)) throw Error('Archivo fuera del Release verificado.');
        }
      }
      stillAuthorized();
      const sdk = api.state.sdk, db = api.state.db;
      const publicRef = sdk.ref(db, 'ADNER_IOS_CLOUD/public/production');
      const before = (await sdk.get(publicRef)).val();
      if (!before?.payload || JSON.parse(before.payload).status !== 'active') throw Error('El canal de producción no está activo.');
      const records = batch.map(item => ({...item,type:'hologram',enabled:true,routeId:'route-packages',url:'',filename:item.id+'.json',size:item.package.files.reduce((n,f)=>n+f.size,0),mime:'application/vnd.adner.package+json',sha256:'',updatedAt:new Date().toISOString()}));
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
        const items = manifest.items.filter(x => !ids.includes(x.id)).concat(batch.map(item => ({...item,enabled:true})));
        if (items.length > 50) throw Error('El canal supera 50 recursos.');
        manifest.items = items;manifest.publishedAt = new Date().toISOString();
        const payload = JSON.stringify(manifest);
        if (payload.length > 900000) throw Error('El canal supera el tamaño permitido.');
        return {...channel,payload,itemCount:items.length,updatedAt:manifest.publishedAt};
      });
      if (!result.committed) throw Error('No se publicó el canal. Los registros preparados pueden reintentarse.');
      for (const record of records) {
        const old = api.state.items.find(x => x.id === record.id);
        if (old) Object.assign(old, record);else api.state.items.push(record);
      }
      api.render();
      status.textContent = 'Los cinco hologramas están vinculados y publicados. Sincroniza la IPA. No se modificó el juego.';
    } catch (error) {
      status.textContent = 'No se completó: ' + error.message;
    } finally { button.disabled = false; }
  };
})();
