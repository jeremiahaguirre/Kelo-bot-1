# Kelo-1 LA Expansion: layout plan (for approval, nothing built)

Files: `la-plan.png` (top-down, north up, legend, scale bar), and three mood sketches:
`la-concept-station.png`, `la-concept-boulevard.png`, `la-concept-pier.png`.
These are flat PIL sketches that show layout and mood only. They are not in-game renders.

## Districts (compact, about 800 x 630 units)
| District | Where | What's there |
|---|---|---|
| Hollywood Hills + sign | north edge | A hillside backdrop with white HOLLYWOOD letters. Scenery only; Kelo can't walk there. |
| Hollywood Boulevard + Walk of Fame | north centre | Stars in the pavement, crowds and the four main shops. |
| Studio lot | centre-west | Sound stages 1-3, a backlot street, a casting office, costume and make-up, and a camera/lights store. This is where the acting jobs happen. |
| Downtown block | centre-east | Towers, a plaza, a bank and a cafe. |
| LA Station | east | The tunnel train from home arrives here, with a platform and a hall. The tunnel portal is at the south-east edge. |
| Santa Monica beach + pier | west | A Ferris wheel, an arcade, food stalls and beach shops (surf, ice cream). |
| Park | south centre | Street performers and food trucks. |
| Boulevards | grid | Sunset Blvd, Beachfront Blvd and Ocean Ave, palm-lined, 2 lanes each way. |

## Shops (made-up names, extras only; nothing that replaces home-map progress)
- **Sunset Threads**: clothes and looks (Kelo skins and accessories).
- **Bright Byte**: gadgets.
- **Casa Luz**: home decor.
- **Star Lane Souvenirs**: souvenirs.
- **Pacific Motors**: vehicle dealer (cosmetic or extra vehicles).
- Beach shops: surf and ice cream.

## Flow
1. Unlock the expansion in the store, the same way skins are unlocked.
2. The rail line, tunnel and stations appear on the home map only once it is unlocked. The corridor is already reserved in the map2026 plan.
3. Ride the train: a tunnel and a black loading screen, then arrive at LA Station.
4. Hollywood acting: auditions at the casting office, then scenes on the sound stages, which pay money.
5. One money balance is shared between home and LA. The Trade Counter on the home map sells farm and plant goods, so money earned at home can be spent in LA and the other way round.
6. Crowds: Kenney Mini Characters (CC0, already in the repo) appear only in LA. The home map stays empty of people, as requested.

## Save notes
- New, optional fields only: `la.unlocked`, `la.visited`, acting progress and owned LA items. Missing fields mean "not unlocked", so old saves load unchanged.
- I checked js/*.js and found no money/balance field in `state` today. The balance would be one new field (default 0, so old saves start at 0) used by both maps. Owner decision: start at 0, or credit something from past farm progress?

## Decisions for the owner
1. Does this district placement work, or would you redraw it? The sketch is easy to change.
2. Should shops use the names above, or do you have your own?
3. Acting: short mini-scenes (hit marks and pose on cue), or a simple timed job?
4. Map size: compact (as drawn, about a 2-3 minute walk end to end), or larger?
