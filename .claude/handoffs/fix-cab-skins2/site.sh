# site.sh from to : a copy with the probe
rm -rf $2; cp -al $1 $2; f=$(ls $2/js/kelo.*.js | head -1); cat $f $(dirname $0)/probe.js > $2/x; mv -f $2/x $f; echo $f
