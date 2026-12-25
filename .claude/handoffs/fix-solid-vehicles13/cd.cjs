const x=require('./extra.cjs'); const src=x.dirt.play.toString(); const i=src.indexOf("  const spot = arg.at");
const mod=src.slice(0,i)+`
 window.__cut=9000; await step('map',async()=>{ const o=[]; for (let z=6;z>=-44;z-=3) { let r=''; for(let X=56;X<=86;X+=3){ let k='.'; if(canDigAt(X,z)){ k=digRigShut(X,z)?'o':(await digNoHaul(X,z,pileSideFor(X,z)))?'n':'Y'; } r+=k; } o.push(z+' '+r); } return o.join(' ;; '); },900000);
}`;
module.exports={cd:{...x.dirt,play:{toString:()=>mod},arg:{},game:900}};
