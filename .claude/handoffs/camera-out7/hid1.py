# hid.py <log.txt> [head|hands|all]: the spells of WATCH HID, each with its first line's cause
import re,sys
W=sys.argv[2] if len(sys.argv)>2 else 'all'; last=None; out=[]
for l in open(sys.argv[1]):
  m=re.match(r'([\d.]+) WATCH .*?HID (.*)',l)
  if not m: continue
  t=float(m[1]); b=m[2]; parts=b.split(' | ')[0].split(' ; '); k={p.split(':')[0]:p for p in parts}
  hd='head' in k; hn=('R' in k and 'L' in k and all('Glove' not in p for p in parts))
  if not((hd and W!='hands') or (hn and W!='head')): continue
  p=k.get('head') or k['R']
  key=p.split(' at ')[0]
  if last and t-last['t']<0.35 : last['t']=t; last['n']+=1; last['e']=p; continue
  last={'f':t,'t':t,'n':1,'p':p,'e':p,'r':b.split(' | ')[1][:150],'h':hd}; out.append(last)
for o in out:
  print(f"{o['f']:.1f} n{o['n']} {'HEAD' if o['h'] else 'hands'} {o['p'][:210]}\n      END {re.sub('^.*fadeable','fadeable',o['e'])[:80]} | {o['r']}")
