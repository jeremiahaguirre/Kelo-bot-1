# S=<scratchpad> bash series2.sh <build> <the build before the cure>
cd "$(dirname "$0")/../../.."; F=.claude/handoffs/update4-proof/ft.sh W=$1 N=$2
for r in 1 2 3 4; do for l in fast high; do BASE=$N FR=1440 bash $F $S $W $r play_la $l; FR=1440 bash $F $S $W $r play_la $l; done
  FR=1440 bash $F $S $W $r play_farm high; done; echo LA DONE
bash $F $S $W 6 workshop fast; bash $F $S $W 3; for r in 1 2 3; do FR=1440 bash $F $S $W $r play_town "high fast"; FR=1440 bash $F $S $W $r play_farm "balanced fast"; done; echo ALL2 DONE
