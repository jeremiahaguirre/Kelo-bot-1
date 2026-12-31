import json,sys
p=sys.argv[1]+'/results.json'
try: R=json.load(open(p))
except Exception: sys.exit()
B=[k for k in R if str(R[k].get('build',{}).get('r','')).startswith('PAGE')]
for k in B: del R[k]
json.dump(R,open(p,'w'),indent=1); print(sys.argv[1].split('/')[-1],len(R),'dropped',B)
