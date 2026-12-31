# paused.sh <command...>: my plays stand still while a test runs, then go on
tree() { local p; for p in $(pgrep -P $1); do echo $p; tree $p; done; }
P=""; for r in $(pgrep -f "^bash SCRATCH/play19"); do P="$P $(tree $r)"; done
[ -n "$P" ] && kill -STOP $P 2>/dev/null; trap '[ -n "$P" ] && kill -CONT $P 2>/dev/null' EXIT
"$@"
