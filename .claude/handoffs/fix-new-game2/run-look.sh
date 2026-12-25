for f in cs3 cw3; do echo "== $f telescope $(grep -c 'stargaze(' /tmp/r/$f.log) $(tail -n1 /tmp/r/$f.log | cut -c1-110)"
grep "GAVE UP" /tmp/r/$f.log | cut -c1-150 | tail -14
grep "^[0-9.]* h LINE" /tmp/r/$f.log | grep -oE '^[0-9.]+ h|"(pnp|dek|stencil|aoi|laser|pcbmill|reflow|spi|paste)":\{"at":"[a-z]+"' | tr '\n' ' ' | sed 's/ \([0-9.]* h\)/\n\1/g' | awk '{k="";for(i=3;i<=NF;i++)k=k" "$i; if(k!=p){print; p=k}}' | cut -c1-260 | tail -14
grep -E "LEDGER|GIVEN LIST" /tmp/r/$f.log | cut -c1-110 | tail -8
grep -E " AT " /tmp/r/$f.log | tail -1 | cut -c1-900
python3 /tmp/r/q.py $(ls -t /tmp/r/$f/*.json|head -1) | grep -E "OPEN|^line|^stats" | cut -c1-700
echo TIME; grep -E "^[0-9.]+ h CARD" /tmp/r/$f.log | awk '{h=$1; if(c!="")t[c]+=h-p; p=h; $1=$2=$3="";c=$0; sub(/ at [-0-9.,]+$/,"",c); sub(/part [0-9]+ of [0-9]+.*/,"",c); gsub(/[0-9,]+ of the/,"N of the",c)} END{for(k in t)printf "%.2f %s\n",t[k],k}' | sort -rn | head -12 | cut -c1-110; done
