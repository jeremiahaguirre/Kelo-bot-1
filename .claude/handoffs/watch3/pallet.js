try{ const N=(...a)=>window.__notes.push(a.join(' ')), free=async()=>{for(let i=0;i<600&&!keloIsFree();i++)await wait(200);}; const put0=n=>{ state.belongings.push({name:n,category:'tool',at:Date.now()}); state.toolInventory.push(n); };
put(-60,40); await wait(500); put0('12 bags of concrete mix'); await wait(3000); heavySync(true); await wait(4000); N('GOODS',JSON.stringify(heavyState()).slice(0,400)); put(12,-6); await wait(1500); heavySync(true); await wait(2500); N('GOODS2',JSON.stringify(heavyState()).slice(0,300)); await free();
let c=''; setInterval(()=>{ const s=state.moodTitle+' | '+(state.speechBubble||'').slice(0,90); if(s!==c){c=s;N('CARD',s);} },300);
decideNextAction=async()=>{}; runAutonomousLifeTick=()=>{}; for(let k=0;k<2;k++){ await free(); N('GO',k,await heavyHome(),JSON.stringify(heavyState().map(r=>[r.name,r.at,Math.round(r.x),Math.round(r.z)]))); await wait(1500);} 
}catch(e){window.__notes.push('ERR '+e.stack);} window.__over=true; return 1;
