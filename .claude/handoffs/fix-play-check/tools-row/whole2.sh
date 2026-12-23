O=/tmp/claude-0/s/429704068686/scratchpad; cd /home/user/Kelo-bot-1; rm -f $O/w2-*.txt
export O; r(){ node scripts/all-jobs-follow.cjs --site $O/site-I --out $O/d --key "$1" --prep farm --day $2 --cap 1500 --step 10000 --eval "JSON.stringify(drvLog.slice(-6))" > "$O/w2-$3.txt" 2>&1; }; export -f r
printf '%s\n' "farm:field plant|140|plant" "farm:field till|140|till" "farm:field cultivate|140|cultivate" "farm:field dig|140|dig" "farm:field orchardspray|140|orchardspray" "farm:field disc|140|disc" "farm:field seed|140|seed" "farm2:FeedCattle|200|cattle" "farm:field mow|140|mow" | xargs -P 4 -d '\n' -I{} bash -c 'IFS="|" read a b c <<< "{}"; r "$a" $b $c'
echo done > $O/w2.done
