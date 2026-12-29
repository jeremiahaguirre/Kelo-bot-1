# until <n> entries stand in <dir>/results.json or its run has ended: sh waitchain.sh <dir> <n>
while pgrep -f "all-jobs.cjs.*$1" >/dev/null; do n=$(python3 -c "import json;print(len(json.load(open('$1/results.json'))))" 2>/dev/null || echo 0); [ "$n" -ge "$2" ] && break; sleep 10; done
