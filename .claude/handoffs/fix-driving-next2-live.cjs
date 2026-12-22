// A live run with nothing drawn (DRAW=1 draws): ROOT=<_site> SECS=100 node .claude/handoffs/fix-driving-next2-live.cjs <page.js>. The page file runs in the game with
// sleep, settled (waits until he is free and holds him), release, REG(name), log, jreset/jrep (steps of his drawn body). Pages: fix-driving-next2-pages/
const path = require('path'), fs = require('fs'), { serve, boot } = require('../../scripts/perf-lib.cjs');
(async () => {
  const srv = await serve(path.resolve(process.env.ROOT)); const { browser, page, errors } = await boot(srv, { level: 'low', nodraw: !process.env.DRAW, settle: 1500, seed: +process.env.SEED || undefined, width: 480, height: 320 });
  page.setDefaultTimeout(0);
  await page.exposeFunction('__log', (...a) => console.log(...a.map(x => typeof x === 'string' ? x : JSON.stringify(x))));
  await page.exposeFunction('__shot', (n, d) => fs.writeFileSync(path.join(process.env.SHOTS || '.', n + '.png'), Buffer.from(d.split(',')[1], 'base64')));
  const src = fs.readFileSync(process.argv[2], 'utf8');
  const pre = `window.alert=()=>{};decideNextAction=async()=>{};scheduleReturnHome=()=>{};getStuckInSnow=async()=>{};checkSnowStuck=()=>{};inSnow=()=>false;doWhenFree=()=>false;
    const T0=performance.now(),T=()=>+((performance.now()-T0)/1000).toFixed(1),sleep=ms=>new Promise(r=>setTimeout(r,ms)),R=(n,k=2)=>+(+n).toFixed(k),log=(...a)=>__log('['+T()+']',...a);
    const settled=async()=>{if(window.__claimed)return;for(let i=0;i<1200&&!(keloIsFree()&&!vehDriveRunning&&!state.riding);i++)await sleep(50);state.isPracticing=true;window.__claimed=true;},release=()=>{state.isPracticing=false;};
    const REG=async n=>{let v=state.vehicles.find(o=>o.name===n);if(!v){state.toolInventory.push(n);v=registerVehicle(n);}const r=typeof knowHowRule==='function'&&knowHowRule(v.name);if(r)(state.knowHow=state.knowHow||{})[r.key]={at:1};for(let i=0;i<100&&!vehicleMeshes[v.id];i++)await sleep(100);v.fuel=100;return v;};
    // every frame: how far his drawn body moved on; jumps over what the speed allows
    const J={L:null,jumps:[],big:0,frames:0,ms:0,max:0};keloFrameHooks.push({fn:()=>{const k=keloGroup.position,now=performance.now();if(J.L){const d=Math.hypot(k.x-J.L.x,k.y-J.L.y,k.z-J.L.z),dt=now-J.L.t;J.frames++;J.ms+=dt;J.max=Math.max(J.max,dt);if(d>J.big)J.big=d;if(d>0.45&&d/dt*1000>(state.riding?(J.lim||26):14))J.jumps.push([T(),R(d),Math.round(dt),[R(J.L.x),R(J.L.y),R(J.L.z)],[R(k.x),R(k.y),R(k.z)],state.riding?'R':'foot',(state.moodTitle||'').slice(0,40)]);}J.L={x:k.x,y:k.y,z:k.z,t:now};}});
    const jrep=()=>({frames:J.frames,msPerFrame:Math.round(J.ms/Math.max(1,J.frames)),maxMs:Math.round(J.max),big:R(J.big),n:J.jumps.length,jumps:J.jumps.slice(0,12)});const jreset=()=>{J.L=null;J.jumps=[];J.big=0;J.frames=0;J.ms=0;J.max=0;};`;
  const stop = setTimeout(async () => { console.log('TIME UP'); try { console.log(JSON.stringify(await page.evaluate(() => window.__state ? window.__state() : null)).slice(0, 2500)); } catch (e) {} console.log('page errors', errors.length, errors.slice(0, 3)); process.exit(2); }, (+process.env.SECS || 100) * 1000);
  try { await page.evaluate(`(async()=>{${pre}\n${src}\n})()`); } catch (e) { console.log('ERR', e.message.slice(0, 600)); }
  clearTimeout(stop); console.log('page errors', errors.length, errors.slice(0, 3)); await browser.close(); srv.close(); process.exit(0);
})();
