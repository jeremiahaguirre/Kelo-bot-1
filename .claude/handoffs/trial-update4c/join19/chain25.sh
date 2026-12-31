S=SCRATCH; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g); for p in $(pgrep -f "^bash $S/round25.sh"); do tail --pid=$p -f /dev/null; done
bash $S/good.sh j25 || exit 1; O=$S/sparks; mkdir -p $O; J="node scripts/all-jobs.cjs --site $S/b/j25 --group 1 --jobs 1 --cap 300 --cap2 300 --hands 1 --looks 1 --sides 1 --wide 480"
printf '%s\n' "$J --only '^garage:body mountain bike' --at 1,2,3,4 --card 'MIG welding' --out $O/bike --known $O/bk.json > $O/bike.out 2>&1" "$J --only '^machine:plasma' --at 2,5 --out $O/plasma --known $O/pl.json > $O/plasma.out 2>&1" | xargs -P2 -d '\n' -I{} sh -c '{}'
tail -qn2 $O/*.out | cut -c1-160; ls $O/bike $O/plasma | head -40; sleep 5; date
bash $S/frames.sh j25 fast 12 workshop,yard,drive 200 live pz2; date; bash $S/frames.sh j25 fast 12 play_farm 200 live pz2; date
