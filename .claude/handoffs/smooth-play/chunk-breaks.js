(async()=>{const out={dirty:{},drop:0,built:0,draws:{},ms:{},who:{}};const nm=o=>{let n='';for(let a=0;o&&a<5;a++,o=o.parent)n+='/'+(o.name||o.type);return n+''};
const D=chunkDirty,B=chunkJobDrop,X=chunkDropProxy;let at=0;const F=chunkFrame;
let place=null;const P=chunkPlace;chunkPlace=(e,c)=>{const w=place;place=[e,c];try{return P(e,c);}finally{place=w;}};
chunkDirty=c=>{const k=c.key||(c.cx+','+c.cz);if(c.proxy){out.dirty[k]=(out.dirty[k]||0)+1;let n;if(place)n=(place[1]?'came ':'left ')+nm(place[0].obj)+' ud '+Object.keys(place[0].obj.userData).join();else{const e=chunkEntries[chunkCheckAt-1];const L=[];if(e&&e.chunk===c)e.obj.traverse(m=>{const l=m.layers;if(l&&l.chunk===c&&l.gen===c.gen){if(l.busyAt>=at-1)L.push('changed '+nm(m));else if(!m.visible)L.push('unseen '+nm(m));else if(m.parent&&!m.parent.visible)L.push('unseen parent '+nm(m));}});n=e?'check '+nm(e.obj)+' merged '+e.merged+' '+e.mergedGen+' '+c.gen+': '+L.slice(0,3).join(' ; ')+' n'+L.length:'?';}out.who[k+' f'+__fr+' '+n]=1;}return D(c);};let __fr=0;
chunkJobDrop=()=>{if(chunkJob)out.drop++;return B();};
const w=function(now){at=now;__fr++;const j=chunkJob;F(now);if(j&&!chunkJob)out.built++;};keloFrameHooks.forEach(h=>{if(h.fn===F)h.fn=w;});
for(let q=0;q<8;q++){const r=await __frames(300,1000/60);r.forEach(v=>{const b=Math.floor(v[2]/100)*100;out.draws[b]=(out.draws[b]||0)+1;out.ms[b]=(out.ms[b]||0)+v[0];});}
for(const b in out.ms)out.ms[b]=+(out.ms[b]/out.draws[b]).toFixed(1);out.who=Object.entries(out.who).sort((a,b)=>b[1]-a[1]).slice(0,40);return out;})()
