# (ii) Machine jobs in the north building — proof (fix/std-workshop e0a6625, merged with main at 70fa493)

- SLS job live (sls-job-*): Run → Storehouse supplies → walked/rode to the north building, in at the south door,
  SLS at its real size in zone A, unattended cycle started, out (job "running"); the game's own cycle check sent him
  back: collect in the north building, out, into the Workshop for depowder (step count kept: [Step 1/3]).
  936 samples: 0 hits on the SLS footprint or the columns, every crossing through the south door, 0 page errors.
  NOT reached in the 25-min run: the bead blast step and the job's finish (depowder alone ~30 game min real time).
- Lift (lift-probe-log.txt, kelo-on-floor-2.png): test-only floor-2 machine; lift up, work, down; [true];
  111 ride samples feet on the cab; cab ends at floor 1; 0 page errors. Night shot shows the new floor light.
- Forklift (forklift-pd-log.txt): all 12 P/D points planned with SLS in place, 0 hits each. NOT verified: that
  the SLS obstacles were in the planner's world list (slsfl2.js checks it), and the live A4 run returned false
  before planning (cause not traced; speech was an unrelated welding message).
- Screenshots of the SLS from before the model was centred on its spot (0.23 u shift, fixed after).
