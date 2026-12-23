// node dbg.cjs part "js run at the start of heavy" [quick]
const R=require('path').join(__dirname,'../../../scripts/'),L=require(R+'solid-parts-lifts.cjs'),{chromium}=require('playwright');
const [,,part,js,q]=process.argv,src=L[part].play.toString().replace("const S = WORKSHOP_SITE, J = {","window.__dbg=[];"+js+";const S = WORKSHOP_SITE, J = {");
const Q=L[part];const P=require(R+'solid-parts.cjs');P.dbg={...Q,arg:{...Q.arg,quick:q==='quick'},play:{toString:()=>src}};
if(process.env.GAME)P.dbg.game=+process.env.GAME;const {run}=require(R+'solid-check.cjs'),{serve}=require(R+'perf-lib.cjs');
(async()=>{const s=await serve(process.env.SITE||require('path').join(__dirname,'../../../_site')),b=await chromium.launch(),base='http://127.0.0.1:'+s.address().port;
const nc=b.newContext.bind(b);b.newContext=async o=>{const c=await nc(o),np=c.newPage.bind(c);c.newPage=async()=>{const p=await np();p.on('console',m=>{if(/^DBG/.test(m.text()))console.log(m.text())});return p};return c};
const r=await run(b,base,'dbg');console.log('END',r.fail||'',r.errors.join('|'),r.log.map(l=>l.end).join('\n').slice(0,+process.env.CUT||1500));
const bad=(r.hits||[]).filter(h=>!/^(seated|lying|boarding)/.test(h.how));bad.sort((a,b)=>b.cm*b.s-a.cm*a.s).slice(0,14).forEach(h=>console.log(h.cm,'cm',h.s,'s',h.what,h.vehicle||'','he',h.at.join(),'it',h.thing.join(),h.how,'|',h.doing));
await b.close();s.close()})().catch(e=>{console.error(e);process.exit(1)});
