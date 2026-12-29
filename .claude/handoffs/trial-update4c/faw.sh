S=/tmp/claude-0/s/847149308007/scratchpad; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g); mkdir -p $S/faw; rm -f $S/faw/done
printf '%s\n' outside doorway stairs goes shut vehicle load lastreet lashop kept | xargs -P 2 -I{} sh -c "timeout 1500 node scripts/find-a-way.cjs --out $S/faw/{} --play {} > $S/faw/{}.log 2>&1"
touch $S/faw/done
