# pr.sh name builds.. : t/name.js as one entry, whole answer
S=${S:?scratch folder}
node -e 'const fs=require("fs");fs.writeFileSync("'$S'/t/'$n'.json",JSON.stringify({"probe:x":{run:fs.readFileSync("'$S'/t/'$n'.js","utf8")}}))'
for s in "$@"; do rm -rf $S/o/$n-$s; node $S/t/tjl.cjs --site $S/b/$s --la 1 --jobs 1 --group 1 --x $S/t/$n.json --cap2 9000 --out $S/o/$n-$s --only '^probe' > $S/o/$n-$s.log 2>&1 & done; wait
for s in "$@"; do echo "== $s"; node -e 'const r=require("'$S'/o/'$n'-'$s'/results.json");for(const k in r)console.log(r[k].build.r)'; done
