# two.sh <build> <tag> <script> <pat1> <pat2>: two scenes at once, always into new folders
cd SCRATCH; for i in 1 2; do p=$([ $i = 1 ] && echo "$4" || echo "$5"); [ -z "$p" ] && continue; rm -rf d_$2$i; bash t4/go.sh $1 d_$2$i $3 "$p" > r_$2$i.txt & done; wait; cut -c1-480 r_$2*.txt | grep -v "^=== \|^LET"
