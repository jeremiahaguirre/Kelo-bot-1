#!/bin/bash
S=${S:-/tmp/kelo}
curl -s -m 30 localhost:$1/run --data-binary 'return __pics' > $S/pics$1.json
python3 -c "
import json,base64
for k,v in json.load(open('$S/pics$1.json')).items(): open('$S/p/'+k+'.jpg','wb').write(base64.b64decode(v.split(',')[1]))"
python3 $S/sheet.py $S/p/$2.jpg $(ls $S/p/$2[0-9].jpg)
