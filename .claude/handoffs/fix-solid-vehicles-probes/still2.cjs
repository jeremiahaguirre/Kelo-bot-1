const a=JSON.parse(require('fs').readFileSync(process.argv[2])),t0=a[0][0];let L=null;const out=[];
for(let i=1;i<a.length;i++){const d=Math.hypot(a[i][1]-a[i-1][1],a[i][2]-a[i-1][2]),dt=a[i][0]-a[i-1][0];if(dt>1){L=null;continue}const v=d/Math.max(dt,.03);if(v<0.15){if(!L){L=[a[i-1][0],a[i][0],a[i][1],a[i][2]];out.push(L)}L[1]=a[i][0]}else L=null}
console.log(process.argv[2].split('/').pop(),out.filter(l=>l[1]-l[0]>=0.5).map(l=>`${(l[0]-t0).toFixed(1)}: ${(l[1]-l[0]).toFixed(1)} s at ${l[2]},${l[3]}`).join(' | '));
let s='';for(let k=t0;k<a[a.length-1][0];k+=1){const r=a.find(q=>q[0]>=k);s+=`${(k-t0).toFixed(0)}:${r[1].toFixed(1)},${r[2].toFixed(1)} `}if(process.argv[3])console.log(s)
