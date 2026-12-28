const fs=require('fs'),p='/home/user/Kelo-bot-1/js/kelo-cab.js';let s=fs.readFileSync(p,'utf8');
const f=o=>'{ '+Object.entries(o).filter(e=>e[1]!==undefined&&e[1]!==null).map(([k,v])=>k+': '+(Array.isArray(v)?'['+v.map(x=>+x.toFixed(3)).join(', ')+']':typeof v==='string'?"'"+v+"'":v)).join(', ')+' }';
const log=[];for(const c of process.argv.slice(2)){const b=JSON.parse(fs.readFileSync('/tmp/claude-0/s/631783120724/scratchpad/o/ev/'+c+'.best.json'))[0],line='  '+c+': ['+b.ins.map(f).join(', ')+']',a=s.indexOf('const KELO_CAB_IN = {'),e=s.indexOf('\n};',a),i=s.indexOf('\n  '+c+': [',a);
 if(i>0&&i<e){const j=s.indexOf('\n',i+1);s=s.slice(0,i+1)+line+(s[j-1]===','?',':'')+s.slice(j)}else s=s.slice(0,e)+',\n'+line+s.slice(e);
 for(const [k,n] of [['ball','KELO_STEP_BALL'],['aside','KELO_STEP_ASIDE']])if(b[k]!==undefined){const x=s.indexOf('const '+n+' = {'),y=s.indexOf('}',x);let t=s.slice(x,y);t=new RegExp('\\b'+c+': ').test(t)?t.replace(new RegExp('\\b'+c+': -?[\\d.]+'),c+': '+b[k]):t.trimEnd()+', '+c+': '+b[k]+' ';s=s.slice(0,x)+t+s.slice(y);log.push(c+' '+k+' '+b[k])}}
fs.writeFileSync(p,s);console.log(log.join('; '));
