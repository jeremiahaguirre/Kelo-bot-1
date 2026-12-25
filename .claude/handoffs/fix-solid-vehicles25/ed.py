# ed.py : replaces, each must be there exactly once, all or nothing.  python3 ed.py file <<< "[[old,new],...]" (python literal)
import sys,ast
p=sys.argv[1];s=open(p).read()
for a,b in ast.literal_eval(sys.stdin.read()):
    if s.count(a)!=1: sys.exit('NOT ONCE (%d): %s'%(s.count(a),a[:90]))
    s=s.replace(a,b)
open(p,'w').write(s)
