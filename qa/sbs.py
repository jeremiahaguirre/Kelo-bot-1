import sys, json
from PIL import Image, ImageDraw
D='/tmp/claude-0/-home-user-Kelo-bot-1/06ca9d33-646a-5dad-8e57-1614bb0a2557/scratchpad'
a101=Image.open(D+'/design/la-hollywood-storefront-elevations-A101.jpg').convert('RGB')
crops={'sunsetThreads':(140,30,612,700),'brightByte':(605,30,1048,700),'casaLuz':(1028,30,1505,700),'starLane':(1490,30,1925,700)}
sizes=json.load(open(D+'/qa/shots/elev-sizes.json'))
tag=sys.argv[1] if len(sys.argv)>1 else 'v1'
for k,c in crops.items():
    L=a101.crop(c); R=Image.open(D+f'/qa/shots/elev-{k}.png').convert('RGB')
    h=720; L=L.resize((int(L.width*h/L.height),h)); R=R.resize((int(R.width*h/R.height),h))
    out=Image.new('RGB',(L.width+R.width+30,h+60),'white'); out.paste(L,(0,60)); out.paste(R,(L.width+30,60))
    d=ImageDraw.Draw(out); m=sizes[k]
    d.text((10,10),f'{k}: sheet A-101 (left) | render, orthographic front elevation (right). Kelo-1 left of the door, a person right of it, a car for scale.',fill='black')
    d.text((10,30),f"measured facade {m['width']} m wide x {m['height']} m high (incl. roof/fins), {m['depth']} m deep; lot {m['lotW']} x {m['lotD']} m",fill='black')
    out.save(D+f'/qa/shots/sbs-{tag}-{k}.png')
print('ok')
