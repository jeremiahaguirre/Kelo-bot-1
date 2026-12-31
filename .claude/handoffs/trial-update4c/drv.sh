# drv.sh <build>: fix/driving-last4's plays: paving, the drain from live's half-done save, two LA ways by Kuber, the low-loader; two browsers at a time, each once
S=SCRATCH; T=$S/t; cd $T; R="bash $T/run.sh"; B=$1
printf '%s\n' "$R pave '^do:paveRoad\$' $B" "LA=0 $R mk '^h:makedrain\$' live half-long.json; python3 $T/store.py; SAVE=$S/o/half.json CAP=9000 $R half '^h:draintries\$' $B half-tries.json" \
 "$R lll '^trip:low-loader to lake\$' $B" "$R ways '^la way:(studioGate to casting|pierObs to arcade)' $B ways-list.json" "$R ll '^q:ll\$' $B ll.json" | xargs -P2 -d '\n' -I{} bash -c '{}'
python3 $T/res2.py pave half lll ways ll | cut -c1-420
