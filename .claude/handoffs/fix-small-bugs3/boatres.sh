#!/bin/bash
S=${S:-/tmp/kelo}   # a folder with run.sh, save.sh, p/
for i in $(seq 1 ${3:-10}); do o=$($S/run.sh $1 'return window.__done' 20); [ "$o" = 1 ] && break; sleep 5; done
$S/save.sh $1 $2
$S/run.sh $1 'const s=__P.filter(p=>p[2]!==null);const n=s.length,a=s.filter(p=>p[2]===0),b=s.filter(p=>p[2]>0&&p[2]<1),c=s.filter(p=>p[2]===1);const thin=(q,m)=>q.filter((p,i)=>i%Math.ceil(q.length/m)===0);return [__r,"over20",s.filter(p=>p[3]>20||p[4]>20).length,n,...thin(a,8),...thin(b,14),...thin(c,22)].map(p=>Array.isArray(p)?p.join(" "):p)' | tr ',' '\n' | paste - - - 
