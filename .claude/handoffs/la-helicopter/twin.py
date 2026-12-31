# twin.py <port> <outdir> <hours> <view,view..>: does the culling (unseen.mjs), or what is joined or left out for speed, show? A second helicopter with EVERY triangle, every part by itself and full shadows stands in the same place in the same open game; each view is drawn with
# the one and with the other in the same moment and compared pixel by pixel. Prints how many pixels differ (over 6 of 255), the largest, where; keeps <view>_<hour>_{cut,all,diff}.jpg when more than MIN (40) do.
# Views of pic.py, or name:x,y,z:ax,ay,az:fov with ; between them. POSE='{"door":1,"gear":0}' stands both so; AT as in pic.py; SAME=1: the one against itself (what the picture itself scatters)
import sys,json,re,os,math,base64,urllib.request as u; from importlib.machinery import SourceFileLoader as L
port,out,hrs,names=sys.argv[1:5]; os.makedirs(out,exist_ok=True); me=os.path.dirname(os.path.abspath(__file__))
src=open(me+'/pic.py').read(); exec(src[src.index('HX,HY'):src.index('# AT=')]+src[src.index('AT=['):src.index("X={'street'")])
def ev(js): return json.loads(re.split(r' errors',u.urlopen(u.Request('http://localhost:'+port,json.dumps({"eval":js}).encode()),timeout=280).read().decode())[0])
s=open('js/laheli.js').read(); names_=re.findall(r'^function (\w+)',s,re.M)
FULL='''for(const k in LA_HELI_KIT.parts)LA_HELI_KIT.parts[k].traverse(o=>{const U=o.userData;if(!o.isMesh||U.hid===undefined&&U.drawn===undefined)return;const x=o.geometry.index,a=Array.from(x.array),n=U.near??x.count,d=U.drawn??x.count,h=U.hid??0;const I=[...a.slice(0,n),...a.slice(d,d+h),...a.slice(n,d),...a.slice(d+h)];o.geometry.setIndex(I);U.near=n+h;if(U.near>=I.length)delete U.near;delete U.drawn;delete U.hid;U.seen=U.near??I.length;delete U.peek;});'''
print(ev('(async()=>{if(window.__twin)return "there";const W=laWorld,A=W.heli,fy=A.home.y-laM(LA_HELI_PAD.y);W.heli=null;const R=await(async()=>{const laOnReady=undefined;'+s+'\nawait laHeliKitLoad();'+FULL+'laHeliBuild(W,fy);return W.heli})();W.heli=A;for(const q of [R.g,R.rings])q.traverse(o=>{if(o.isMesh)o.onBeforeShadow=o.onAfterShadow=()=>{}});for(const k in R.rest)for(const q of Object.values(R.rest[k])){q.all.forEach(o=>o.visible=true);q.made.forEach(m=>m.removeFromParent())}R.rest=null;R.small=[];window.__twin=R;window.__sh=(a)=>{A.g.visible=A.rings.visible=a;R.g.visible=R.rings.visible=!a};__sh(true);return "built"})().catch(e=>String(e.stack))'))
P=json.loads(os.environ.get('POSE') or '{}'); st={'door':0,'gear':1,'rpm':0,'tied':1,'flying':False}
if AT: st.update(gear=0,rpm=1,tied=0,flying=True)
st.update(P); at=json.dumps(dict(zip('xyz',AT[:3]),yaw=AT[3])) if AT else '{...H.home,pitch:0,roll:0}'
ev('(()=>{for(const H of [laWorld.heli,__twin]){Object.assign(H.at,%s);Object.assign(H,%s,{moved:true});H.spin=.66;laHeliPose(H)}controls.maxPolarAngle=Math.PI;controls.minDistance=0;camera.near=.1;camera.updateProjectionMatrix();return 1})()'%(at,json.dumps(st)))
same=1 if os.environ.get('SAME') else 0; MIN=int(os.environ.get('MIN') or 40)
for h in hrs.split(','):
    if ev('(()=>{const n=window.__h!==%s;window.__h=%s;return n})()'%(h,h)): ev('new Promise(r=>setTimeout(()=>{__rw();r(1)},3500))')
    for n in names.split(';' if ':' in names else ','):
        if ':' in n: n,a,b,f=n.split(':'); a,b,f=[tuple(map(float,a.split(','))),tuple(map(float,b.split(','))),float(f)]
        else: a,b,f=V[n]
        a,b=L(a),L(b); r=ev('''(async()=>{const o=LA_ORIGIN,A=laWorld.heli,T=__twin;__cut({cam:[%f+o.x,%f,%f+o.z],look:[%f+o.x,%f,%f+o.z],f:%f});__sh(true);await new Promise(r=>setTimeout(r,900));
const c=document.createElement('canvas'),d=renderer.domElement;c.width=d.width;c.height=d.height;const x=c.getContext('2d',{willReadFrequently:true}),J=()=>c.toDataURL('image/jpeg',.9);const g=on=>{T.spin=A.spin;laHeliPose(T);laHeliPose(A);__sh(on);renderer.shadowMap.needsUpdate=true;__rw();__rw();x.drawImage(d,0,0);return x.getImageData(0,0,c.width,c.height)};
const p=g(true),j1=J(),q=g(%d===1),j2=J();__sh(true);let n=0,m=0,X=[1e9,1e9,0,0];const D=x.createImageData(c.width,c.height);for(let i=0;i<p.data.length;i+=4){const e=Math.max(Math.abs(p.data[i]-q.data[i]),Math.abs(p.data[i+1]-q.data[i+1]),Math.abs(p.data[i+2]-q.data[i+2]));D.data[i]=Math.min(255,e*4);D.data[i+1]=D.data[i+2]=p.data[i+1]*.25;D.data[i+3]=255;if(e>6){n++;m=Math.max(m,e);const k=i/4,a=k%%c.width,b=k/c.width|0;X=[Math.min(X[0],a),Math.min(X[1],b),Math.max(X[2],a),Math.max(X[3],b)]}}x.putImageData(D,0,0);return {n,m,X,fine:[String(A.fine),String(A.within),String(T.fine)],j:n>%d?[j1,j2,J()]:null}})()'''%(*a,*b,f,same,MIN))
        print(n,h,'differ',r['n'],'most',r['m'],'in',r['X'] if r['n'] else '-',r['fine'],flush=True)
        if r['j']:
            for t,j in zip(('cut','all','diff'),r['j']): open(f'{out}/{n}_{h}_{t}.jpg','wb').write(base64.b64decode(j.split(',')[1]))
