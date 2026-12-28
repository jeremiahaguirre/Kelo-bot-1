const fs=require('fs');let s=fs.readFileSync('/home/user/Kelo-bot-1/js/kelo-cab.js','utf8');
const g=n=>{const a=s.indexOf('const '+n+' = {');return new Function('return '+s.slice(a+9+n.length,s.indexOf('\n};',a)+2))()};
const B=g('KELO_BOW');for(const c in B)for(const k of ['','big'])for(const w of ['in','out']){const K=(k?B[c].big:B[c])?.[w];if(K){const z=K.filter(q=>q[4]>0.03);if(z.length)console.log(c,k,w,z.map(q=>q[0]+':'+q[4]).join(' '))}}
