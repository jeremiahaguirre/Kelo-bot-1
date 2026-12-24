#!/bin/bash
cd /tmp/claude-0/s/270393804225/scratchpad/t
J="(async () => { $(cat farm.js)
 const t0 = performance.now(), r = await farmHaulSale('corn', 12); return [r, Math.round((performance.now() - t0) / 1000) + ' s', farmBusy, farmMachineOf('truck').name]; })()" CUT=2500 ./jobs.sh $1 $2
