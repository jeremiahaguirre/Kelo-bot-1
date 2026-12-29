const T=()=>Math.round(window.__clock.now/1000), log=t=>window.__notes.push('['+T()+'] '+t);
state.printer3d=state.printer3d||{}; try{ printerState().setUp=false; }catch(e){}
state.belongings=state.belongings.filter(b=>!isPrinterName(b.name)); state.toolInventory=state.toolInventory.filter(b=>!isPrinterName(b)); state.unstoredItems=state.unstoredItems.filter(b=>!isPrinterName(b));
state.mailbox=[{id:'pp1',name:'A 3D printer',category:'object',from:'a friend',kind:'item',at:Date.now(),note:''}];
if(typeof renderPostOfficeParcels3D==='function') renderPostOfficeParcels3D();
put(TOWN_LOCATIONS.post_office.x+3,TOWN_LOCATIONS.post_office.z+4); await wait(2500);
let last=''; setInterval(()=>{const o=carriedObject,k=[o?o.userData.itemName+(o.userData.jobTool?' JT':'')+(carriedUntil?' timed':''):'-',state.moodTitle,(typeof jobLaid!=='undefined'?jobLaid.map(l=>l.name).join():''),printerState().setUp].join(' / '); if(k!==last){last=k;log(k);}},500);
doWhenFree(()=>eatSomething('Hungry'),{key:'eat',delayMs:0}); doWhenFree(()=>goFishing('Fishing'),{key:'fish',delayMs:0});
const js0=jobToolSetDown; jobToolSetDown=o=>{const r=js0(o);log('setdown '+o.userData.itemName+' '+r+' laid '+jobLaid.length);return r;}; const st0=keloHandoffStow; keloHandoffStow=o=>{log('stow '+o.userData.itemName+' '+new Error().stack.split('\n').slice(2,5).map(l=>l.trim().slice(0,60)).join('<'));return st0(o);};
if(window.__stop){}; const g0=goIntoWorkshop; let stops=1; goIntoWorkshop=async function(...a){ if(stops-- >0){ log('set-up given up'); return false;} return g0.apply(this,a);};
const r=await pickUpMail('test'); log('mail '+r); for(let i=0;i<900&&!printerState().setUp;i++) await wait(1000); log('setup '+printerState().setUp); await wait(5000); return 'ok';
