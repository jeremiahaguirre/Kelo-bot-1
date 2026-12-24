// node scripts/skin-cost.cjs <siteDir>: how long one skin change holds the game up (the build; not the first draw), draws and triangles of him, per skin
const path=require('path');const {serve,boot}=require('./perf-lib.cjs');
(async()=>{const srv=await serve(path.resolve(process.argv[2]));const {browser,page,errors}=await boot(srv,{level:'high',nodraw:true,width:240,height:160,settle:1000,seed:7});
const ids='classic,ember,solar_flare,aurora_borealis,copper_foundry,cobalt_racer,sunflower_field,glacial_frost,sunset_studio,venice_pastel,kuber_vip,obsidian_star'.split(',');
const out=await page.evaluate(async ids=>{decideNextAction=async()=>{};const o=[];state.skins={owned:KELO_SKINS.map(s=>s.id),equipped:'classic',purchases:[]};
for(const round of [0,1])for(const id of ids){await loadKeloSkinFile(id);const t=performance.now();equipKeloSkinLook(id,true);const b=performance.now()-t;let d=0,tr=0;keloGroup.traverseVisible(m=>{if(m.isMesh){d++;const g=m.geometry;tr+=(g.index?g.index.count:g.attributes.position.count)/3}});let u=0;if(keloSkinBuilt.update){const q=performance.now();for(let i=0;i<200;i++){keloLeftLeg.rotation.x=Math.sin(i)*.3;keloSkinBuilt.update(.016)}u=(performance.now()-q)/200}
if(round)o.push([id,b.toFixed(0)+' ms build',d+' draws',(tr/1000).toFixed(0)+'k tri',u.toFixed(3)+' ms/frame'].join('  '));await new Promise(r=>setTimeout(r,20));}return o},ids);
console.log(out.join('\n'));console.log('page errors',errors.length,errors.slice(0,2));await browser.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
