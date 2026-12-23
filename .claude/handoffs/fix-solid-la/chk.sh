# chk.sh tag site jobs part...   several checker processes side by side, one json a part, then the sum
tag=$1; site=$2; j=$3; shift 3; cd ${CK:-/home/user/Kelo-bot-1/scripts}; d=/tmp/claude-0/s/325829939907/scratchpad/$tag; mkdir -p $d
printf '%s\n' "$@" | xargs -P $j -I{} sh -c "SITE=$site LOG=1 JOBS=1 TOP=12 node solid-check.cjs {} $d/{}.json > $d/{}.log 2>&1"
node /home/user/Kelo-bot-1/.claude/handoffs/fix-solid-la/sum.cjs $d . ${LINES_:-14} | cut -c1-210
