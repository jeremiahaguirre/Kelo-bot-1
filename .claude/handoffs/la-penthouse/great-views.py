# gv.py port outdir hours names : great room views
import sys
import os; here=os.path.dirname(os.path.abspath(__file__))
G=1.65
V={'draw_in':((1.0,2.6,20.6),(9.6,2.2,5.0),74),'libstair':((2.6,1.75,14.6),(13.6,2.5,8.6),68),'chim':((8.9,1.65,10.6),(4.0,2.2,1.0),70),'sofa':((3.2,1.5,9.6),(6.2,.5,5.0),55),'dine':((10.6,1.6,9.6),(13.0,1.0,3.4),62),'kitchen':((9.2,1.65,16.0),(14.4,1.1,19.6),62),'corner2':((9.4,1.7,13.4),(3.6,.7,18.4),68),'piano2':((4.3,1.6,6.2),(1.2,.9,2.6),58),'high':((9.5,5.4,9.8),(3,.6,6),72)}
s=open(here+'/views.py').read()
s=s.replace("X={'plaza'","V.update(%r)\nX={'plaza'"%V).replace("IN={","IN={%s,"%','.join(repr(n) for n in V))
port,out,hrs,names=sys.argv[1:5]
sys.argv=['views.py',port,'W',out,hrs,names]; exec(compile(s,'v','exec'))
