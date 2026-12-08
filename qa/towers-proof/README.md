# Tower rooms, lifts and landmarks: proof (integrate/std)

Screenshots are at deviceScaleFactor 2 (2560 x 1600), graphics level "balanced" (the default), swiftshader.

- shots/final-h11-* (11 AM) and final-h21-* (9 PM), taken with tshots.js:
  - Tower B penthouse: ph-plan (roof off), ph-living, ph-kitchen, ph-bed;
  - Tower B: tB-street, tB-crown, tB-lobby;
  - Tower A Sky Lounge: sky-plan, sky-in;
  - Tower A crown: tA-crown.
  - The camera for ph-kitchen and ph-bed sits too close to a wall in some frames; ph-plan shows every room.
- shots/final-home-h11-* and final-home-h21-*: the home house from the inside with the roof cut away, at the
  same clock and graphics level, for side-by-side comparison (hshots.js).
- shots/visit2-*: Kelo using the rooms in the game (tvisit.js).
  - The trip was asked for the way the chat asks (_laWantActivity), with the penthouse owned.
  - Penthouse: arriving (top landing doors open), a coffee at the machine, a sit on the sofa.
  - Sky Lounge: arriving, and a sit in a lounge chair.
- tvisit2.out, the results:
  - Tower B lift: 35.8 m in 17.2 s up and 17.6 s down.
  - Tower A lift: 40.8 m in 19.6 s up and 20.3 s down.
  - Per-frame door check (a setter on each cab's height): 126 frames of cab movement, 0 with any door open
    (cab, lobby or top landing).
  - The 100 ms sampler only got about 1.5 samples a second. Its "movedOpen" 1/2 are close-then-ride
    boundaries between two samples; the per-frame check is the measure.
  - Walk check: horizontal rays at 0.3 m and 1.0 m along each step he took inside the rooms: 96
    segments, 0 hits.
  - Page errors: none.
- landmarks/lm1-* (lshots.js), staged for the look:
  - the long-term plan is set to "built", and lighthouse stage 1 is at 50% of its hours, shown half-grown;
  - the observatory with the telescope through its shutter (stage 5);
  - the new ferry pier;
  - the boathouse with its windows.
