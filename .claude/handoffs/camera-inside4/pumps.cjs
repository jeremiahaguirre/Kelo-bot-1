// pumps.cjs <dir>...: per vehicle the pumps (as drive.cjs counts them) with their times
const fs=require('fs');for(const d of process.argv.slice(2))for(const r of JSON.parse(fs.readFileSync(d+'/rig.json'))){const L=r.log||[];let hi=null,lo,dir=0,at=0,out=[];
for(const q of L){const v=Math.log(q.d);if(hi===null){hi=lo=v;at=q.t;continue}if(v>hi)hi=v;if(v<lo)lo=v;if(dir>=0&&v<hi-0.22){if(dir>0&&q.t-at<4)out.push(q);dir=-1;at=q.t;hi=lo=v}else if(dir<=0&&v>lo+0.22){if(dir<0&&q.t-at<4)out.push(q);dir=1;at=q.t;hi=lo=v}}
console.log(d.split('/').pop(),r.name.slice(0,28),'from',L[0]&&L[0].t,out.map(q=>q.t+'s d'+q.d+(q.cab?' cab':'')+' at '+q.at).join(' ; ')||'none')}
