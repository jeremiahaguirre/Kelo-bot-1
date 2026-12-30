cd /home/user/Kelo-bot-1; F=.claude/handoffs/update4-proof/ft.sh
for r in 1 2 3 4; do for a in play_town play_cab play_farm play_la; do FR=1440 bash $F $S n5 $r $a high; [ $r -le 2 ] && FR=1440 bash $F $S n5 $r $a "balanced fast"; done
[ $r -le 3 ] && NULL=1 bash $F $S n5 $r; done; echo SERIES DONE
