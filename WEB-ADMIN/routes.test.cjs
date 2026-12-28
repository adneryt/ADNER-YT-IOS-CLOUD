const assert=require('node:assert/strict'),{webcrypto}=require('node:crypto');global.crypto=webcrypto;
const P=require('./package-core.js'),R=require('./route-presets.js');
function file(name,bytes){const b=new Blob([bytes]);return{name,size:b.size,slice:(...a)=>b.slice(...a),arrayBuffer:()=>b.arrayBuffer()};}
const enc=new TextEncoder(),name='assetindexer.test~3D',shader='shaders.test~3D',game='com.dts.freefireth';
function crc(bytes){let c=0xffffffff;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0;}
function zip(entries){const locals=[],central=[];let offset=0;for(const [name,bytes]of entries){const n=Buffer.from(name),b=Buffer.from(bytes),l=Buffer.alloc(30),c=Buffer.alloc(46);l.writeUInt32LE(0x04034b50);l.writeUInt32LE(crc(b),14);l.writeUInt32LE(b.length,18);l.writeUInt32LE(b.length,22);l.writeUInt16LE(n.length,26);c.writeUInt32LE(0x02014b50);c.writeUInt32LE(crc(b),16);c.writeUInt32LE(b.length,20);c.writeUInt32LE(b.length,24);c.writeUInt16LE(n.length,28);c.writeUInt32LE(offset,42);locals.push(l,n,b);central.push(c,n);offset+=l.length+n.length+b.length;}const cd=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(cd.length,12);end.writeUInt32LE(offset,16);return file('resource.zip',Buffer.concat([...locals,cd,end]));}
const options=preset=>({preset,game,packages:P});
(async()=>{
 for(const zone of ['head','neck','chest']){const r=await R.prepare(file(name,enc.encode(zone)),options(zone));assert.equal(r.plan.targetZone,zone);assert.equal(r.plan.base,R.presets.head.base);assert.equal(r.plan.game,game);assert.equal(r.plan.files[0].target,name);assert.deepEqual(r.contents.get(name),enc.encode(zone));}
 const nested=await R.prepare(zip([['AIMBOT CABEZA/'+name,'payload'],['AIMBOT CABEZA/adner-package.json',JSON.stringify({game:'com.dts.freefiremax',targetZone:'neck'})]]),options('head'));assert.equal(nested.plan.files[0].target,name);assert.equal(nested.plan.files[0].source,name);assert.equal(nested.plan.game,game);assert.equal(nested.plan.targetZone,'head');assert.equal(nested.warnings.length,1);
 await assert.rejects(()=>R.prepare(file(shader,enc.encode('mod')),options('head')),/assetindexer/);
 await assert.rejects(()=>R.prepare(file(shader,enc.encode('mod')),options('hologram')),/original verificado/);
 await assert.rejects(()=>R.prepare(zip([[name,'one'],['other/'+name,'two']]),options('head')),/duplicados/);
 await assert.rejects(()=>R.prepare(zip([['../'+name,'payload']]),options('head')),/Ruta ZIP/);
 const r=await R.prepare(zip([[shader,'modified'],['originals/'+shader,'original']]),options('hologram'));
 assert.equal(r.plan.delivery,'shader-only');assert.equal(r.plan.files[0].target,'gameassetbundles/'+shader);assert.equal(r.plan.files[0].originalSource,'originals/'+shader);assert.notEqual(r.plan.files[0].baseline.sha256,r.plan.files[0].sha256);
 await assert.rejects(()=>R.prepare(zip([[shader,'same'],['originals/'+shader,'same']]),options('hologram')),/es el original/);
 const baseline={...r.plan.files[0].baseline,url:'https://example.test/original.bin'};
 const item={package:{...r.plan,files:[{...r.plan.files[0],baseline}]}};
 const reused=await R.prepare(file(shader,enc.encode('another')), {...options('hologram'),items:[item]});assert.deepEqual(reused.plan.files[0].baseline,baseline);assert.equal(reused.plan.files[0].originalSource,undefined);
 await assert.rejects(()=>R.prepare(file(shader,enc.encode('another')), {...options('hologram'),items:[{package:{...item.package,game:'com.dts.freefiremax'}}]}),/original verificado/);
 const conflicting={package:{...item.package,files:[{...item.package.files[0],baseline:{...baseline,sha256:'a'.repeat(64)}}]}};
 await assert.rejects(()=>R.prepare(file(shader,enc.encode('another')), {...options('hologram'),items:[item,conflicting]}),/originales distintos/);
 const bad={...nested.plan,base:'Documents/wrong'};assert.throws(()=>R.checkPreset(bad,'head',game),/destino/);
 assert.throws(()=>R.checkPreset({...nested.plan,targetZone:'neck'},'head',game),/zona/);
 console.log('PASS: automatic avatar routes, raw/ZIP uploads, exact shader target, restoration baseline, game isolation, ambiguous originals and ZIP traversal rejection.');
})().catch(e=>{console.error(e);process.exitCode=1});
