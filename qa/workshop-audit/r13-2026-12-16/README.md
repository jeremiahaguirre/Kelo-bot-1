# Workshop round 13 (2026-12-16), fix/std-workshop
- oldsave.cjs: save on main's build, load on the merge (0 page errors both; old 'pad' skid drawn at the bay 18.40, 1.75).
- dip*.cjs / outdip2.cjs / fixed2.cjs: indoor y dip trace. keloApplyIK (js/kelo-ik.js:270-272, maxDrop :25) lowers the
  group ~0.27-0.29 u avg at ~2 fps indoors and outdoors; at a fixed 60 fps (Playwright clock, render stubbed) 0.012 u avg
  outdoors, 0.022 avg / 0.062 max indoors.
- doorshots.cjs: lit shots after 9d4af3a (pillars out of doorways): south-doors-inside, door4-inside, hangar-rear-door
  (dsf 2, hour 7.08, 0 page errors). Only south-doors-inside was looked at.
