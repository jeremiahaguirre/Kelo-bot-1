// the grain truck's round (wt.cjs wg), and before the way home why it may be refused
const b=require('./wt.cjs').wg; const s=b.play.toString(), a="await step('home'"; if(!s.includes(a)) throw new Error('no home step');
const src=s.replace(a,`await step('why',async()=>{const bay=homeBayFor(v), free=keloIsFree(); return JSON.stringify({broken:v.broken||0,free,ready:readyToOperate(v.name,v,{quiet:true}),fuel:Math.round(fuelLeft(v)),way:await canDriveWay(v,bay,true),ring:drvState.ring||0});},20000); `+a);
module.exports={wh:{...b,play:{toString:()=>src}}};
