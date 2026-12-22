# setblock.py id: replaces everything after the id line in the skin's block with js/<id>.txt (id line, so price and rarity, stay)
import sys
P='/home/user/Kelo-bot-1/js/skins.js'
for id in sys.argv[1:]:
    s=open(P).read().split('\n'); i=next(k for k,l in enumerate(s) if "id: '%s'"%id in l); ind=s[i-1][:len(s[i-1])-len(s[i-1].lstrip())]
    j=i
    while s[j] not in (ind+'}',ind+'},'): j+=1
    body=open('/tmp/claude-0/s/096143892404/scratchpad/js/%s.txt'%id).read().rstrip('\n').split('\n')
    s[i+1:j]=[(ind+'  '+l) if l else l for l in body]; open(P,'w').write('\n'.join(s))
