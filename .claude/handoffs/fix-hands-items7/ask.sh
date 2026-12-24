#!/bin/bash
# ask.sh label file|- [secs]
L=$1; n=1; while [ -e /tmp/q/$L.$n.js ]; do n=$((n+1)); done; cat "$2" > /tmp/q/$L.$n.t; mv /tmp/q/$L.$n.t /tmp/q/$L.$n.js
for i in $(seq 1 $((${3:-110}*5))); do [ -e /tmp/q/$L.$n.txt ] && break; sleep 0.2; done; echo "== $L.$n"; cat /tmp/q/$L.$n.txt 2>/dev/null || echo "no answer yet: $(tail -3 /tmp/q/$L.log)"
