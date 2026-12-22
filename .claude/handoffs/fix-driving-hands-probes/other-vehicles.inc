if(typeof manCornerLast==='undefined')window.manCornerLast={};
const ends={hall:{x:104.7,z:-110.2,rotY:-1.53}};
const st=[[20,-140,1.57],[60,-104,1.57],[62,-90,3.1],[40,-106,1.57],[68,-140,0.1],[75,-19,0],[84,2.6,-1.6],[118,-16,-1]];const rows=[];
for(const nm of NAMES){const v=await REG(nm);await sleep(900);const o={n:0,ok:0,s:0,town:0,deep:0,fail:[]};for(const o2 of state.vehicles)if(o2!==v){o2.x=-300;o2.z=-300;}renderVehicles3D();await sleep(300);
 const B0=real();for(const [x,z,h] of st)for(const k in ends){if(real()-B0>LIM)break;const e=ends[k];if(Math.hypot(e.x-x,e.z-z)<25)continue;const r=fast(v,{x,z,h},e,260);o.n++;o.s+=r.s;o.town+=r.town;o.deep=Math.max(o.deep,r.deep);const ok=!r.gave&&r.off<4;if(ok)o.ok++;else o.fail.push([x,z].join()+'>'+k+':'+(r.gave||'short')+'@'+r.end.slice(0,2).join());await sleep(0);}
 log(nm,o.ok+' of '+o.n,'avg s',R(o.s/Math.max(1,o.ok),0),'town',o.town,'deep',o.deep,o.fail.slice(0,7).join('  '));}
