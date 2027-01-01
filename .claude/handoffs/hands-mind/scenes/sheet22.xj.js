// Pictures for a sheet: KNOWN=<list> XJ=<this> node scripts/all-jobs.cjs --looks 1 --only '^sh:' --group 1. sh:<name>: the job of SHOTS, and under the card named, so many seconds in, 1280 x 960
// (what the game's own camera had made see-through is solid again in them, exposure 1.3 times the game's)
// (CARD: only that card; BRIGHT: times the game's exposure; NEAR=1, CAMS='[[angle,up,distance],...]': more places to look from; LOOSE=1: one of head and hands may be hidden)
// (GLASS=1: the level gauge from close by too)
// from round his hands, every angle that nothing but he and his work stands in the way of (a ray from the camera to his head and to each hand)
const J = { ...JSON.parse(require('fs').readFileSync(process.env.KNOWN)), 'x:press': { run: "runGarageHallVisit({ stops: [{ floor: 1, key: 'press', stand: null, act: async ctx => { await garagePressWork(ctx, ctx.model.userData); return true; } }] })" } };
const SHOTS = {
  press: ['x:press', '^Pressing', [0.7, 1.5, 2.3]],
  glass: ['machine:glassstudio', '^(\\[.*\\] )?(Shaping at the bench|Flattening the base|Blowing the first)', [2, 3, 5]],
  haas: ['machine:haasvs1', '^(\\[.*\\] )?(Tool change|Clamping the stock|Measuring it)', [1, 4, 5.5, 7, 8.5, 10, 12]],
  oil: ['garage:oil pickup', 'drain plug|old filter|New filter', [3, 7]],
  laser: ['machine:laser', '.', [2, 4, 8]],
  rack: ['machine:woodshop', '[Dd]ry|rack|oil', [2, 5, 9]],
  // (sheet 23)
  // (hands-sheet-25: KNOWN from scenes/hyd-end.xj.js)
  gkx: ['he:kx', '^(\\[.*\\] )?(Reading the sight glass|The filler cap|The nozzle into)', [1, 3, 5, 7, 9, 12, 15]],
  gdozer: ['he:dozer', '^(\\[.*\\] )?(Reading the sight glass|The filler cap|The nozzle into)', [1, 3, 5, 7, 9, 12, 15]],
  ggrader: ['he:grader', '^(\\[.*\\] )?(Reading the sight glass|The filler cap|The nozzle into)', [1, 3, 5, 7, 9, 12, 15]],
  gwrecker: ['he:wrecker', '^(\\[.*\\] )?(Reading the sight glass|The filler cap|The nozzle into)', [1, 3, 5, 7, 9, 12, 15]],
  gtruck: ['he:truck', '^(\\[.*\\] )?(Reading the sight glass|The filler cap|The nozzle into)', [1, 3, 5, 7, 9, 12, 15]],
  tank: ['garage:hydraulics dump truck', '^(\\[.*\\] )?(Reading the sight glass|The filler cap|The nozzle into|Refilling|New filter on|The fitting together)', [1, 3, 6, 8, 11, 14]],
  kx: ['garage:hydraulics excavator', 'drain plug|leaking fitting|A smear of fresh|together again', [3, 6, 9]],
  up: ['garage:oil pickup', 'New filter on|A smear of fresh|drain plug', [3, 6, 9]],
  router: ['machine:avid60120', '^(Clamping|Undoing)', [0.2, 0.8, 1.5, 4, 8, 12, 16, 20, 24, 28, 32, 36]]
};
const run = (r, card, at) => `(async()=>{window.__looks=[];const V=()=>new THREE.Vector3(),ray=new THREE.Raycaster(),cam=new THREE.PerspectiveCamera(36,4/3,0.05,900),re=new RegExp(${JSON.stringify(card)}),AT=${JSON.stringify(at)};ray.layers.mask=-1;let c0='',since=0,i=0,n=0;const seen={};
const mine=o=>{for(let p=o;p;p=p.parent)if(p===keloGroup||p===carriedObject||p===keloHeldTool.obj||p.userData&&(p.userData.inHands||p.userData.glassTool))return true;return false;},shown=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
const go=window.__clock.go;window.__clock.go=async ms=>{await go(ms);const now=window.__clock.now,c=String(state.moodTitle||'-').replace(/ \\xb7 .*$/,'').slice(0,70);if(c!==c0){c0=c;since=now;i=0;}if(n>110||i>=AT.length||now-since<AT[i]*1000||!re.test(c)||!keloGroup.visible||state.riding)return;const sec=AT[i++];if((seen[c+sec]=(seen[c+sec]||0)+1)>1)return;
const faded=typeof fcamFades!=='undefined'?[...fcamFades].filter(([o,f])=>f&&f.own).map(([o,f])=>{const m=o.material;o.material=f.own;return[o,m];}):[],ex=renderer.toneMappingExposure;renderer.toneMappingExposure=ex*${process.env.BRIGHT || 1.3};scene.updateMatrixWorld(true);const H=[keloLeftHand,keloRightHand].map(h=>h.localToWorld(V().set(0,-KELO_PALM,0))),hd=keloHead.localToWorld(V().set(0,0.42,0)),m=H[0].clone().add(H[1]).multiplyScalar(0.25).addScaledVector(hd,0.5);let got=0;
for(const [a,up,D] of [...${process.env.CAMS || '[]'},...(${process.env.NEAR ? 1 : 0}?[[1.9,0.3,2.3],[2.3,0.3,2.3],[2.3,0.8,2.6],[2.7,0.5,2.6],[1.2,0.3,2.3],[-1.9,0.3,2.3],[-2.3,0.5,2.3],[-2.7,0.5,2.6]]:[]),[0.9,0.5,3.6],[-0.9,0.5,3.6],[1.5,0.4,3.6],[-1.5,0.4,3.6],[0.45,0.7,3.6],[-0.45,0.7,3.6],[2.1,0.6,3.6],[-2.1,0.6,3.6],[0.9,0.2,2.6],[-0.9,0.2,2.6]]){if(got>${process.env.CAMS ? 15 : 5})break;const y=keloGroup.rotation.y+a;cam.position.set(m.x+Math.sin(y)*D,m.y+up*D*0.5,m.z+Math.cos(y)*D);
let ok=true,miss=0;for(const t of [hd,H[0],H[1]]){const d=t.clone().sub(cam.position),L=d.length();ray.set(cam.position,d.normalize());ray.near=0.02;ray.far=L-0.3;ray.camera=cam;const L0=[];scene.traverse(o=>{if(o.isMesh&&o.name!=='far'&&!o.isInstancedMesh&&!mine(o)&&shown(o)&&o.geometry.attributes.position){const q=Array.isArray(o.material)?o.material[0]:o.material;if(q&&q.colorWrite!==false&&!(q.transparent&&q.opacity<0.5))L0.push(o);}});if(ray.intersectObjects(L0,false).length&&++miss>${process.env.LOOSE ? 1 : 0}){ok=false;break;}}
if(!ok)continue;got++;n++;cam.lookAt(m.x,m.y,m.z);cam.updateMatrixWorld(true);renderer.setPixelRatio(1);renderer.setSize(1280,960,false);if(renderer.shadowMap)renderer.shadowMap.needsUpdate=true;renderer.setRenderTarget(null);renderer.render(scene,cam);window.__looks.push([c+' '+sec+' s, '+a,renderer.domElement.toDataURL('image/jpeg',0.92)]);}if(${process.env.GLASS ? 1 : 0}&&typeof hydAt==='function'&&typeof oilJob!=='undefined'&&oilJob&&oilJob.hyd){const g=hydAt(oilJob.v,'hydglass'),o=hydAt(oilJob.v,'hydout');if(g){const n=o?o.sub(g).normalize():V().set(-1,0,0);cam.position.copy(g).addScaledVector(n,0.62);cam.position.x+=n.z*0.16;cam.position.z-=n.x*0.16;cam.position.y+=0.06;cam.lookAt(g);cam.updateMatrixWorld(true);renderer.setSize(1280,960,false);renderer.render(scene,cam);window.__looks.push([c+' '+sec+' s, GLASS',renderer.domElement.toDataURL('image/jpeg',0.92)]);}}for(const [o,m] of faded)o.material=m;renderer.toneMappingExposure=ex;};
return String(await (${r})).slice(0,80);})()`;
module.exports = Object.fromEntries(Object.entries(SHOTS).map(([k, [j, c, at]]) => ['sh:' + k, { ...J[j], run: run(J[j].run, process.env.CARD || c, at) }]));
