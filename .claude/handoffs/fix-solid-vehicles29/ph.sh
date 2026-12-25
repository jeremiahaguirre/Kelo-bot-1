for t in $*; do echo "== $t"; grep "s ${D:-in climb}" /tmp/claude-0/s/754610191338/scratchpad/o/ph-$t.txt | cut -c1-140 | sed 's/least/lst/;s/ at / /'| tr -s ' ' | awk '!/stands/||c++<5'; done
