# stopchain.sh <name>: stops the running chain script <name> with all it started
for g in $(ps -eo pgid,args | awk -v n="/$1" '$2=="bash" && index($3,n){print $1}' | sort -u); do kill -TERM -- -$g; echo "stopped $g"; done; sleep 3; echo "browsers left $(ps -eo args | grep -c '[h]eadless')"
