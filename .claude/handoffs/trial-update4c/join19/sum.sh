S=SCRATCH; set -- x $1
for f in plain la half whole quarry; do python3 -c "
import re,json,sys
t=open(sys.argv[1]).read(); g=lambda k:json.loads(re.search(r'^'+k+r' (\{.*?\}) ',t,re.M)[1]); a,b=g('old'),g('new'); print(sys.argv[2],'lost:',[k for k in a if k!='keys' and a[k]!=b.get(k)] or 'nothing',re.search(r'page errors \d+',t)[0],*re.findall(r'differs: [^|]*',t))" $S/sv-$2/$f.txt $f; done
echo "park, machines not clear: $(grep 'in things' $S/sv-$2/park.txt | grep -vc 'in things: 0, points in another vehicle 0') of $(grep -c 'in things' $S/sv-$2/park.txt)"; grep -h "page errors" $S/sv-$2/park.txt
