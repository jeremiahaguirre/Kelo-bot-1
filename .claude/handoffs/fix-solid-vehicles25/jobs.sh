#!/bin/bash
# jobs.sh tag site "vehicle" : the errand, out to a far field and home (J='js' : another job; TR=1 traces the door)
cd /tmp/claude-0/s/270393804225/scratchpad/t; [ -n "$TR" ] && export JPRE="$(cat job.pre)"
[ -z "$J" ] && J="(async () => { const v = await REG('$3'); if (!(await driveVehicle(v, { x: 118, z: -62 }, 'Out with it'))) return 'no drive out'; await free(); return [v.name, await returnVehicleHome(v), v.x, v.z]; })()"
JOB="$J" TOP=8 timeout 500 ./run.sh job-$1 $2 0 job job.cjs; grep -o "JOB .*\|job: error.*" ../o/job-$1.txt | cut -c1-${CUT:-6000}
