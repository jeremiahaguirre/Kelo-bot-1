// async top-level functions of the game named in no entry's text (all-jobs-list.cjs), and called by no other function that is (one step): candidates, by file
const fs=require('fs'),L=fs.readFileSync(process.argv[2]+'/scripts/all-jobs-list.cjs','utf8'),D=process.argv[2]+'/js/';
const src={};for(const f of fs.readdirSync(D))if(f.endsWith('.js'))src[f]=fs.readFileSync(D+f,'utf8');
const fn=Object.create(null);for(const f in src){const t=src[f],m=[...t.matchAll(/^(?:async )?function (\w+)\(/gm)];m.forEach((q,i)=>{fn[q[1]]={f,async:q[0].startsWith('async'),body:t.slice(q.index,i+1<m.length?m[i+1].index:t.length)}});}
// reach: from every function named in the list, along calls
const reach=new Set(),q=[];for(const n in fn)if(new RegExp('\\b'+n+'\\b').test(L)){reach.add(n);q.push(n)}
const stop=/^(decideNextAction|runAutonomousLifeTick|keloAsk|chat|sayToVisitor|doWhenFree|animate|respond)/;
while(q.length){const n=q.pop();if(stop.test(n))continue;for(const w of new Set(fn[n].body.match(/\b[a-zA-Z_]\w+\b/g)||[]))if(fn[w]&&!reach.has(w)){reach.add(w);q.push(w)}}
const by={};let k=0;for(const n in fn)if(fn[n].async&&!reach.has(n)){(by[fn[n].f]=by[fn[n].f]||[]).push(n);k++}
console.log('async functions',Object.values(fn).filter(v=>v.async).length,'reached from the list',Object.keys(fn).filter(n=>fn[n].async&&reach.has(n)).length,'not',k);for(const f in by)console.log(f+': '+by[f].join(' '));
