// node spells.cjs <out dir> <kinds> : seconds by kind and card
const fs=require('fs'),[d,k='back,hands,head,full,near']=process.argv.slice(2),s=JSON.parse(fs.readFileSync(d+'/sight.json'));const {spells,by,goneBy,...r}=s;console.log(JSON.stringify(r));
for(const K of k.split(',')){const m={};for(const q of spells.filter(q=>q.k===K)){const c=q.card||'?';(m[c]=m[c]||[0,[]])[0]+=q.to-q.from;m[c][1].push(q.from.toFixed(0)+'+'+(q.to-q.from).toFixed(0));}
console.log('--',K);Object.entries(m).sort((a,b)=>b[1][0]-a[1][0]).slice(0,14).forEach(([c,[t,l]])=>console.log(t.toFixed(1).padStart(6),c.slice(0,50),'|',l.slice(0,8).join(' ')))}

const R=/In a Kuber|Ferris wheel|arousel|oller|Sitting in|train|Train/;let w=0,l=0;const W={};for(const q of spells.filter(q=>q.k==='hands'||q.k==='back')){const t=q.to-q.from;if(R.test(q.card))l+=t;else{w+=t;W[q.card]=(W[q.card]||0)+t}}console.log('hands hidden (spells over 0.7 s): as a passenger or sitting with empty hands',l.toFixed(1),', at work or on his feet',w.toFixed(1),Object.entries(W).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,v])=>k.slice(0,40)+' '+v.toFixed(1)).join('; '));
