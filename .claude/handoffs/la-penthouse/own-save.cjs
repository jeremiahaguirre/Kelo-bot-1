// A save of live in which the penthouse is his and he is up in it, taken over by another build: node own-save.cjs <live site> <new site>
const path=require('path');const {serve,boot}=require('../../../scripts/perf-lib.cjs');
(async()=>{const [,,A,B]=process.argv;
const W=`const wait=ms=>new Promise(r=>setTimeout(r,ms));`;
const a=await boot(await serve(path.resolve(A)),{level:'fast',width:480,height:300,settle:4000,nodraw:true});
const st=await a.page.evaluate(`(async()=>{${W} decideNextAction=async()=>{};laLife=async()=>{};await ensureLaLoaded();laSetUnlocked(true,'test');const api=globalThis.keloLongTermApi,lt=api.loadLongTerm(localStorage);lt.laLoftUnlocked=true;api.saveLongTerm(lt,localStorage);
if(typeof laKitsReady==='function')await laKitsReady();laLife=async()=>{};for(let i=0;i<960&&!laTripTeleport();i++)await wait(250);for(let i=0;i<200&&!(laWorld&&laTrip.phase==='la');i++)await wait(250);await wait(3000);
const ph=laWorld.penthouse,n=laWorld.places.penthouse.node||laWorld.places.penthouse.door;Object.assign(indoorTrip.pos,{x:n.x+LA_ORIGIN.x,z:n.z+LA_ORIGIN.z,y:n.y??LA_CURB});laLifeNow.at='penthouse';await laPenthouseUp(ph);await laWalkLocal([laPhAt(ph,ph.spots.hall)],1.4);
savePersistentBrainStateNow();const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return {o,own:laPenthouseOwned(),y:indoorTrip.pos.y,wallet:keloWalletAmount(),phase:laTrip.phase}})()`);
console.log('live: his',st.own,'height',st.y.toFixed(1),'phase',st.phase,'wallet',st.wallet,'keys',Object.keys(st.o).length,'errors',a.errors.length);await a.browser.close();
const b=await boot(await serve(path.resolve(B)),{level:'fast',width:480,height:300,settle:15000,nodraw:true,init:`(()=>{const s=${JSON.stringify(st.o)};if(!sessionStorage.getItem('put')){for(const k in s)localStorage.setItem(k,s[k]);sessionStorage.setItem('put','1')}})()`});
const r=await b.page.evaluate(`(async()=>{${W} for(let i=0;i<240&&!(typeof laWorld!=='undefined'&&laWorld&&laTrip.phase==='la');i++)await wait(250);await wait(4000);const L=typeof laTrip!=='undefined'?laTrip:{};const out={phase:L.phase,inLA:L.inLA,his:typeof laPenthouseOwned==='function'?laPenthouseOwned():null,wallet:keloWalletAmount(),mood:state.moodTitle,pos:indoorTrip.active?[indoorTrip.pos.x,indoorTrip.pos.y,indoorTrip.pos.z].map(v=>+v.toFixed(1)):null};
await ensureLaLoaded();if(!(L.phase==='la')){laLife=async()=>{};await laKitsReady();for(let i=0;i<960&&!laTripTeleport();i++)await wait(250);for(let i=0;i<200&&!(laWorld&&laTrip.phase==='la');i++)await wait(250);await wait(5000);}
out.newRooms=laPhReady()&&!!(laWorld.phGreat||(laWorld.phRooms||{}).great);out.pictures=laPictures.on;out.left=laPictures.left;return JSON.stringify(out)})()`);
console.log('new:',r,'errors',b.errors.length,b.errors.slice(0,3));await b.browser.close();process.exit(0)})().catch(e=>{console.error(String(e).slice(0,500));process.exit(1)});
