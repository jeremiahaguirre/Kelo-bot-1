# after.sh: the plays on the joined build ch1: mail, the baler (BUG-712 watch), in turn
S=SCRATCH; cd $S; export NODE_PATH=$(npm root -g); cp /home/user/Kelo-bot-1/scripts/*.cjs /home/user/Kelo-bot-1/scripts/*.js t4/
rm -rf mail-ch1; XJ=t4/mail10.js node t4/all-jobs.cjs --site b/ch1 --la 1 --touch 1 --jobs 2 --group 1 --known known-ch1.json --cap2 1500 --trace 1 --out mail-ch1 --only '^m:' > mail-ch1.log 2>&1
python3 -c "
import json
for k,v in json.load(open('mail-ch1/results.json')).items(): b=v['build'];print(k,b['s'],'he',b['touch']['he'],b.get('errs',''));print('  '+b['r'].replace(' ;;; ','\n   '))"
