#!/bin/bash
# ask.sh label file : puts the question, waits for the answer
cd ${Q:-/tmp/q}; n=1; while [ -e $1.$n.js ]; do n=$((n+1)); done; cp "$OLDPWD/$2" $1.$n.t; mv $1.$n.t $1.$n.js; for i in $(seq 1 ${3:-900}); do [ -e $1.$n.txt ] && break; sleep 0.2; done; echo "== $1.$n"; cat $1.$n.txt 2>/dev/null || echo "no answer yet"
