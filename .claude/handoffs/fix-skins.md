Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/skins, from trial/fortyfourth 9743b9a0 (Skins #1). No game file is changed yet: step 1 (review) is done, steps 2 to 4 are open.

## Done
- `scripts/skin-sheets.cjs`: contact sheets of every skin in the built game, one spot, one light, fixed poses (`scripts/skin-poses.json`; two runs differ by 2 to 5 of 255 on average). Drawn without the bloom pass. Sheets of today's skins: `.claude/handoffs/fix-skins/before/` (day angle, side, back, face, hands, walk, sit, sitback, up, crouch; night and rain angle and face).
- `tests/skin-fit.js`: how deep each skin's own parts go into his head, torso, arms and legs through his real walk, run, sit, crouch, kneel, reach and arms-up clips (cm; Classic is clear). A helper, not a test yet: `node tests/skin-fit.js [ids]`, 22 s for all.
- "cm" below is from that tool, the rest was seen on the sheets or read in js/skins.js (marked "code").

## Review, worst first
Shared faults: (A) box boots are flat slabs wider than his stance (half width 0.13 to 0.18 u, legs 0.12 u from the middle), so both feet join into one plate: titanium_pro, arctic_rescue, cobalt_racer, copper_foundry, lake_emerald, pacific_surfer, explorer, clockwork. (B) the torso starts at y 0.16 u, his hips end at 0.10: the upper body floats, daylight through the waist: titanium_pro, carbon_stealth, cobalt_racer, copper_foundry, autumn_maple. (C) no `belly`/`pack` of their own: Classic's belly plate and backpack show under their parts. (D) plain colour only, no cloth, leather, wood or metal surface (code: none uses js/materials.js).

| Skin | What is wrong |
|---|---|
| solar_flare | "Wings" are two flat yellow boards; crown spikes half sunk in the head; else a red Classic |
| aurora_borealis | Two plastic hoops for an aurora, 19 cm into his head (reach), 4.4 into the arms; else a green Classic |
| copper_foundry | A, B; black block floats before the face and hides the eyes; smokestacks 7.1 cm into the head |
| titanium_pro | A, B; visor bar floats before the eyes, which show round it; shoulder blocks 3 cm into the arms |
| cobalt_racer | A, B; wing on two thin posts behind the neck; fan is a flat star |
| pacific_surfer | A; board is a flat pink plank, 6.8 cm into the head (arms up); shades sink into the face; no surfer look |
| lake_emerald | A; porthole ring buried in the face, no diving helmet to see; tanks sunk in the backpack |
| autumn_maple | B; "leaves" are three plain spikes; "capes" are cones stuck in his sides, 1.7 cm into the arms |
| carbon_stealth | B; forearm fins are bright red planks; black with no carbon to see; fins hidden from the front |
| sunflower_field | Petals are thin spikes, a sun not a flower, 7.7 cm into the torso (arms up); chest ball floats; no vines or seeds |
| sunset_studio | Sash is a stiff slab through the body, ends stick out; halo reads as a paper crown; gold is blotchy |
| nebula_violet | Hoop round the waist cuts the forearms 3.9 cm (run); plain cone hat; name and look close to Nebula |
| glacial_frost | Paper-white shards with no ice look, 4.4 cm into the arms; four flat diamonds are not snowflakes |
| obsidian_star | Almost no shape: a black ball head and black body; shoulder prisms 4.2 cm into the arms; lost at night |
| hollywood_noir | Reads as a top hat, not a fedora; antenna ball sticks out of it; bow tie half sunk; no coat or lapels |
| kuber_vip | Blank yellow block for a sign, no lettering; grille lies on the orange belly; lost at night |
| cyber_synth | Visor is a flat pink bar over the eyes; rings hang free round the arms (4.3 cm into the upper arm) |
| venice_pastel | Skate wheels hidden in the boots; two pairs of headphones in each other, 3.4 cm into the arms; "disco ball" is a grey lump |
| okanagan_pine | Plastic hat with the antenna through it; pack is an upside-down cone; lantern floats at the hip, 1.6 cm into the forearm |
| arctic_rescue | A; lamp looks like a small hat; aerials 6 cm into the head (arms up); pack sits in Classic's pack |
| twirl | Skirt is a stiff cone, splits in a hard gap when he walks, sits or crouches; hair swirls are loose rings; arms 8 cm into the head |
| explorer | A (slab feet); shoulder pads 13.1 cm and gauntlets 13.3 cm into the big head |
| spark | Shoulder caps 13.5, gauntlets 14.9 cm into the head (arms up) |
| kitbot | Shoulder caps 14.2, cuffs 12 cm into the head |
| clockwork | A (slab feet); hat gear small; knee rings 5.3 cm into the thigh; hat is plain dark plastic |
| ember | Smooth: no scales to see; wings 9 cm into the head (arms up); snout is a box |
| aegis | Pauldron rims stand off as loose wires, 6.1 cm into the helm; both eyes run into one bow-tie shape; plume is a comb |
| marshmallow | Sweater hem 7.5 cm into the thighs at every step; flat pink, no knit |
| nebula | Head ring clips the antenna; moons 2.8 cm into the forearms; stars hard to see by day |
| classic | Clear. Keep; finer seams only |

Not reviewed yet: gloves on, welding hood, helmet and tools on each skin; the picker's pictures (same builder as the sheets, code; not looked at); moving parts over time (the sheets are stills).

## Next
1. Shared fixes in js/kelo-body.js: box boots shaped like boots and never wider than his stance; torso floor so no skin floats at the waist. Then the skins, in table order, committed a few at a time; the first ten stay recognisable.
2. Big heads (explorer, twirl, kitbot, spark): bones and clips may not change, so make the pads and cuffs slimmer or the head sides narrower; measure with tests/skin-fit.js.
3. Turn tests/skin-fit.js into a test: every skin under a limit (Classic 0), waist closed, feet apart, each part touching him unless it is meant to hover.
4. Gloves, hood, helmet and tools per skin (scripts/live-gloves.cjs); equip freeze (no frame over 50 ms), frame time and draws per skin before and after, Low and High (scripts/perf-lib.cjs); after sheets; old save with three skins; full gates; READY.

## Findings for others (read in code, not run)
- Gloves #6: `weldGloveFore` (js/weldgloves.js:340) keeps the forearm size by hand joint, and a skin change keeps the same joint, so a cuff made on a thin-armed skin stays that size on a thick-armed one.

## Commands
`npm ci && npm run build:site`, copy `_site` aside as the before build. `VIEWS=angle,sit LIGHTS=day node scripts/skin-sheets.cjs _site <out> high [ids]` (about 10 s a view for 30 skins after a 30 s start; run at most three side by side).
