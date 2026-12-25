# S=<scratch with farm.json> shots.sh <out folder> '<json>' [columns]: pictures (W, HH, LEVEL) and a sheet of them, named
D=$(dirname "$0"); O=$1; rm -rf "$O"; OUT=$O timeout 900 node $D/play.cjs ${SITE:-_site} $D/shots.play.js "$2" > "$O.log" 2>&1; cut -c1-240 "$O.log" | tail -25
ls "$O"/*.jpg >/dev/null 2>&1 && node $D/sheet.cjs "$O.jpg" ${3:-2} ${TILE:-800} "$O"/*.jpg
