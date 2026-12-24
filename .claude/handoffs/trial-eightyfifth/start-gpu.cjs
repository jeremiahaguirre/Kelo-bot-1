const path=require('path');const {serve}=require('../../../scripts/perf-lib.cjs');const {chromium}=require('playwright');
(async()=>{const srv=await serve(path.resolve(process.argv[2])),base=`http://127.0.0.1:${srv.address().port}`,b=await chromium.launch(),p=await(await b.newContext({viewport:{width:320,height:240}})).newPage();
await p.route('**/*',q=>(!q.request().url().startsWith(base)?q.fulfill({status:404,body:''}):q.continue()));
await p.addInitScript(()=>{try{localStorage.setItem('kelo-graphics','high')}catch(e){}
const G=WebGL2RenderingContext.prototype,R=window.__R={buf:0,nbuf:0,tex:0,ntex:0,draws:0,tri:0,mip:0,big:[]};let vp=[0,0];
const w=(n,f)=>{const o=G[n];if(o)G[n]=function(...a){f.apply(this,a);return o.apply(this,a)}};
const sz=d=>d&&d.byteLength||(typeof d==='number'?d:0);
w('bufferData',(t,d)=>{R.buf+=sz(d);R.nbuf++});w('bufferSubData',(t,o,d)=>{R.buf+=sz(d)});
const TX=(ww,h,at)=>{R.tex+=ww*h*4;R.ntex++;if(ww*h>=1e6)R.big.push([Math.round(performance.now()),ww,h])};
w('texImage2D',(...a)=>{if(a.length>6)TX(a[3],a[4]);else{const s=a[5];TX(s.width||0,s.height||0)}});w('texSubImage2D',(...a)=>{if(a.length>7)TX(a[4],a[5]);else{const s=a[6];TX(s.width||0,s.height||0)}});
w('texStorage2D',(t,l,f,a,b)=>{R.store=(R.store||0)+a*b});w('generateMipmap',()=>R.mip++);
w('viewport',(x,y,a,b)=>{vp=[a,b]});const D=(n)=>{R.draws++;R.tri+=n/3;const k=vp.join('x');R.vp=R.vp||{};const q=R.vp[k]=R.vp[k]||[0,0];q[0]++;q[1]+=Math.round(n/3)};
w('drawElements',(m,c)=>D(c));w('drawArrays',(m,f,c)=>D(c));w('drawElementsInstanced',(m,c,t,o,n)=>D(c*n));w('drawArraysInstanced',(m,f,c,n)=>D(c*n));});
await p.goto(base+'/index.html',{waitUntil:'commit'});
const r=await p.evaluate(()=>new Promise(ok=>{let snap=null;const look=()=>{try{const F=shaderWarmFirst;if(F.t0&&F.frames<0&&!snap)snap=[performance.now(),__R.buf,__R.tex,__R.draws];if(F.t0&&!F.hold)return ok({t:performance.now(),snap,R:__R,s:shaderWarmShapes.sent})}catch(e){}setTimeout(look,10)};look()}));
const R=r.R;console.log(r.t|0,'buf MB',(R.buf/1e6).toFixed(1),R.nbuf,'tex MB',(R.tex/1e6).toFixed(0),R.ntex,'mip',R.mip,'draws',R.draws,'tri',(R.tri/1e6).toFixed(2),'shapes',r.s,'big',R.big.length,JSON.stringify(R.vp).slice(0,700));await b.close();srv.close()})();
