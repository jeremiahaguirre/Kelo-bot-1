S=SCRATCH; for w in r14 live; do timeout 270 node $S/harv.cjs $S/b/$w 'farm:field harvest' > $S/harv-$w.txt 2>&1; done
