# inline.py script.py...: puts the helpers a skin script uses (from dev/clothes.py) into the script itself; run again to refresh
import ast,sys,re
src=open('/tmp/claude-0/s/096143892404/scratchpad/dev/clothes.py').read(); L=src.split('\n'); T=ast.parse(src)
D={n.name:'\n'.join(L[n.lineno-1:n.end_lineno]) for n in T.body if isinstance(n,ast.FunctionDef)}
order=[n.name for n in T.body if isinstance(n,ast.FunctionDef)]
A='# --- what he wears: helpers of this script\n'; Z='# --- end of the helpers\n'
for p in sys.argv[1:]:
    s=open(p).read()
    if A in s: i=s.index(A); s=s[:i]+'from clothes import *\n'+s[s.index(Z)+len(Z):]
    body=s.replace('from clothes import *\n','')
    used=set(); todo={n.id for n in ast.walk(ast.parse(body)) if isinstance(n,ast.Name)}&set(D)
    while todo: f=todo.pop(); used.add(f); todo|=({n.id for n in ast.walk(ast.parse(D[f])) if isinstance(n,ast.Name)}&set(D))-used
    blk=('import random\n' if 'random' in body or any('random' in D[f] for f in used) else '')+'from skinlib import *\n'+A+'\n'.join(D[f] for f in order if f in used)+'\n'+Z
    open(p,'w').write(s.replace('from clothes import *\n',blk.replace('import random\nfrom skinlib import *\n','import random\nfrom skinlib import *\n')))
    print(p.split('/')[-1],len(used),'helpers')
