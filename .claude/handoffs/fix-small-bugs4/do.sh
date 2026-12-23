#!/bin/bash
# do.sh port "boat" short
$S/up.sh $1 >/dev/null; $S/run.sh $1 "$(cat $S/boatprep.js)" >/dev/null; sed "s/@@/$2/; s/'L'+k/'$3'+k/" $S/land.js > $S/$3.js; $S/run.sh $1 "$(cat $S/$3.js)" >/dev/null
for i in $(seq 45); do [ "$($S/run.sh $1 'return __tied?1:0')" = 1 ] && break; sleep 1; done
$S/run.sh $1 'return [__r,((__tied-__tie)/1000).toFixed(1),"pics "+Object.keys(__pics).length]'
$S/run.sh $1 'const a=__P.filter(p=>p[5]!=="-"),m=q=>[a.filter(p=>p[5][0]===q).length,...[6,7].map(i=>{const h=a.filter(p=>p[5][0]===q&&p[i]!=null).map(p=>p[i]).sort((x,y)=>x-y);return h.length?["med",h[h.length>>1],"p95",h[Math.floor(h.length*.95)],"max",h.at(-1),"over20",h.filter(x=>x>20).length].join(" "):"-"})].join(" / ");return ["out: "+m("P"),"in: "+m("C"),a.filter(p=>p[6]>20||p[7]>20).filter((p,i)=>i%6===0).slice(0,16).map(p=>p.join(" "))]'
$S/save.sh $1 $3
