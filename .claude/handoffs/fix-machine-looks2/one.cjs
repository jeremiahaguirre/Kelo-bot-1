// what the change itself costs a drawn frame: one page, one frozen scene; shaders built with and without it, panes in shade or not. node tmp-one.cjs <site> <level> <area> [hour]
const path=require('path');const{serve,boot,holdArea}=require('../../../scripts/perf-lib.cjs');const[S,LEVEL,AREA,HOUR='12.5']=process.argv.slice(2),med=v=>v.slice().sort((a,b)=>a-b)[v.length>>1];
(async()=>{const srv=await serve(path.resolve(S)),{browser,page,errors}=await boot(srv,{level:LEVEL,nodraw:true,seed:7,width:480,height:270,settle:500});
 await page.evaluate(()=>{decideNextAction=async()=>{};state.isPracticing=true;});await holdArea(page,AREA);await page.waitForTimeout(4000);
 const r=await page.evaluate(async({HOUR,PAIRS})=>{animateDiorama=()=>{};applySkyForHour(+HOUR,200);updateShadowCasters();const g=renderer.getContext(),px=new Uint8Array(4),C=THREE.ShaderChunk,ours=C.lights_fragment_begin;
  const old=ours.replace(/#ifdef STANDARD\n\tfloat keloRough[\s\S]*?#endif\n/,'').replace(/#ifdef STANDARD\n\tmaterial\.roughness = keloRough;\n#endif\n/,'');if(old.length>=ours.length-100||old.includes('keloRough'))throw new Error('not taken out');
  const ps=[];scene.traverse(q=>{const m=q.isMesh&&(Array.isArray(q.material)?q.material[0]:q.material);if(m&&m.isMeshStandardMaterial&&m.transparent&&m.roughness<.2&&m.opacity>.1&&m.opacity<.9&&q.receiveShadow)ps.push(q);});
  const mats=new Set();scene.traverse(q=>[].concat(q.material||[]).forEach(m=>{if(m.isMeshStandardMaterial)mats.add(m);}));let key='';mats.forEach(m=>{const k=m.customProgramCacheKey;m.customProgramCacheKey=function(){return k.call(this)+key;};});
  const one=()=>{const t=performance.now();__nodraw=false;renderWorld();g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);__nodraw=true;return performance.now()-t;};
  const set=on=>{key=on?'|new':'|old';C.lights_fragment_begin=on?ours:old;ps.forEach(p=>p.receiveShadow=on);mats.forEach(m=>m.needsUpdate=true);};
  const comp=[];for(const on of[false,true,false,true]){set(on);const t=one();comp.push(Math.round(t));one();}   // (both sets of shaders are kept: the materials remember their programs)
  const n=renderer.info.programs.length,T={o:[],n:[]};for(let i=0;i<PAIRS;i++)for(const on of i%2?[true,false]:[false,true]){set(on);one();one();for(let j=0;j<4;j++)T[on?'n':'o'].push(one());await new Promise(q=>setTimeout(q,0));}
  return{comp,panes:ps.length,programs:[n,renderer.info.programs.length],T};},{HOUR,PAIRS:+(process.env.PAIRS||8)});
 const q=[];for(let i=0;i<r.T.o.length;i+=4)q.push(med(r.T.n.slice(i,i+4))/med(r.T.o.slice(i,i+4)));
 console.log(LEVEL,AREA,HOUR,'without',med(r.T.o).toFixed(1),'with',med(r.T.n).toFixed(1),'ms:',((med(q)-1)*100).toFixed(2)+' % (pairs',q.map(v=>((v-1)*100).toFixed(1)).join(' ')+')','panes',r.panes,'compile+first ms old,new,old,new',r.comp.join(),'programs',r.programs.join(),'errors',errors.length);
 await browser.close();srv.close();})().catch(e=>{console.error(String(e.message||e).slice(0,400));process.exit(1);});
