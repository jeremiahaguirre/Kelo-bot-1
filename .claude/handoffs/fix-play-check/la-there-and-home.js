// By train to LA and home again at once, then what he does by himself from the station on (who asks for the next trip is noted)
await ensureLaLoaded(); laSetUnlocked(true,'test'); walletEarn(500,'test','test'); const keep=laLife; laLife=async()=>{};
{const f=laTripStart; laTripStart=function(...a){window.__notes.push('TRIP ASKED '+JSON.stringify(a)+' by '+(new Error().stack||'').split('\n').slice(2,6).map(l=>l.trim().split(' ')[1]).join('<')+' last trip '+((Date.now()-(laState().lastTripAt||0))/1000).toFixed(0)+' s ago'); return f.apply(this,a);};}
const st=laHomeStation(); put(st.waitSpot.x+6,st.waitSpot.z+6);
const till=async p=>{for(let i=0;i<4000&&laTrip.phase!==p;i++)await wait(100);return laTrip.phase;};
laTripStart('a day out'); await till('la'); await wait(1000); laTripReturn(); const r=await till('home'); laLife=keep; return 'home: '+r;
