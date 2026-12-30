#!/bin/bash
# pairs.sh <A> <B> <level> <areas> <hour> <n runs>: B against A in % (perf-same's own number, 2 copies), order alternating, sign turned for the turned ones; mean, standard error, per area. Nothing else may run
cd /home/user/Kelo-bot-1
for i in $(seq 1 $6); do
 if [ $((i%2)) = 1 ]; then a=$1; b=$2; s=1; else a=$2; b=$1; s=-1; fi
 DOY=180 HOUR=$5 timeout 500 node scripts/perf-same.cjs $a $b $3 $4 200 2 2>&1 | grep "against" | sed -E "s/^([a-z]+ [a-z]+): B against A (-?[0-9.]+) %.*/$s \1 \2/"
done | awk -v h=$5 '{k=$2" "$3; v=$1==1?$4:((1/(1+$4/100))-1)*100; n[k]++; d[k,n[k]]=v} END{for(k in n){s=0;q=0;o="";for(i=1;i<=n[k];i++){s+=d[k,i];o=o sprintf("%.1f ",d[k,i])} m=s/n[k]; for(i=1;i<=n[k];i++)q+=(d[k,i]-m)^2; printf "%s %sh: mean %.2f %%, standard error %.2f, %d runs: %s\n",k,h,m,sqrt(q/(n[k]-1)/n[k]),n[k],o}}'
