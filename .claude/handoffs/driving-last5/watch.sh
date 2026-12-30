# watch.sh OUT MAXSEC : until the run is done, or MAXSEC; then its log
S=/tmp/claude-0/s/170569617262/scratchpad; for i in $(seq 1 $(($2/5))); do grep -qE "in [0-9]+ min" $S/o/$1.log 2>/dev/null && break; sleep 5; done; grep -v "maint artic-route-none" $S/o/$1.log | tail -${3:-25} | cut -c1-240
