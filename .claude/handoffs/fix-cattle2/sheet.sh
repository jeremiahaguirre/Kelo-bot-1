: "${S:?scratch folder}"; N2=.claude/handoffs/fix-cattle2
python3 -c "
import json;L=json.load(open('$N2/angus-calves.json'))
json.dump(L[:5],open('$S/j0.json','w'));json.dump(L[5:],open('$S/j1.json','w'))"
for i in 0 1; do S=$S node .claude/handoffs/fix-cattle2/game.cjs _site $S/s.jpg 1280 800 $S/j$i.json & done; wait
python3 $N2/sheet9.py $S/s $N2/angus-calves.jpg "old:The Angus today" "side:New: standing" "front:New: from the front" "walk:New: walking" "lie:New: lying" "with:New: with her calf" "oldcalf:The calves today" "calf:New: Jersey and Angus calf" "calflie:New: calves lying"
