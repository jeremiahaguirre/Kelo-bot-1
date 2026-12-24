# S=<scratch with farm.json> look.sh <act> <out folder> [skin]
D=$(dirname "$0"); mkdir -p "$2"; timeout 900 node $D/../fix-farm-houses3/play.cjs _site $D/look.play.js "{\"act\":\"$1\",\"skin\":\"$3\"}" | while read -r n u; do case "$u" in data:*) echo "${u#*,}" | base64 -d > "$2/$3$n.jpg";; *) echo "$n $u" | cut -c1-200;; esac; done
