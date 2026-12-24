// node reload.cjs part cutAtGameSeconds: plays the part up to there, closes the page (as F5 does: only what is saved stays), loads again in the same browser profile, goes on
const R=require('path').join(__dirname,'../../../scripts/'),L=require(R+'solid-parts-lifts.cjs'),P=require(R+'solid-parts.cjs'),{chromium}=require('playwright');
const [,,part,cut]=process.argv,Q=L[part],src=Q.play.toString();
P.first={...Q,arg:{...Q.arg,quick:true},game:+cut};
P.second={...Q,arg:{jobs:[['goon']],quick:true},game:900,play:{toString:()=>src.replace("const S = WORKSHOP_SITE, J = {","const S = WORKSHOP_SITE, J = { goon: async () => { const was = JSON.stringify(lineRecord()); let n = 0; for (; n < 6 && linePending(); n++) { await lineBringIn(); await idle(); } return linePending() ? 'STILL PENDING ' + JSON.stringify(lineRecord()) + ' FROM ' + was : 'DONE in ' + n + ' FROM ' + was; },")}};
const {run}=require(R+'solid-check.cjs'),{serve}=require(R+'perf-lib.cjs');
(async()=>{const s=await serve(process.env.SITE||require('path').join(__dirname,'../../../_site')),b=await chromium.launch(),base='http://127.0.0.1:'+s.address().port;const nc=b.newContext.bind(b);let C=null;
b.newContext=async o=>{if(C)return C;C=await nc(o);const cl=C.close.bind(C);C.close=async()=>{for(const p of C.pages())await p.close()};C.end=cl;return C};
const a=await run(b,base,'first');console.log('cut',cut,'errors',a.errors.length);
const r=await run(b,base,'second');console.log('after reload: errors',r.errors.length,r.errors.join('|').slice(0,300),r.fail||'',r.log.map(l=>l.s+' s '+l.end).join('\n').slice(0,900));
await C.end();await b.close();s.close()})().catch(e=>{console.error(String(e).slice(0,500));process.exit(1)});
