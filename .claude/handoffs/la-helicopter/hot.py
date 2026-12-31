# hot.py port: the helicopter's js and models as they lie on disk now, into the open game
import sys,json,re,shutil,glob,time,urllib.request as u
for f in glob.glob('assets/models/la-helicopter/*.*'): shutil.copy(f,'_site/'+f)
s=open('js/laheli.js').read(); names=re.findall(r'^function (\w+)',s,re.M)+['laHeliEase']
js='(async()=>{try{const W=laWorld,o=W.heli,OLD=LA_HELI,OPAD=LA_HELI_PAD,fy=o.home.y-laM(OPAD.y);o.g.removeFromParent();o.rings.removeFromParent();W.heli=null;for(let i=W.ticks.length;i--;)if(/laHeliTick/.test(W.ticks[i]))W.ticks.splice(i,1);W.nightMats=W.nightMats.filter(q=>!q.mat.userData||q.mat.userData.finish!=="heli"||0);const R=await(async()=>{const laOnReady=undefined;'+s.replace("K.dir + f + '.glb'","K.dir + f + '.glb?'+Date.now()").replace("'skin.webp'","'skin.webp?%d'"%time.time())+'\nawait laHeliKitLoad();if(!LA_HELI_KIT.parts)return "no kit";Object.assign(OLD,LA_HELI);Object.assign(window,{'+','.join(names)+'});laHeliBuild(W,fy);return "ok"})();return R}catch(e){return String(e.stack)}})()'
print(u.urlopen(u.Request('http://localhost:'+sys.argv[1],json.dumps({"eval":js}).encode()),timeout=120).read().decode()[:600])
