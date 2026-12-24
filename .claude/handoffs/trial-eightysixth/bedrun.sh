S=/tmp/claude-0/s/658310129507/scratchpad; cd /home/user/Kelo-bot-1
for n in live trial; do (echo "const L='$n';"; cat $S/q/bed.js) > $S/q/$n.1.js; done
W=${W:-900} H=${H:-640} HOUR=12 timeout 280 node $S/live.cjs $S/livesite live high > $S/pl.log 2>&1 &
W=${W:-900} H=${H:-640} HOUR=12 timeout 280 node $S/live.cjs $S/j6 trial high > $S/pt.log 2>&1 &
timeout 270 bash -c "until [ -f $S/q/live.1.txt -a -f $S/q/trial.1.txt ]; do sleep 1; done"; touch $S/q/live.stop $S/q/trial.stop; cat $S/q/*.txt | cut -c1-500; cat $S/pl.log $S/pt.log | grep -v ready
