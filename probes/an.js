const L=require(process.argv[2]);
const ph={}; L.forEach(r=>{ph[r.ph]=(ph[r.ph]||0)+1});console.log("phases",JSON.stringify(ph));
for(const P of ["approach","ride","away"]){const R=L.filter(r=>r.ph===P);if(!R.length)continue;
const mv=R.filter(r=>r.v>0.5);
console.log(P,"samples",R.length,"route",(R[0].len/1.6).toFixed(0)+" m","max v",Math.max(...R.map(r=>r.v)),"m/s; max accel",Math.max(...R.map(r=>r.a)),"; max decel",-Math.min(...R.map(r=>r.a)),"m/s²; max |yaw - path tangent|",Math.max(...mv.filter(r=>r.yawTan!=null).map(r=>Math.abs(r.yawTan))).toFixed(3),"rad; max |yaw - sample chord|",Math.max(...mv.filter(r=>r.yawErr!==null).map(r=>Math.abs(r.yawErr))).toFixed(3));}
let stopped=false;for(const r of L){if(r.v===0&&!stopped){stopped=true;console.log("STOP",r.ph,"t",r.t,"centre",r.centre_m,"m, kerb gap",r.kerbGap_m,"m, light",r.light?`red=${r.light.red} held=${r.light.hold} front-to-stop-line=${r.light.line_m} m`:"none ahead");}if(r.v>0)stopped=false;}
// each crossing: state when the car front reached the stop line
let prev=null;for(const r of L){if(!r.light){prev=null;continue;} if(prev&&prev.light.line_m>0&&r.light.line_m<=0) console.log("AT LINE",r.ph,"t",r.t,"v",r.v,"red",r.light.red,"held",r.light.hold); if(prev&&r.light.line_m>prev.light.line_m+5) console.log("ENTERED",prev.ph,"t",prev.t,"v",prev.v,"light red=",prev.light.red,"(line",prev.light.line_m,")"); prev=r;}
