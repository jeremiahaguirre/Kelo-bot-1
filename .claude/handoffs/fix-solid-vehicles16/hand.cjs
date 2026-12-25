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
 out.skins={};const ids=ONE?ONE.split(','):KELO_SKINS.map(k=>k.id);for(const s of ids){try{equipKeloSkinLook(s,true);for(let i=0;i<60&&keloSkinBuilt.skin!==s;i++)await w(100);}catch(e){out.skins[s]='ERR '+e.message;continue;}await w(400);for(let i=0;i<4;i++)await new Promise(q=>requestAnimationFrame(q));await w(300);out.skins[s]=show();}
 return out;},process.env.ONE||'').catch(e=>String(e));
console.log(JSON.stringify(r,null,1));console.log('errors',errors.length,errors.slice(0,2));await browser.close();srv.close();})();
