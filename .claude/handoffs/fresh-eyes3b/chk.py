import re,subprocess,sys
S='/tmp/claude-0/s/233580951655/scratchpad/';D=sys.argv[1]
L=[l for l in open(S+D+'/log.txt',errors='replace') if re.match(r'^[\d.]+s \d+:\d\d ',l)]
T=[float(l.split('s')[0]) for l in L]; a=[]
for t in map(float,sys.argv[2:]):
    i=min(range(len(T)),key=lambda k:abs(T[k]-t)); a+=['-label',L[i][:60].strip().replace('%',''),f'{S}{D}/p-{i+1:04d}.jpg']
subprocess.run(['montage',*a,'-tile','4x','-geometry','390x244+3+3','-pointsize','11',S+'chk.jpg'])
