# pdtry.sh key "vehicle" tag "js" : one trial with its phases
P=$(tr '\n' ' ' < phase.js); echo "$3|$4;$P" | ./dtry.sh $1 "$2" | sed 's/\\n/\n/g' | tr -d "'[]," 
