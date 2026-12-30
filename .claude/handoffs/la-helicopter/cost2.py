# cost2.py <port> <places,> [rounds=16] ["js run before"]: what the helicopter costs a frame, by the processor time (/proc) of the browser's own processes and not by the clock:
# on a shared machine the clock scatters by 10 %. With it, without it, in turn (A B B A), three frames each; the median of the pairs' ratios, and in brackets where that median lies nine times in ten (drawn again from the pairs).
# VAR="js that gives back a function that undoes it": against that, instead of against the helicopter away
import os,random,sys,json,glob,time,urllib.request as u
port,places=sys.argv[1:3]; R=int(sys.argv[3]) if len(sys.argv)>3 else 16
def ev(js): return u.urlopen(u.Request('http://localhost:'+port,json.dumps({"eval":js}).encode()),timeout=280).read().decode().split(' errors')[0]
def cpu():
    s=0
    for f in glob.glob('/proc/[0-9]*/stat'):
        try: q=open(f).read()
        except OSError: continue
        if '(headless_shell)' in q or '(chrome' in q: a=q.rsplit(')',1)[1].split(); s+=int(a[11])+int(a[12])
    return s
VAR=os.environ.get('VAR') or '(()=>{H.g.visible=H.rings.visible=false;return()=>{H.g.visible=H.rings.visible=true}})()'
V={'street':[230,3.2,30,224,58,-100],'beach':[-262,3,75,222,60,-100],'pad':[210,77,-90,226,72.5,-104],'near':[224,75,-92,226,73,-104],'door':[222,73.2,-96.5,226,73,-104]}
if len(sys.argv)>4: print(ev(sys.argv[4])[:300])
for n in places.split(','):
    v=V[n]; ev('(async()=>{const o=LA_ORIGIN;window.__cut({cam:[%f+o.x,%f,%f+o.z],look:[%f+o.x,%f,%f+o.z],f:50});await new Promise(r=>setTimeout(r,1500));window.__fr=(on,k)=>{const H=laWorld.heli,gl=renderer.getContext(),px=new Uint8Array(4);const U=on?null:(VAR);renderer.info.autoReset=false;let t;for(let i=0;i<k;i++){renderer.info.reset();window.__rw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)}t=renderer.info.render.calls+" "+renderer.info.render.triangles;renderer.info.autoReset=true;if(U)U();return t};__fr(1,2);__fr(0,2);return 1})()'.replace('VAR',VAR)%tuple(v))
    T={1:[],0:[]}; I={}
    for k in range(R):
        for on in ((1,0,0,1) if k%2==0 else (0,1,1,0)): a=cpu(); I[on]=ev('__fr(%d,3)'%on); T[on].append((cpu()-a)*10/3)
    r=sorted((T[1][i]+T[1][i+1])/(T[0][i]+T[0][i+1])*100-100 for i in range(0,2*R,2)); q=len(r)
    m=lambda a:sorted(a)[len(a)//2]
    B=sorted(m([random.choice(r) for _ in r]) for _ in range(2000)); print(f'{n}: {m(r):+.1f} % ({B[100]:+.1f} to {B[1900]:+.1f}), {m(T[1]):.0f} / {m(T[0]):.0f} ms, draws and triangles {I[1]} / {I[0]}'.replace('"',''),flush=True)
