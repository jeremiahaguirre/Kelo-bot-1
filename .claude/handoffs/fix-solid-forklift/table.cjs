const fs=require('fs'),M=__dirname+'/';const skip=/^(seated|lying|boarding|on stairs)/;
const get=f=>Object.fromEntries((fs.existsSync(M+f)?JSON.parse(fs.readFileSync(M+f)):[]).map(r=>[r.name,r]));
const main=get('main-54cfb98c-v6.json');const my={};for(const f of process.argv.slice(2))for(const [k,r] of Object.entries(get(f)))if(r.game)my[k]={...r,f};
const s=(r,v)=>r?r.hits.filter(h=>!skip.test(h.how)&&Boolean(h.vehicle)===v).reduce((a,h)=>a+h.s,0).toFixed(1):'-';const roll=r=>r?Object.values(r.rolled||{}).reduce((a,b)=>a+b,0).toFixed(0):'-';
const job=r=>r?r.log.map(l=>l.s+(/^true|running/.test(l.end)?'':'!'+String(l.end).slice(0,12))).join('+'):'-';
for(let i=1;i<18;i++){const k='l'+i,a=main[k],b=my[k];console.log(k,'| main he',s(a,false),'machines',s(a,true),'m',roll(a),'jobs',job(a),'| here he',s(b,false),'machines',s(b,true),'m',roll(b),'jobs',job(b),b?b.f:'');}
