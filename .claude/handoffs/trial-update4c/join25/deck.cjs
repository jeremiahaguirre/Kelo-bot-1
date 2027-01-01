const fs=require('fs'),p=require('./pave.x.js');
let s=p['try:deck'].run, cut=s.indexOf('for (let n = 0; n < 6'); if(cut<0) throw 1;
// make the save with the paver left on the deck (chained, the record with it), the road at its paving
const save=s.slice(0,cut)+"await wait(3000); rwSetStage(rwEdit(t),'primed'); state.isBusy=false; savePersistentBrainState(); await wait(4000); const o={}; for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i); o[k]=localStorage.getItem(k);} window.__mk={}; return 'STORE'+JSON.stringify(o); })()";
const later=`(async()=>{const T=window.__clock,t0=T.now,P=[],s=()=>Math.round((T.now-t0)/1000);const mn=maintNote;maintNote=(w,x)=>{P.push(s()+' NOTE '+w+' '+JSON.stringify(x||''));return mn(w,x);};let c0='';
const v=rwGearOwned('paver'),ll=state.vehicles.find(q=>q.kind==='lowloader'),t=agendaOpenTasks().find(q=>q.kind==='roadwork');P.push('loaded: paver '+[v.x.toFixed(1),v.z.toFixed(1)]+' record '+JSON.stringify(v.llHaul||null)+' rig '+[ll.x.toFixed(1),ll.z.toFixed(1)]+' load '+ll.load+' step '+(t&&rwStepKey(t))+' block '+JSON.stringify(t&&rwStepBlocker(t,false)));
const I=setInterval(()=>{const c=String(state.moodTitle||''),p=state.botPos;if(c!==c0){c0=c;P.push(s()+' '+c.slice(0,80)+' '+[Math.round(p.x),Math.round(p.z)]+(state.riding?' riding':'')+' "'+String(state.speechBubble||'').slice(0,150)+'" paver '+[v.x.toFixed(1),v.z.toFixed(1),v.llHaul&&v.llHaul.onLowloader?'on deck':'off']);}},500);
const R=[];for(let n=0;n<6&&t&&rwStepKey(t)==='pave'&&T.now-t0<1500e3;n++){await free();R.push(s()+' '+JSON.stringify(await rwRunTask(t))+' paver '+[v.x.toFixed(1),v.z.toFixed(1),v.llHaul?'record':'no record']);await wait(500);}
clearInterval(I);return 'step now '+rwStepKey(t)+' | '+R.join(' | ')+' | rig load '+(ll.load||'none')+'\\n'+P.join('\\n');})()`;
module.exports={'try:make':{...p['try:deck'],run:save},'try:later':{day:200,hour:9,run:later}};
