# frames19.sh <new> : home, Low and High, against d5282188a and live, both orders; alone on the machine
S=SCRATCH; for lv in fast high; do FARM=play_farm; bash $S/frames.sh $1 $lv 12 workshop,yard,drive 200 pz2 live; bash $S/frames.sh $1 $lv 12 play_farm 200 pz2 live; done
