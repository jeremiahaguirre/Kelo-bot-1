# pv.sh tag : every phase, short
sed 's/least/lst/;s/ at / /;s/ tw/ /' /tmp/claude-0/s/754610191338/scratchpad/o/ph-$1.txt | grep -E "s (in|out|none)" | tr -s ' ' | cut -c1-88
