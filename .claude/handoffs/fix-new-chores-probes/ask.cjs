// The chat asks and refusals, live: node ask.cjs   (each ask through the real parser; then he starts it, or says why not)
(async()=>{const h=await require('./h.cjs')(process.env.SITE,{wait:8000});const p=h.p;
const go=async(day,hour,kit,rain,msgs,label)=>{await h.season(day,hour);await p.waitForTimeout(3500);console.log(label,JSON.stringify(await p.evaluate(async([kit,rain,msgs])=>{let out0;noticeNextAt=Infinity;
 for(let i=0;i<250&&!(keloIsFree()&&solarKit.ready);i++)await new Promise(r=>setTimeout(r,100));
 out0=[state.isBusy,state.isWalking,choreRunning,state.moodTitle,state.isPracticing,state.isCollectingMail];rainOverride=rain;state.toolInventory=kit?['A roof washing kit']:[];if(kit)choreState().roofKit='wall';solarSync();const out=[out0];
 for(const m of msgs){const n=state.requestsToUser.length,q=parseChatActionRequest(m);if(!q){out.push([m,null]);continue;}
  let r=null;q.run().then(x=>r=x,e=>r='ERR '+e);const t0=performance.now();while(r===null&&performance.now()-t0<2500)await new Promise(s=>setTimeout(s,50));
  out.push([m,q.reply,r===null?'STARTED '+choreRunning:r,state.speechBubble,state.requestsToUser.length-n]);if(r===null)break;}
 return out;},[kit,rain,msgs]),null,1).replace(/\n\s+/g,' '));};
await go(200,11,false,false,['wash the solar panel','wash the solar panel','clear the snow'],'summer, no kit:');
await go(200,11,true,true,['clean the solar panels'],'rain:');await go(200,1,true,false,['clean the solar panels'],'night:');await go(60,12,true,false,['clean the solar panels'],'winter:');
await go(200,12,true,false,['please clean the solar panels'],'summer, kit:');console.log('errs',h.errs);await h.close();process.exit(0)})()
