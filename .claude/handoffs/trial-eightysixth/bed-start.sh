# start.sh label site : browser with the library, waits for label.N.js
S=/tmp/claude-0/s/618176735498/scratchpad; rm -f $S/q/$1.*; cp $S/bedlib.js $S/q/$1.1.js
cd /home/user/Kelo-bot-1; W=${W:-640} H=${H:-480} HOUR=${HOUR:-19} nohup node $S/live.cjs $2 $1 high > $S/$1.log 2>&1 &
