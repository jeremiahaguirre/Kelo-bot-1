# ask.sh <repl dir> <name>  (js on stdin): puts it, waits for the answer
D=$1; rm -f $D/$2.out; cat > $D/$2.t; mv $D/$2.t $D/$2.js; for i in $(seq 1 ${3:-110}0); do [ -f $D/$2.out ] && break; sleep .1; done; cat $D/$2.out
