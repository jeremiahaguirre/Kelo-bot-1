// what of his own hand is drawn while welding / other gloves are on, every skin
const {serve,boot}=require('/home/user/Kelo-bot-1/scripts/perf-lib.cjs');const path=require('path');
(async()=>{const srv=await serve(path.resolve(process.argv[2]));const t0=Date.now();const {browser,page,errors}=await boot(srv,{level:'fast',seed:11,settle:500});
console.log('booted',(Date.now()-t0)/1000);
const r=await page.evaluate(async (ONE)=>{decideNextAction=async()=>{};const w=ms=>new Promise(q=>setTimeout(q,ms));const out={};
 buildWorkshop3D();for(let i=0;i<80&&!weldRig.group;i++)await w(100);
 state.weldSetup=state.weldSetup||{};weldSetupState().glovesAt='hands';weldGlovesLoad();for(let i=0;i<150&&!weldGloves.left;i++)await w(100);
 out.glove=!!weldGloves.left;weldGlovesSettle('hands');
 const show=()=>[keloLeftHand,keloRightHand].map(h=>{const a=[];h.traverse(o=>{if(!o.isMesh)return;let v=true;for(let p=o;p&&p!==h;p=p.parent)if(!p.visible)v=false;if(v)a.push((o.parent.name||'-')+'/'+(o.material.userData.slot||o.material.name||o.material.color.getHexString())+(keloBuiltParts.has(o)?'':'!nb')+(o===(h.children.find(c=>c===o))?'^':''));});return a.join(' ');});
 await w(500);out.start=show();out.kids=keloLeftHand.children.map(c=>c.type+':'+c.name+':'+keloBuiltParts.has(c));
 out.kinds={};
 const all=(k)=>{weldSetupState().glovesAt='cart';weldGlovesSettle('cart');for(const q of Object.values(workGloves)){q.st=null;if(q.left)weldGlovesSettle('cart',q);}if(nitrileGloves.left)['left','right'].forEach(s=>nitrileGloves[s].at='box');
  if(k==='weld'){weldSetupState().glovesAt='hands';weldGlovesSettle('hands');}else if(k==='nitrile')weldGlovesSettle('hands',nitrileGloves);else if(k!=='bare'){workGloves[k].st={userData:{}};weldGlovesSettle('hands',workGloves[k]);}};
 for(let i=0;i<80&&!weldRig.built;i++)await w(100);out.built=!!weldRig.built;out.n=await nitrileLoad();for(const [k,q] of Object.entries(workGloves))out['load '+k]=await workGloveLoad(q);
 for(const sk of ['classic','explorer','obsidian_star','lake_emerald']){equipKeloSkinLook(sk,true);await w(500);for(const k of ['bare','weld','nitrile',...Object.keys(workGloves)]){all(k);const ia=indoorTrip.active;indoorTrip.active=true;weldGlovesFrame(1/60);const on=(k==="nitrile"?nitrileGloves:k==="weld"?weldGloves:workGloves[k]||{left:{at:"-"}}).left.at;indoorTrip.active=ia;out.kinds[on+":"+sk+' '+k]=show().map(q=>q?q.split(' ').length:0).join('/');}}
 return out;},process.env.ONE||'').catch(e=>String(e));
console.log(JSON.stringify(r,null,1));console.log('errors',errors.length,errors.slice(0,2));await browser.close();srv.close();})();
