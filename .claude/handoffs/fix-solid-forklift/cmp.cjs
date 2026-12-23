const fs=require('fs'),R=__dirname+'/r/',skip=/^(seated|lying|boarding|on stairs)/;const A=process.argv[2]||'c',B=process.argv[3]||'m';
const g=(t,k)=>{try{return JSON.parse(fs.readFileSync(R+t+'-'+k+'.json'))[0]}catch(e){return null}};
const s=(r,v)=>r?r.hits.filter(h=>!skip.test(h.how)&&Boolean(h.vehicle)===v).reduce((a,h)=>a+h.s,0):0;const T={};
for(let i=1;i<18;i++){const k='l'+i,a=g(A,k),b=g(B,k);const f=(r,t)=>{if(!r)return '-';const he=s(r,false),v=s(r,true);T[t]=T[t]||[0,0,0,0];T[t][0]+=he;T[t][1]+=v;const m=Object.values(r.rolled||{}).reduce((x,y)=>x+y,0);T[t][2]+=m;T[t][3]+=r.log.reduce((x,l)=>x+l.s,0);return `he ${he.toFixed(1)} mach ${v.toFixed(1)} ${m}m `+r.log.map(l=>l.s+(/^true|^running|^\[true/.test(l.end||'')?'':'!'+String(l.end).slice(0,14))).join('+')+(r.errors.length?' ERR':'')};console.log(k,'| main',f(b,'main'),'| here',f(a,'here'));}
console.log(T);
if(process.argv[4])for(const k of process.argv[4].split(',')){const r=g(A,k);r&&r.hits.filter(h=>!skip.test(h.how)).sort((x,y)=>y.cm*y.s-x.cm*x.s).slice(0,12).forEach(h=>console.log(k,h.cm+'cm',h.s+'s',h.how,'|',h.what.slice(0,110),h.at,h.thing,h.size,h.doing,h.floor));}
