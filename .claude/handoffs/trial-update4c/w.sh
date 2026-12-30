# w.sh <name>: put $1.js to the open pages and wait for its answer
cp SCRATCH/$1.js SCRATCH/repl/$1.js; for i in $(seq 560); do [ -s SCRATCH/repl/$1.out ] && break; sleep 1; done; cat SCRATCH/repl/$1.out; rm SCRATCH/repl/$1.out
