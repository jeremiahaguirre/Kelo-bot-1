#!/bin/bash
# n.sh <n> <dirs...>: waits (max 9.5 min) until each dir holds n results, then ends
n=$1; shift; for i in $(seq 1 113); do ok=1; for d in $*; do c=$(node -e 'try{console.log(Object.keys(JSON.parse(require("fs").readFileSync(process.argv[1]+"/results.json"))).length)}catch(e){console.log(0)}' $d); [ $c -ge $n ] || ok=0; done; [ $ok = 1 ] && break; sleep 5; done
for d in $*; do node -e 'try{console.log(process.argv[1].split("/").pop(),Object.keys(JSON.parse(require("fs").readFileSync(process.argv[1]+"/results.json"))).length)}catch(e){console.log(0)}' $d; done; date
