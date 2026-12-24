#!/bin/bash
# ask.sh label file [secs]
cd /tmp/q; n=1; while [ -e $1.$n.js ]; do n=$((n+1)); done; { cat /tmp/q/lib.js; cat "$2"; } > $1.$n.t; [ "$(head -1 $2)" = "// fresh" ] && sed -i '1i // fresh' $1.$n.t; mv $1.$n.t $1.$n.js; for i in $(seq 1 $((${3:-110}*5))); do [ -e $1.$n.txt ] && break; sleep 0.2; done; echo "== $1.$n"; cat $1.$n.txt 2>/dev/null || echo "no answer yet"
