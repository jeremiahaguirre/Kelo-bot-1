# Places one can walk through (the visit)

`js/shopvisit.js` walks (keys, stick, collisions, stairs, card, buttons), `js/visitlist.js` has the list of everything, the search, the
stops, the ways there and the light. Neither knows the Workshop: what belongs to it is in one description, `SV_PLACES.workshop`.
A second place (BUG-728, the penthouse) is a second entry, and `shopVisitOpenChooser(x, y, 'penthouse')` opens its list.

| Field | What it is |
|---|---|
| `key`, `name`, `icon`, `title`, `sub` | its words in the chooser |
| `thing`, `things` | what the list holds: `machine`, `machines`; `room`, `rooms` |
| `blds` | `{ key: { name, short, icon, entry } }`: the headings of the list, `entry` the area one comes into |
| `areas` | `[{ key, bld, icon, name, short, floor, note }]`: a floor or a room. An icon that is one digit is a floor button |
| `entry` | the area for a visit without a choice |
| `ready()` | builds what is not built yet; false: no visit |
| `geo()` | `{ rects, circles, zones, lift, liftSpot(f), starts, clickBoxes }`, in world units. `rects[f]`: where one may walk (rectangles that overlap); `circles[f]`: what is in the way; `zones`: stairs `{ floor, to, r, arrive }`; `lift[f]`: the landing (leave empty without a lift); `starts[area]`: `{ floor, x, z, yaw }` |
| `floorY(f)`, `floorKey(f)`, `floorsOf(bld)`, `liftName(f)` | heights, the area of a floor, the floors for the keys 1 to 4 |
| `areaAt(x, z, y)` | `{ key, floor, label }` or null outside: which room this is |
| `areaNote(area)` | what is in it, in words |
| `targets()` | the things: `{ key, type, floor, area, name, about, icon, box }`. `type: 'room'` or `'station'` has no state of its own |
| `boxes(list, all)` | moves the boxes of what moved |
| `blocks(f)` | boxes that hide things on a floor: columns, shafts, walls |
| `sky(t)` | the rectangle over which the roof is off, for a thing too big for its room: it may be looked at from high up there. Else null |
| `cutaway(f)`, `uncut()` | hides the roof and the floors above; puts them back |
| `ensureFloor(f)`, `ensureArea(key)`, `built(key)` | build it while the picture is dark; is it there |
| `enter()`, `frame()`, `leave()` | as one comes in, every frame, as one goes |

Left out they do nothing: `blocks`, `ensureFloor`, `ensureArea`, `built`, `enter`, `frame`.

**Stops.** Without more, a thing's stop is worked out (`svStopFor`): from its front (`front`, an angle, 0 is +z), as close as all of it
fits the part of the picture no panel lies over, nothing before it. A room is better looked at from a corner: give it `stop: { x, z, yaw,
pitch }` or a function that returns that. `flat`: a marked-out place, one may stand in it. `over`: hangs above. `thin`, `open`: one sees past it.

**Checks.** `node scripts/visit-views.cjs _site <out> desk|phone|side [part] [parts]` looks at every thing from its stop and measures it, then
`python3 scripts/visit-sheet.py <out> desk` makes the contact sheets. Tests: `tests/visit-list.test.js` (a made-up second place too).
