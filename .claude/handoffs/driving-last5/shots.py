import sys,re,base64
S='/tmp/claude-0/s/170569617262/scratchpad/o/';n=sys.argv[1]
for l in open(S+n+'.log'):
  m=re.search(r'SHOT (\S+) data:image/jpeg;base64,(\S+)',l)
  if m: open(S+n+'-'+m[1]+'.jpg','wb').write(base64.b64decode(m[2]));print(m[1],end=' ')
