# dbg.sh <build> <out> <script> <pattern>
S=SCRATCH; cd $S; export NODE_PATH=$(npm root -g); rm -rf $2
XJ=t4/$3.js node t4/all-jobs.cjs --site b/$1 --la 1 --jobs 1 --group 1 --known known-$1.json --cap2 ${CAP:-1500} --trace 1 --out $2 --only "$4" > $2.log 2>&1
python3 -c "
import json
for k,v in json.load(open('$2/results.json')).items(): b=v['build'];print(k,b['s'],b.get('errs',''));print(b['r'].replace(' ;;; ','\n')[:9000])"
