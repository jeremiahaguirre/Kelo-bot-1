# cost3.py <port> <place> <rounds> name="js that hides something and gives back what undoes it" ... : what each part of the helicopter costs in one place, by the browser's processor time as in cost2.py.
# Every variant is measured between two of the whole machine; SEC: how long at most (80 s); the median of what the frame saves without it, in % of a frame, in brackets where that median lies nine times in ten
import os,sys,json,random,time; from importlib.machinery import SourceFileLoader as L
port,place,R=sys.argv[1],sys.argv[2],int(sys.argv[3]); T=[a.split('=',1) for a in sys.argv[4:]]; me=os.path.dirname(os.path.abspath(__file__))
src=open(me+'/cost2.py').read().split('VAR=os')[0]; sys.argv=[sys.argv[0],port,place]; exec(src)
V={'flight':[88.3,115.2,-45.3,60,107.4,-60],'cabin':[221.84,73.18,-103.94,227.28,72.12,-103.94],'pad':[210,77,-90,226,72.5,-104],'near':[224,75,-92,226,73,-104]}
PUT='(()=>{const H=laWorld.heli,a=%d;Object.assign(H.at,a?{x:60,y:104,z:-60,yaw:2.6}:{...H.home,pitch:0,roll:0});Object.assign(H,{flying:!!a,gear:a?0:1,rpm:a,tied:a?0:1,moved:true});laHeliPose(H);return 1})()'
ev(PUT%(place=='flight'))
ev('(async()=>{const o=LA_ORIGIN,H=laWorld.heli;window.__cut({cam:[%f+o.x,%f,%f+o.z],look:[%f+o.x,%f,%f+o.z],f:50});await new Promise(r=>setTimeout(r,1500));window.all=[];H.g.traverse(q=>{if(q.isMesh)all.push(q)});H.rings.traverse(q=>{if(q.isMesh)all.push(q)});window.isIn=q=>!!H.cabin.getObjectById(q.id)||/door_in/.test(q.name+q.parent.name);window.hide=f=>{const L=all.filter(q=>q.visible&&f(q));L.forEach(q=>q.visible=false);return()=>L.forEach(q=>q.visible=true)};window.noCast=f=>{const L=all.filter(q=>q.castShadow&&f(q));L.forEach(q=>q.castShadow=false);return()=>L.forEach(q=>q.castShadow=true)};window.swap=(f,m)=>{const L=all.filter(f),o=L.map(q=>q.material);L.forEach(q=>q.material=m);return()=>L.forEach((q,i)=>q.material=o[i])};'%tuple(V[place])+
 'window.__v={'+','.join('%s:()=>(%s)'%(json.dumps(n),j) for n,j in T)+'};window.__fv=(n,k)=>{const gl=renderer.getContext(),px=new Uint8Array(4),U=n&&window.__v[n]();renderer.info.autoReset=false;for(let i=0;i<k;i++){renderer.info.reset();window.__rw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)}const t=renderer.info.render.calls+" "+renderer.info.render.triangles;renderer.info.autoReset=true;if(U)U();return t};for(const n in window.__v)__fv(n,2);__fv("",2);return 1})()')
W={n:[] for n,_ in T}; I={}; F=3; whole=[]
def one(n): a=cpu(); I[n]=ev('__fv(%s,%d)'%(json.dumps(n),F)); return (cpu()-a)*10/F
t0=time.time(); r=0
while r<R and time.time()-t0<float(os.environ.get('SEC') or 80):      # (one whole frame set for every two variants, forwards and backwards in turn)
    N=[n for n,_ in T]; N=N if r%2==0 else N[::-1]; r+=1; w=one(''); whole.append(w)
    for k in range(0,len(N),2):
        p=[(n,one(n)) for n in N[k:k+2]]; w2=one(''); whole.append(w2)
        for n,c in p: W[n].append(100-c/((w+w2)/2)*100)
        w=w2
m=lambda a:sorted(a)[len(a)//2]; print(f'{place}: whole {m(whole):.0f} ms, {I[""]}, {r} rounds')
for n,_ in T: B=sorted(m([random.choice(W[n]) for _ in W[n]]) for _ in range(1000)); print(f'  without {n}: {m(W[n]):+.1f} % ({B[50]:+.1f} to {B[950]:+.1f}), {I[n]}',flush=True)
