import sys,json,urllib.request as u,math,os
# pic.py port outdir hours name[,name] : pictures from the kept-open game (la-penthouse/up.sh). A view: camera, aim in the helicopter's own metres (nose +x, up y, its right +z), width
port,out,hrs,names=sys.argv[1:5]
HX,HY,HZ=225.68,69.724,-103.94
# AT=x,y,z,yaw: it hangs there in the air (gear up, rotor turning), the views go with it
AT=[float(v) for v in os.environ['AT'].split(',')] if os.environ.get('AT') else None
if AT: HX,HY,HZ=AT[:3]; cs,sn=math.cos(AT[3]),math.sin(AT[3]); L=lambda p:(HX+1.6*(p[0]*cs+p[2]*sn),HY+1.6*p[1],HZ+1.6*(-p[0]*sn+p[2]*cs))
else: L=lambda p:(HX-1.6*p[0],HY+1.6*p[1],HZ-1.6*p[2])
# (draw: the big view's own camera, worked out from the drawing: nose, wheels, hub, fan, fin)
V={'in0':((4.2,3.45,-1.0),(-.5,3.28,-.75),17),'in1':((2.2,3.75,-3.4),(-.6,3.25,-.75),20),'in2':((-.5,3.4,-5.5),(-.6,3.25,-.75),20),'in3':((.9,5.0,-2.3),(-.55,3.25,-.75),30),'swap':((41,9,-35),(0,2.4,0),18),'weave2':((2.9,.75,-2.3),(1.6,.62,-1.3),30),'words':((-1.0,2.6,-3.6),(-1.5,2.4,-1.0),44),'lens':((6.6,1.9,-2.6),(4.35,1.55,-.85),22),'legs':((-.2,.55,-4.2),(-1.85,.55,-1.3),26),'below':((3.0,1.0,-4.6),(0.6,4.4,-2.2),44),'weave':((5.2,1.75,-1.5),(4.55,1.35,-.35),40),'mouth':((2.4,3.75,-2.2),(-.45,3.27,-.78),18),'pipe':((-4.6,3.9,-2.4),(-2.5,3.2,-.7),26),'chair':((1.05,1.95,.1),(-.35,1.55,-.68),40),'doorcut':((2.2,2.6,-11.8),(.3,1.9,0),30),'cut1':((8.6,3.0,-8.2),(.4,2.2,0),50),'cut2':((-7.4,2.2,-9.2),(-.6,2.0,0),50),'doorin':((.9,1.9,.75),(.55,1.95,-1.2),78),'doorup':((.6,1.9,.3),(-.3,2.75,-.9),52),'doorfoot':((.9,1.9,.2),(.6,.95,-1.15),58),'follow':((-20.777959096900517, 7.0276166700596505, -3.1917563735008705),(-1.0, 2.125, 0),50),'his':((-.42,2.02,-.60),(1.6,1.55,-.95),74),'gear':((7.6,.75,-2.6),(4.3,.45,0),34),'bay':((5.9,.22,-1.5),(4.1,.75,0),52),'lamps':((8.4,2.0,-4.2),(4.3,1.4,-.8),26),'sill':((6.2,1.2,-5.2),(2.6,.6,-1.2),36),'wedge':((1.4,1.3,-6.2),(-1.6,.8,-1.2),36),'engine':((2.6,4.6,-5.6),(-1.2,3.3,-.5),34),'exhaust':((-5.4,4.0,-3.4),(-2.2,3.2,-.4),36),'nose2':((9.8,1.9,-4.2),(5.0,1.1,0),30),'other':((15.73,2.60,12.30),(.25,1.98,-.36),25.1),'city':((-13.5,2.9,-14.5),(-.8,2.1,0),27),'cityfar':((-2.5,3.4,-21),(-1.2,2.3,0),27),'draw':((15.7303,2.6016,-12.2960),(.2547,1.9807,.3579),25.1),'fit':((19.4,3.7,-19.7),(0,2.7,.14),20.5),'fit2':((12.2,3.6,-11.2),(.15,2.45,0),33),'door':((3.4,2.5,-6.6),(.4,1.75,0),40),'big':((12.5,4.3,-9.0),(.8,2.15,0),35),'side':((-1.9,2.5,-36),(-1.9,2.45,0),26),'cabinall':((4.9,1.80,0),(-1,1.80,0),42),'side2':((-1.9,2.5,-36),(-1.9,2.45,0),16),'hub':((4.4,4.0,-4.6),(0,4.2,0),34),'tail':((-2.5,3.2,-11),(-6.8,2.4,0),42),'cabin':((2.40,2.16,0),(-1,1.50,0),74),'fwd':((-.55,2.15,0),(3,1.65,0),66),'cock':((2.25,2.35,0),(4.0,1.45,0),74),
 'step':((3.6,1.9,-5.2),(.7,1.1,-.6),42),'nose':((10,2.6,-5),(4,1.5,0),34),'rear':((-14,4.2,-9),(-3,2.2,0),38),'top':((8,14,-9),(-1,1,0),46),'under':((5,.25,-5),(0,1.0,0),50),'eyes':((-.2,2.15,-.67),(.2,2.1,-3),80),'seat':((1.6,2.3,.75),(-.3,1.6,-.7),50),'fan':((-9.6,3.4,-5.5),(-8.6,2.6,0),40)}
X={'street':((184,3,2),(224,60,-100),50),'plaza':((150,3,-10),(222,62,-100),40),'terrace':((188.5,53.8,-82.5),(224,71,-103),58),'deck':((228,66.8,-75),(225,71.5,-104),52),'far':((90,75,10),(225,68,-104),24),'beach':((-262,3,75),(222,60,-100),14)}
# (from the air, looking along a tour: where, which way)
for n,(x,y,z,ax,az) in {'a1':(150,115,-160,-1,.1),'a2':(-60,115,-150,-1,.2),'a3':(-250,95,-90,-.6,1),'a4':(-330,90,60,0,1),'a5':(-250,95,220,1,.1),'a6':(0,95,230,1,-.3),'a7':(180,100,140,.5,-1),'a8':(280,110,20,-.3,-1),'a9':(100,125,-250,-1,-.3),'a10':(-150,125,-230,-.3,1)}.items(): X[n]=((x,y,z),(x+ax*100,y-22,z+az*100),60)
q=lambda d:u.urlopen(u.Request(f'http://localhost:{port}',json.dumps(d).encode()),timeout=300).read().decode().strip()
q({"eval":"controls.maxPolarAngle=Math.PI;controls.minDistance=0;controls.maxDistance=1e6;camera.near=%s;camera.updateProjectionMatrix();1"%(os.environ.get('NEAR') or .1)})
if AT: print(q({"eval":"(()=>{const H=laWorld.heli;Object.assign(H.at,{x:%f,y:%f,z:%f,yaw:%f});Object.assign(H,{flying:true,gear:0,rpm:1,door:0,tied:0});laHeliPose(H);return 1})()"%tuple(AT)}))
for a in sys.argv[5:]: print(q({"eval":a}))
vs=[]
for n in names.split(','):
    if n in X: a,b,f=X[n]
    else: a,b,f=V[n]; a,b=L(a),L(b)
    d=math.dist(a,b); k=30/d; vs.append([n,*a,*[p+(r-p)*k for p,r in zip(a,b)],f])
print(q({"views":vs,"hours":[float(h) if '.' in h else int(h) for h in hrs.split(',')],"out":os.path.abspath(out)})[:300])
