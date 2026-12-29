# waitn.sh <results dir> <how many entries>: ends when so many are there, or the run is over
S=/tmp/claude-0/s/644731869030/scratchpad
while pgrep -f "out $1 " >/dev/null; do n=$(python3 -c "import json;print(len(json.load(open('$1/results.json'))))" 2>/dev/null || echo 0); [ "$n" -ge "$2" ] && break; sleep 5; done; date; tail -2 $1.log; python3 $S/res.py $1/results.json .
