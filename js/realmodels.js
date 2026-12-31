// Kelo-bot-1 — js/realmodels.js
// Loaded after materials.js. Real 3D models of real things: glTF-Binary files in assets/models/
// (where each came from and its licence are in assets/LICENSES.md). When an item's name matches one,
// singleItemModel (items3d.js) hands back a wrapper with the drawn model in it straight away, and the
// real model takes its place as soon as the file has loaded. Each file loads once and is copied after that.

// name pattern -> file, and the real thing's longest side in metres (it is scaled to exactly that,
// then shown at life size by lifeSize like every other realSize model). `turn` spins it to face the viewer;
// `whole` names the "this and that" that is one thing, all shown by the model ("sand bucket and spade"),
// so splitItemList keeps it together. `keep` is for the few he has in his hands most: fetched once the game is
// running and never dropped from memory, so the real thing is there the moment he picks it up.
const REAL_MODELS = [
  { re: /^(?!.*(toy|parts)).*\btripod ladder\b/, file: 'items/orchard-ladder.glb', metres: 2.455, whole: /ladder and (four |some |a |two )?picking bags?/ },   // (first: a camera's tripod was taken for it)
  { re: /^(?!.*(toy|parts)).*\bloppers\b/, file: 'items/loppers.glb', metres: 0.715, whole: /shears(, |,? and )loppers( and (a )?pruning saw)?/ },   // (its two arms open: js/farm2year.js farm2Lop)
  { re: /chess/, file: 'chess-set.glb', metres: 0.5 },
  { re: /avocado/, file: 'avocado.glb', metres: 0.11 },
  { re: /olives?\b/, file: 'olive-dish.glb', metres: 0.3 },
  { re: /^(?!.*(tacos?|food|bones|tank|rod|net|hook|fishing|tackle|guide)).*(barramundi|salmon|\bfish\b|trout|\bcod\b|\bbass\b|perch|burbot|walleye|kokanee|\bpike\b|\bchar\b|whitefish|sturgeon)/, file: 'fish.glb', metres: 0.65, turn: Math.PI / 2 },
  { re: /teacup|tea ?cup|cup of tea|\bmug of tea\b/, file: 'teacup.glb', metres: 0.15 },
  { re: /water ?bottle|canteen/, file: 'water-bottle.glb', metres: 0.26 },
  { re: /boom ?box|\bradio\b|stereo|ghetto blaster|cassette player/, file: 'boombox.glb', metres: 0.5, turn: Math.PI },
  { re: /^(?!.*(digital|dslr|\bslr\b|mirrorless|camcorder|action|gopro|security|web ?cam|phone|compact|point.and|\bfpv\b|film|roll|bag|strap|tripod|lens|drone)).*\bcamera\b/, file: 'antique-camera.glb', metres: 1.6 },
  { re: /toy car|model car\b|matchbox car|race car toy|remote.control car|\brc car\b/, file: 'toy-car.glb', metres: 0.2 },
  { re: /^(?!.*\b(toy|model|cable|street|tram|rail|dump|keys?|battery|wash|seat|charger|wax|jack|remote|rc)\b).*\b(car|automobile|sedan)\b/, file: 'car.glb', metres: 4.5 },
  { re: /\bice auger\b/, file: 'items/ice-auger.glb', metres: 1.2 },
  { re: /mirrored sunglasses/, file: 'items/mirror-sunglasses.glb', metres: 0.148 },   // (as off the shelf at Coastal Beach Gear, js/lacoast.js; so is the umbrella)
  { re: /striped beach umbrella/, file: 'items/rolled-beach-umbrella.glb', metres: 1.066 },
  { re: /sunglasses|shades\b/, file: 'sunglasses.glb', metres: 0.145 },
  // chair.glb (lounge chairs only) and armchair.glb share a lounge-chair shape: at 1.06 m wide the seat is a real 0.45 m high (it
  // was 0.35 m at 0.83) and the back 0.88 m
  { re: /armchair|arm chair|wingback/, file: 'armchair.glb', metres: 1.06 },
  { re: /(lounge|accent|easy|club|reading|velvet|lazy|upholstered|tub) ?chairs?/, file: 'chair.glb', metres: 1.06 },
  // any other chair (dining, desk, kitchen, wooden): a real 0.45 m seat, 0.46 m wide, 0.88 m tall
  { re: /^(?!.*\b(arm|high|deck|lawn|camp)).*\bchairs?\b/, file: 'items/dining-chair.glb', metres: 0.885 },
  { re: /leather (sofa|couch)|wooden (sofa|couch)/, file: 'leather-sofa.glb', metres: 2.2 },
  { re: /\bsofa\b|\bcouch\b|loveseat|settee/, file: 'velvet-sofa.glb', metres: 2.1 },
  { re: /^(?!.*(wood|walnut|oak|maple|pine|cherry|handmade|step)).*(\bpouf\b|ottoman|footstool|beanbag)/, file: 'pouf.glb', metres: 0.55 },
  { re: /stained.?glass (lamp|light)|tiffany lamp/, file: 'stained-glass-lamp.glb', metres: 0.6 },
  { re: /barn lamp|pendant lamp|hanging lamp|ceiling lamp/, file: 'barn-lamp.glb', metres: 0.36 },
  { re: /desk lamp|table lamp|reading lamp|floor lamp|\blamp\b(?!.*(post|head|socket|holder|shade|cord|kit))/, file: 'table-lamp.glb', metres: 0.5 },
  // a 4 m column, the standard height for a pedestrian and residential street lantern (was 2.6 m)
  { re: /lamp ?post|street ?lamp|street ?light|lantern post/, file: 'street-lantern.glb', metres: 4.0 },
  { re: /^(?!.*magnet).*(fridge|refrigerator|freezer|cooler cabinet)/, file: 'fridge.glb', metres: 2.0 },
  { re: /house ?plant|potted plant|pot plant|plant pot|\bfern\b|indoor plant/, file: 'house-plant.glb', metres: 0.75 },
  // an empty painted pottery vase (Casa Luz, js/lahollywood.js) before the vase of flowers; Blender, CC0
  { re: /^(?!.*(flowers?|bouquet|glass|roses|tulips|lilies)).*(ceramic|tile|talavera|painted|pottery|porcelain|clay|stoneware) vases?\b/, file: 'items/ceramic-vase.glb', metres: 0.26 },
  { re: /^(?!.*(seed|bulb|press|\bpot\b|planter|\bbed\b|hand-?blown|glass vase|printed|shards|turned|blank)).*(\bvase\b|bouquet|\bflowers?\b)/, file: 'vase-of-flowers.glb', metres: 0.35 },
  { re: /candle/, file: 'candle-holder.glb', metres: 0.32 },
  { re: /traffic cone|safety cone|\bpylons?\b/, file: 'traffic-cone.glb', metres: 0.7 },
  { re: /^(?!.*(snow|horse)).*(sneakers?|running shoes?|trainers\b|\bshoes?\b)/, file: 'sneaker.glb', metres: 0.3 },
  { re: /\bskull\b/, file: 'skull.glb', metres: 0.22 },
  // Made in Blender for the game (tools/blender/items/models/), original work, CC0
  { re: /^(?!.*(jack|sledge|drill|toy|hammock|rock breaker|mallet|hammer mill)).*\bhammer\b/, file: 'items/claw-hammer.glb', metres: 0.33 },
  { re: /^(?!.*(snow|toy|bucket|pail|sand|excavator|power|steam|loader)).*\b(shovel|spade)\b/, file: 'items/shovel.glb', metres: 1.3 },
  { re: /^(?!.*(chain|circular|table|band|mitre|miter|jig|reciprocating|scroll|hole|blade|horse|buck|dust|power|mill)).*\b(hand ?saw|saw)\b/, file: 'items/hand-saw.glb', metres: 0.66 },
  { re: /^(?!.*(\bbits?\b|press|\brig\b|hammer|bench|pillar|core|auger|post.hole|rock|blast|quarry|drilling|sergeant|fire drill|seed drill|air drill)).*\bdrill\b/, file: 'items/cordless-drill.glb', metres: 0.26 },
  { re: /^(?!.*(pick ?axe?|ice ?axe?|throwing|toy|axle)).*(\baxe\b|hatchet)/, file: 'items/axe.glb', metres: 0.76 },
  { re: /^(?!.*(radio|space|toy|pocket|spyglass|lens|mount\b)).*telescope/, file: 'items/telescope.glb', metres: 1.4 },
  { re: /^(?!.*(bulb|lamp|light|\bled\b|tungsten)).*filament/, file: 'items/filament-spool.glb', metres: 0.2 },
  { re: /^(?!.*(surf|board|bird|red kite|black kite|string|line|reel|kit\b)).*\bkites?\b/, file: 'items/box-kite.glb', metres: 0.9 },
  { re: /^(?!.*(ramp|park|helmet|rack|sticker|shoe)).*skate ?board/, file: 'items/skateboard.glb', metres: 0.8 },
  { re: /juggling balls?|set of juggling\b|juggling set/, file: 'items/juggling-balls.glb', metres: 0.14 },
  { re: /watering can|sprinkling can/, file: 'items/watering-can.glb', metres: 0.54 },
  { re: /snow ?shoes?/, file: 'items/snowshoes.glb', metres: 0.77 },
  { re: /^(?!.*(\bbags?\b|sack|tray|bird ?seed|drill|bomb|bulk)).*(seed packet|packets? of .*seeds?|seeds? packet|pack(et)?s? of .*seeds?)/, file: 'items/seed-packet.glb', metres: 0.14 },
  { re: /soldering (iron|station|pen)/, file: 'items/soldering-iron.glb', metres: 0.23 },
  { re: /^(?!.*(jump|skipping|tow|swing|ladder)).*(climbing rope|rope and carabiners?|coil of rope|rope coil|dynamic rope)/, file: 'items/climbing-rope.glb', metres: 0.36, whole: /rope and (some |two |a )?carabiners?/ },
  { re: /chalk bag|climbing chalk|chalk ball|bag of chalk|gym chalk/, file: 'items/chalk-bag.glb', metres: 0.17 },
  { re: /^(?!.*(gun|booth|mask|stand|bottle)).*(spray ?paint|spray can|aerosol (paint|can)|can of spray)/, file: 'items/spray-paint.glb', metres: 0.2 },
  { re: /^(?!.*microscope).*(binoculars|field glasses|opera glasses)/, file: 'items/binoculars.glb', metres: 0.15 },
  { re: /^(?!.*(drawing|geometry|compasses|rose|\bapp\b|moral|plant)).*\bcompass\b/, file: 'items/compass.glb', metres: 0.1 },
  { re: /^(?!.*(holder|rack|stand)).*(fishing (rod|pole)|fly rod|spinning rod|casting rod)/, file: 'items/fishing-rod.glb', metres: 2.1 },
  { re: /ukulele|\buke\b/, file: 'items/ukulele.glb', metres: 0.53 },
  // treats and birdseed come in a small pouch; fertiliser, compost and feed in a big sack
  { re: /\b(bags?|sacks?|pouch(es)?|packs?) of .*(dog treats|cat treats|\btreats\b|bird ?seed|catnip|kibble)/, file: 'items/treat-pouch.glb', metres: 0.3 },
  { re: /^(?!.*(sand|gravel|cement|concrete|clay|rice|flour|sugar|chalk|chips|\bice\b|\btea\b|coffee|candy|marbles?|nails|screws|tools?|golf|sleeping|bean ?bag|tote|back ?pack|shopping)).*\b(bags?|sacks?) of .*(fertili[sz]er|compost|potting (soil|mix)|\bsoil\b|mulch|\bfeed\b|grain|oats|seeds?|dog food|cat food)/, file: 'items/feed-sack.glb', metres: 0.65 },
  { re: /^(?!.*(milk|plastic|egg|\bdog\b|\bpet\b|training|toy|bike|apple ?crate)).*\bcrates?\b/, file: 'items/wooden-crate.glb', metres: 0.62 },
  { re: /\b(box|carton|pack|tub)(es|s)? of .*(screws|nails|bolts|washers|\bnuts\b|tacks|staples|fasteners|rivets)/, file: 'items/fastener-box.glb', metres: 0.125 },
  { re: /^(?!.*(shot|rack|warmer|\btea\b)).*\bmugs?\b/, file: 'items/mug.glb', metres: 0.12 },
  { re: /snow ?globes?/, file: 'items/snow-globe.glb', metres: 0.11 },
  { re: /beach ?balls?/, file: 'items/beach-ball.glb', metres: 0.4 },
  { re: /^(?!.*(water|wine|\bair\b|evaporative|cabinet|cpu)).*\b(coolers?|cool ?box|ice ?chest)\b/, file: 'items/cooler.glb', metres: 0.46 },
  { re: /^(?!.*(cocktail|drink|toy)).*((beach|patio|sun|market) umbrella|parasol)/, file: 'items/beach-umbrella.glb', metres: 2.0 },
  { re: /sand (bucket|pail)|bucket and spade|pail and (shovel|spade)|beach (bucket|pail)/, file: 'items/sand-bucket.glb', metres: 0.26, whole: /(bucket|pail) and (an? )?(spade|shovel)/ },
  { re: /^(?!.*(rack|stand|stamp)).*post ?cards?/, file: 'items/postcards.glb', metres: 0.19 },
  { re: /surf ?wax|board wax|bar of wax/, file: 'items/surf-wax.glb', metres: 0.09 },
  { re: /\byo-?yos?\b/, file: 'items/yo-yo.glb', metres: 0.12 },
  { re: /kaleidoscope/, file: 'items/kaleidoscope.glb', metres: 0.25 },
  { re: /tool ?box|tool chest/, file: 'items/toolbox.glb', metres: 0.5 },
  { re: /jerry ?cans?|(fuel|gas|petrol) cans?|cans? of (diesel|gas|gasoline|petrol|fuel)/, file: 'items/jerry-can.glb', metres: 0.475 },
  { re: /^(?!.*(post|street|sky|paper|chinese|jack|magic|festival)).*\blanterns?\b/, file: 'items/lantern.glb', metres: 0.3 },
  { re: /^(?!.*\bbees?\b).*\bdrones?\b/, file: 'items/camera-drone.glb', metres: 0.21 },
  { re: /thermos|vacuum flask|insulated (flask|bottle)/, file: 'items/thermos.glb', metres: 0.3 },
  { re: /^(?!.*(e-?book|audio ?book|book ?club|booking|book ?(shelf|shelves|case|end|mark|store|let|stand))).*\bbooks?\b/, file: 'items/book.glb', metres: 0.24 },
  { re: /(bluetooth|portable|wireless|little|mini|pocket) speakers?/, file: 'items/bluetooth-speaker.glb', metres: 0.2 },
  { re: /(handheld|portable|retro|pocket) (video )?(game |games |gaming )?(console|game\b)/, file: 'items/game-console.glb', metres: 0.16 },
  { re: /^(?!.*(box|\bbeds?\b|raised|hanging|window|seed)).*(terracotta (planter|pot)|flower ?pots?|clay pots?|\bplanters?\b)/, file: 'items/terracotta-planter.glb', metres: 0.2 },
  { re: /^(?!.*\b(car|truck|tractor)\b).*((pack|packet|box|set|card) of .*batter(y|ies)|\b(aa|aaa) batter(y|ies))/, file: 'items/battery-pack.glb', metres: 0.16 },
  { re: /^(?!.*(rack|hook|rail|paper)).*\btowels?\b/, file: 'items/beach-towel.glb', metres: 0.78 },
  { re: /water ?colou?r (paint )?(set|paints|box|tin|kit)|paint (set|box|tin)\b|set of water ?colou?rs/, file: 'items/watercolour-set.glb', metres: 0.21 },
  { re: /wind-?up (frog|toy)|clockwork (frog|toy)|tin frog/, file: 'items/wind-up-frog.glb', metres: 0.08 },
  { re: /puzzle cubes?|3d puzzle|wooden puzzle|cube puzzle/, file: 'items/puzzle-cube.glb', metres: 0.06 },
  { re: /^(?!.*(stand|boom arm)).*(field (microphone|mic|recorder)|shotgun mic|\bmicrophones?\b|\bmic\b)/, file: 'items/field-microphone.glb', metres: 0.3 },
  { re: /^(?!.*(kettle|wolf|tin whistle|penny whistle|steam)).*\bwhistles?\b/, file: 'items/whistle.glb', metres: 0.06 },
  { re: /clapper ?board|(film|movie) slate/, file: 'items/clapperboard.glb', metres: 0.21 },
  { re: /^(?!.*(bottle|lens|screw|fuel|tank|knee|hub|swim|shower|\bice\b)).*\b(ball|baseball|trucker|peaked|golf) ?caps?\b/, file: 'items/ball-cap.glb', metres: 0.26 },
  // LA shop goods (js/lacoast.js, js/lahollywood.js)
  { re: /^(?!.*skate).*(surf ?boards?|longboard|shortboard)/, file: 'items/surfboard.glb', metres: 2.74 },
  { re: /boogie ?boards?|body ?boards?/, file: 'items/boogie-board.glb', metres: 1.23 },
  { re: /\bt-?shirts?\b|\btee ?shirts?\b/, file: 'items/t-shirt.glb', metres: 0.3 },
  { re: /^(?!.*(electric|horse|fire|emergency|space)).*\b(blankets?|quilts?|afghans?)\b/, file: 'items/throw-blanket.glb', metres: 0.45 },
  { re: /^(?!.*(door ?mat|yoga)).*(rolled(-| )?(up )?(\w+ )?(rug|carpet)|(rug|carpet) roll\b|roll of (rug|carpet))/, file: 'items/rolled-rug.glb', metres: 1.6 },
  { re: /\b(rugs?|door ?mats?)\b/, file: 'items/rug.glb', metres: 1.58 },
  { re: /(fridge|star|souvenir|refrigerator) magnets?/, file: 'items/star-magnet.glb', metres: 0.06 },
  { re: /\blures?\b|fishing spoon|spinner bait/, file: 'items/pier-lure.glb', metres: 0.113 },
  { re: /fedoras?|trilby|panama hat|\btop hats?|(cowboy|ranger|trail|sun|bucket) hats?/, file: 'items/fedora.glb', metres: 0.32 },
  { re: /^(?!.*(holo|spy|welding|helmet|face|\bcar\b)).*\bvisors?\b/, file: 'items/sun-visor.glb', metres: 0.275 },
  { re: /\bscar(f|ves)\b|neckerchief|bandanas?/, file: 'items/scarf.glb', metres: 0.33 },
  { re: /head ?phones|headsets?|ear ?muffs/, file: 'items/headphones.glb', metres: 0.19 },
  { re: /^(?!.*(watch ?tower|watchman|bird ?watch|night watch|watch ?dog)).*(smart ?watch(es)?|fitness tracker|wrist ?watch(es)?|\bwatch(es)?\b)/, file: 'items/smartwatch.glb', metres: 0.244 },
  // furniture and containers that had no drawn model (they showed as a 21 cm box)
  { re: /work ?bench(es)?/, file: 'items/workbench.glb', metres: 1.5 },
  { re: /^(?!.*(book|wall shelf|floating|bracket)).*(shelving( unit)?|shelf unit|\bshel(f|ves)\b|storage rack)/, file: 'items/shelving-unit.glb', metres: 1.8 },
  { re: /^(?!.*(flower|raised|garden|seed|river|\bsea\b|truck|bug|bedside|bedroom|bedding|sheet|reed)).*\bbeds?\b/, file: 'items/bed.glb', metres: 2.03 },
  { re: /^(?!.*(wheelie|litter)).*(trash ?cans?|rubbish bins?|pedal bins?|waste ?(bin|basket)s?|garbage cans?|\bdustbins?)/, file: 'items/trash-can.glb', metres: 0.65 },
  { re: /wheelie ?bins?|recycling bins?|garbage carts?|compost bins?/, file: 'items/wheelie-bin.glb', metres: 1.05 },
  { re: /hydrants?/, file: 'items/fire-hydrant.glb', metres: 0.82 },
  { re: /^(?!.*(\bgun\b|rain ?barrel|\boil\b|fuel|drum)).*\b(barrels?|casks?|kegs?)\b/, file: 'items/barrel.glb', metres: 0.88 },
  { re: /^(?!.*studio).*(wardrobes?|armoires?|clothes cupboard)/, file: 'items/wardrobe.glb', metres: 2.0 },
  { re: /washing machines?|washer.dryer|tumble dryer|clothes dryer|laundry machine/, file: 'items/washing-machine.glb', metres: 0.85 },
  // one 10 ft length of 2 in. schedule-40 steel pipe, as the mast kit asks for
  { re: /^(?!.*(culvert|vent|intake|insulation|flange|elbow|warmer|blow|copper|pvc|\babs\b|hdpe|plastic|foam|organ|tobacco)).*(?=.*\b(steel|galvani[sz]ed|iron|mast)\b).*\bpipes?\b/, file: 'items/steel-pipe.glb', metres: 3.05 },
  // the things most often in his hands that were still a stand-in (sizes and sources: each script in
  // tools/blender/items/models/)
  { re: /^(?!.*(rack|holder|stove|splitter|wedge)).*\bfirewood\b/, file: 'items/split-firewood.glb', metres: 0.48, keep: true },
  { re: /tote of (workshop )?supplies|supply tote/, file: 'items/supply-tote.glb', metres: 0.457, keep: true },
  { re: /^(an? |the |some )?(set of |pair of |spare )*((car|truck|van|vehicle|ignition) )?keys?$/, file: 'items/car-keys.glb', metres: 0.159, keep: true },
  { re: /^(?!.*(ramen|noodle|spoon|ladle|\bpots?\b|\bcans?\b|\bmix\b|bowls$)).*\bsoup\b/, file: 'items/soup-bowl.glb', metres: 0.212, keep: true },
  { re: /slices? of (\w+ ){0,2}pie\b|\bpie slices?\b/, file: 'items/pie-slice.glb', metres: 0.114, keep: true },
  { re: /^(?!.*(jet|water|boots?|goggles|\bwax\b|lift|rack|helmet|jacket|pants|mask|suit|resort|binding)).*\bskis\b/, file: 'items/cross-country-skis.glb', metres: 1.97, whole: /skis and (ski )?poles/ },
  { re: /baseball glove|catcher'?s mitt|fielding glove|ball glove/, file: 'items/baseball-glove.glb', metres: 0.317 },
  { re: /weld(ing|er'?s) (gloves|gauntlets|mitts)/, file: 'items/welding-gloves.glb', metres: 0.298 },
  { re: /(heat.?resistant|heat|kevlar) (heat )?gloves/, file: 'items/heat-gloves.glb', metres: 0.307 },
  { re: /cut.?resistant gloves/, file: 'items/cut-gloves.glb', metres: 0.237 },
  { re: /(leather )?work gloves/, file: 'items/leather-gloves.glb', metres: 0.253 },
  { re: /^(?!.*\blead\b).*(\btig torch\b|tig welding torch)/, file: 'items/tig-torch.glb', metres: 0.202 },
  { re: /^(?!.*(sticks?|\bbags?\b|chocolate)).*\bpretzels?\b/, file: 'items/soft-pretzel.glb', metres: 0.155 },
  { re: /^(?!.*(sauce|seasoning|shells?|\bkit\b)).*\btacos?\b/, file: 'items/fish-tacos.glb', metres: 0.2 },
  // LA's food trucks and stalls (js/ladowntown.js, js/lacoast.js)
  { re: /^a print scraper$/, file: 'items/print-scraper.glb', metres: 0.205 },   // (on the 3D printer's bench, js/printer.js)
  { re: /\bcorn ?dogs?\b/, file: 'items/corn-dog.glb', metres: 0.216 },
  { re: /\bfunnel cakes?\b/, file: 'items/funnel-cake.glb', metres: 0.229 },
  { re: /^(?!.*(\bbowls?\b|spinner|dressing|tongs|servers?|\bforks?\b|seeds?|\bkit\b)).*\bsalads?\b/, file: 'items/salad-bowl.glb', metres: 0.185 },
  { re: /^(?!.*(\bpans?\b|maker|\bmix\b|spreader|paper|myrtle|bandage)).*\bcr[eê]pes?\b/, file: 'items/crepe-cone.glb', metres: 0.197 },
  // the oil change (js/maintenance.js) and the boardwalk's ice cream (js/lacoast.js)
  { re: /combination wrench(?!( |-)?(set|es))/, file: 'items/combination-wrench.glb', metres: 0.318 },
  { re: /(oil )?filter wrench/, file: 'items/filter-wrench.glb', metres: 0.34 },
  { re: /^(?!.*wrench).*heavy-duty (engine )?oil filter/, file: 'items/hd-oil-filter.glb', metres: 0.299 },
  { re: /jug of (\w+[- ]){0,3}(engine|motor) oil|(engine|motor) oil jug/, file: 'items/oil-jug.glb', metres: 0.327 },
  { re: /^(?!.*(cake|web)).*\bfunnels?\b/, file: 'items/oil-funnel.glb', metres: 0.22 },
  { re: /\bdipstick\b/, file: 'items/engine-dipstick.glb', metres: 0.6 },
  { re: /oil drain (pan|caddy)|drain caddy/, file: 'items/oil-drain-pan.glb', metres: 0.876 },
  { re: /waste oil drum|drum of (waste|used) oil/, file: 'items/oil-drum.glb', metres: 0.876 },
  { re: /wheel chocks?/, file: 'items/wheel-chock.glb', metres: 0.254 },
  { re: /^(?=.*\bmint\b).*(ice cream|waffle|sugar) cones?\b/, file: 'items/ice-cream-cone-mint.glb', metres: 0.166 },
  { re: /^(?!.*(maker|holder|box)).*(ice cream|waffle|sugar) cones?\b/, file: 'items/ice-cream-cone-strawberry.glb', metres: 0.166 },
  { re: /\bmint\b.*(ice cream |chip )cups?\b|ice cream cups?\b.*\bmint\b/, file: 'items/ice-cream-cup-mint.glb', metres: 0.104 },
  { re: /root beer floats?\b/, file: 'items/root-beer-float.glb', metres: 0.193 },
  // long and big things that had a stand-in at the wrong size (BUG-172)
  { re: /^(?!.*(camcorder|\bbag\b|\bcase\b|telescope|adapter|plate|with a tripod)).*\btripods?\b/, file: 'items/camera-tripod.glb', metres: 0.61 },
  { re: /^(?!.*(ping|pong|tennis|toy|life|holder|leash|board|double|kayak)).*((canoe|boat|wooden) paddles?|^(an? |the )?paddles?$)/, file: 'items/canoe-paddle.glb', metres: 1.449 },
  { re: /bamboo (poles?|canes?|rods?|staffs?|stakes?)\b/, file: 'items/bamboo-pole.glb', metres: 2.44 },
  { re: /^(?!.*(toy|mini|desk|bracket|holder|light)).*\bflag ?(poles?|staffs?)\b/, file: 'items/flag-pole.glb', metres: 1.83 },
  { re: /^(?!.*(bow\b|strings?|case|rosin|music|suite|concerto|record|stand)).*\bcellos?\b/, file: 'items/cello.glb', metres: 1.241 },
  { re: /^(?!.*(toy|mini)).*\b(crow ?bar|pry ?bar|wrecking bar)\b/, file: 'items/crowbar.glb', metres: 0.761 },
  // long-handled tools (held at full length, js/longtools.js)
  { re: /^(?!.*(toy|tractor|skid|hydraulic|mounted|parts|manual)).*\bpost ?(driver|pounder)\b/, file: 'items/post-driver.glb', metres: 1.099 },
  { re: /^(?!.*(hay|wheel|power|tractor|tow|leaf blower|handle)).*(asphalt|tarmac) rake\b|^(an? |the )?lute rake$/, file: 'items/asphalt-rake.glb', metres: 1.858 },
  { re: /^(?!.*(hay|wheel|power|tractor|tow|handle)).*(landscap(e|ing)|gravel|grading) rake\b/, file: 'items/landscape-rake.glb', metres: 1.695 },
  { re: /^(?!.*(hay|wheel|power|tractor|tow|handle|toy|sand|leaf)).*\brake\b/, file: 'items/garden-rake.glb', metres: 1.595 },
  { re: /^(?!.*(back|track|toy|handle|power|tractor)).*\bhoe\b/, file: 'items/garden-hoe.glb', metres: 1.492 },
  { re: /pitch ?fork|(hay|manure|stable) fork/, file: 'items/pitchfork.glb', metres: 1.4 },
  { re: /^(?!.*(rod|kit|tackle)).*(fishing|landing|dip|scoop) nets?\b/, file: 'items/fishing-net.glb', metres: 0.681 },
  { re: /^(?!.*(barbell|dumbbell|kettle|pepper|door|bike|bicycle|alarm|tower|church|diving|jar|cow|foundry|mou?ld)).*((brass|hand|school|dinner|desk) bells?\b)|^(an? |the )?bell$/, file: 'items/brass-bell.glb', metres: 0.171 },
  { re: /^(?!.*(milk|egg|\bdog\b|\bpet\b)).*plastic (storage |stacking )?crates?\b/, file: 'items/plastic-crate.glb', metres: 0.6 },
  // building sites and the farm
  { re: /^(?!.*(house|coop|\brun\b|feed|food|egg|roast|soup|wire|toy|rubber|ration)).*(\bhens?\b|\bpullets?\b|(live|laying) chickens?)/, file: 'items/hen.glb', metres: 0.49 },
  { re: /^(?!.*baler).*(bale )?net ?wrap/, file: 'items/net-wrap.glb', metres: 1.242 },
  { re: /steel columns?/, file: 'items/steel-columns-stair.glb', metres: 4.01, whole: /columns? and (an? )?(steel )?stairs?/ },
  { re: /^(?!.*(toy|crane)).*(steel (edge )?girders?|\bgirders?\b)/, file: 'items/steel-girders.glb', metres: 16 },
  { re: /(railing|guard ?rail) sections?|steel railings?/, file: 'items/steel-railing.glb', metres: 1.5 },
  { re: /\bpilings?\b/, file: 'items/timber-piling.glb', metres: 3.0 },
  { re: /(grade|survey) stakes/, file: 'items/grade-stakes.glb', metres: 0.621, whole: /stakes and (lath|flagging)/ },
  { re: /^(?!.*(truck|load|powder)).*\bbags? of (\w+[- ]){0,2}(concrete|cement|mortar)\b/, file: 'items/concrete-bag.glb', metres: 0.483 },
  { re: /(herbicide|insecticide|fungicide).*\btote\b/, file: 'items/chemical-tote.glb', metres: 0.66 },
  { re: /^(?!.*(baler|wrap|wagon|spear|twine)).*(round[- ]bales?|round hay bales?)\b/, file: 'items/round-bale.glb', metres: 1.524 },
  { re: /\b(layer|grower|starter|dairy) ration\b/, file: 'items/feed-sack.glb', metres: 0.65 },
  { re: /^egg flat$/, file: 'items/egg-flat.glb', metres: 0.31 },
  { re: /^hen feed hopper$/, file: 'items/hen-hopper.glb', metres: 1.217 },
  { re: /^nest egg tray$/, file: 'items/nest-egg-tray.glb', metres: 2.304 },
  // the pier stalls and the surf shop name these by a word (js/lacoast.js)
  { re: /^souvenir$/, file: 'items/pier-lure.glb', metres: 0.113 },
  { re: /^wax$/, file: 'items/surf-wax.glb', metres: 0.09 },
  { re: /^(?!.*(soil|drum|trash|waste|garbage|hand tamper)).*(compactor|\btamper\b)/, file: 'buildings/push-compactor.glb', metres: 1.089 },
  { re: /\b(road|walk.?behind|pedestrian) roller\b/, file: 'buildings/push-roller.glb', metres: 2.195 },
  { re: /wheel ?barrows?/, file: 'items/wheelbarrow.glb', metres: 1.46 }
];
const REAL_MODEL_DIR = 'assets/models/';

const realModelFiles = new Map(); // file -> { scene, promise, failed }
let realModelLoader = null;

// Which real model, if any, is this item?
function realModelEntry(lower) {
      if (typeof vehicleTypeFor === 'function' && vehicleTypeFor(lower)) return null; // vehicles keep their seats and moving parts
      if (/^(parts kit|tools for)\b/.test(lower)) return null; // a crate, whatever is in it
      return REAL_MODELS.find(e => e.re.test(lower)) || null;
    }

// Files load only when something that uses them is built (the Storehouse and Museum build their
// models only while the camera is near, js/perf.js), at most two at a time, and only the most
// recently used REAL_MODEL_KEEP stay in memory.
const REAL_MODEL_LOADS_AT_ONCE = 2;
const REAL_MODEL_KEEP = 14;
// One asked for a moment ago is kept however many there are: with 14 others on show it was forgotten in the very moment it was there, before whoever
// had asked for it could take it, and he ate nothing, or the whole loaf (BUG-689)
const REAL_MODEL_FRESH_MS = 120000;
const realModelQueue = [];
let realModelLoading = 0;

// Load a model file once; later calls share the same promise
function loadRealModelFile(entry) {
      let rec = realModelFiles.get(entry.file);
      if (rec) { rec.usedAt = Date.now(); return rec.promise; }
      rec = { scene: null, failed: false, promise: null, usedAt: Date.now() };
      realModelFiles.set(entry.file, rec);
      if (typeof THREE.GLTFLoader !== 'function') {
        rec.failed = true;
        rec.promise = Promise.resolve(null);
        return rec.promise;
      }
      if (!realModelLoader) realModelLoader = new THREE.GLTFLoader();
      rec.promise = new Promise(resolve => {
        realModelQueue.push(() => realModelLoader.load(REAL_MODEL_DIR + entry.file, gltf => {
          const model = normaliseRealModel(gltf.scene, entry);
          if (typeof surfaceRealModel === 'function') surfaceRealModel(model, entry.file);
          const ready = warm => {
            rec.warm = warm;
            rec.scene = model; rec.usedAt = Date.now();
            resolve(model);
            document.dispatchEvent(new CustomEvent('kelo-real-model', { detail: { file: entry.file } }));
            realModelLoadDone();
          };
          // (its shaders and pictures first, js/shaderwarm.js: the drawn model stands in meanwhile)
          if (typeof shaderWarmModel === 'function') shaderWarmModel(model, realModelMaterial).then(ready, () => ready(null));
          else ready(null);
        }, undefined, () => {
          // A missing or blocked file just means the drawn model stays
          rec.failed = true;
          resolve(null);
          realModelLoadDone();
        }));
        startRealModelLoads();
      });
      return rec.promise;
    }

function startRealModelLoads() {
      while (realModelLoading < (typeof modelLoadsAtOnce === 'function' ? modelLoadsAtOnce(REAL_MODEL_LOADS_AT_ONCE) : REAL_MODEL_LOADS_AT_ONCE) && realModelQueue.length) {
        realModelLoading++;
        realModelQueue.shift()();
      }
    }

function realModelLoadDone() {
      realModelLoading = Math.max(0, realModelLoading - 1);
      startRealModelLoads();
      trimRealModelCache();
    }

// Forget the least recently used files beyond REAL_MODEL_KEEP, but never one that is still on show
// somewhere in the world (it would just be loaded again next time it is needed)
function trimRealModelCache() {
      const loaded = [...realModelFiles.entries()].filter(([, r]) => r.scene);
      if (loaded.length <= REAL_MODEL_KEEP || typeof scene === 'undefined' || !scene) return;
      const inUse = new Set();
      scene.traverse(o => { if (o.userData && o.userData.realModelFile) inUse.add(o.userData.realModelFile); });
      const kept = new Set(REAL_MODELS.filter(e => e.keep).map(e => e.file));
      loaded.filter(([file, r]) => !inUse.has(file) && !kept.has(file) && Date.now() - r.usedAt > REAL_MODEL_FRESH_MS).sort((a, b) => a[1].usedAt - b[1].usedAt)
        .slice(0, loaded.length - REAL_MODEL_KEEP)
        .forEach(([file, r]) => {
          r.scene.traverse(o => {
            if (!o.isMesh) return;
            o.geometry.dispose();
            (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
              ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap'].forEach(k => { if (m[k]) m[k].dispose(); });
              m.dispose();
            });
          });
          (r.warm || []).forEach(m => m.dispose());
          realModelFiles.delete(file);
        });
    }

// Scale the loaded model so its longest side is the real thing's size in metres,
// stand it on y = 0 and centre it, so it sits where the drawn model sat.
function normaliseRealModel(root, entry) {
      if (entry.turn) root.rotation.y = entry.turn;
      root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3(), centre = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(centre);
      const s = entry.metres / (Math.max(size.x, size.y, size.z) || 1);
      const holder = new THREE.Group();
      root.position.set(-centre.x, -box.min.y, -centre.z).add(root.position);
      holder.add(root);
      holder.scale.setScalar(s);
      const out = new THREE.Group();
      out.add(holder);
      out.traverse(o => {
        if (!o.isMesh) return;
        o.castShadow = true;
        o.receiveShadow = true;
        o.userData.realModel = true; // applyMaterialLook leaves these alone
        o.userData.sharedGeometry = true; // every copy shares it, so it is never thrown away
      });
      return out;
    }

// glTF colours are linear, while the game's shaders read every colour as sRGB (js/lighting.js), so a
// loaded model's materials opt out of that conversion. Its colour textures are sRGB pictures, decoded
// the way the rest of the game's pictures are (keloPictureTexture).
function matchRendererEncoding(material) {
      material.defines = Object.assign({}, material.defines, { KELO_LINEAR_COLORS: '' });
      ['map', 'emissiveMap'].forEach(k => keloPictureTexture(material[k]));
      material.needsUpdate = true;
    }

// The material one copy of a loaded model is drawn with
function realModelMaterial(from) {
      const m = from.clone();
      matchRendererEncoding(m);
      if (m.userData.surface && typeof surfaceDress === 'function') surfaceDress(m, m.userData.surface);
      // Polished metal needs something to reflect, or it renders nearly black
      if (m.metalness > 0.3 && !m.envMap && typeof materialReflections === 'function') {
        m.envMap = materialReflections();
        m.envMapIntensity = 1;
      }
      return m;
    }

// A copy of a loaded model with its own materials (so fading or tinting one copy leaves the rest alone)
function copyRealModel(scene) {
      const copy = scene.clone(true);
      copy.traverse(o => {
        if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(realModelMaterial) : realModelMaterial(o.material);
      });
      copy.userData.realModel = true;
      return copy;
    }

// Swap the drawn model inside a wrapper for the real one
function putRealModelIn(wrapper, scene) {
      const drawn = wrapper.userData.drawnModel;
      if (drawn && drawn.parent === wrapper) {
        wrapper.remove(drawn);
        drawn.traverse(o => { if (o.geometry && !o.userData.sharedGeometry) o.geometry.dispose(); });
      }
      wrapper.userData.drawnModel = null;
      wrapper.add(copyRealModel(scene));
      if (wrapper.userData.brokenAs && typeof brokenLook === 'function') brokenLook(wrapper, wrapper.userData.brokenAs); // (js/breakage.js)
      wrapper.userData.realModelPending = null;
    }

// Called by singleItemModel with the drawn model. Returns the drawn model untouched when there is
// no real one; otherwise a realSize wrapper that holds the drawn model now and the real one once loaded.
function withRealModel(lower, drawn) {
      const entry = realModelEntry(lower);
      if (!entry) return drawn;
      const rec = realModelFiles.get(entry.file);
      if (rec && rec.failed) return drawn;
      if (rec) rec.usedAt = Date.now();
      const wrapper = realSize(new THREE.Group());
      wrapper.userData.realModelFile = entry.file;
      if (rec && rec.scene) {
        putRealModelIn(wrapper, rec.scene);
        return wrapper;
      }
      // Until it loads, the drawn model stands in at the same real size
      const box = new THREE.Box3().setFromObject(drawn);
      const size = new THREE.Vector3();
      box.getSize(size);
      const longest = Math.max(size.x, size.y, size.z);
      if (longest > 0) drawn.scale.multiplyScalar(entry.metres / longest);
      wrapper.userData.drawnModel = drawn;
      // (a shape that only stands for "some thing" is never shown while the real one is on its way)
      if (typeof ITEM_MODEL_RULES !== 'undefined' && !ITEM_MODEL_RULES.some(([re]) => re.test(lower))) drawn.visible = false;
      wrapper.add(drawn);
      wrapper.userData.realModelPending = loadRealModelFile(entry).then(scene => {
        if (scene) putRealModelIn(wrapper, scene);
        else { wrapper.userData.realModelPending = null; drawn.visible = true; }
        return scene;
      });
      return wrapper;
    }

// Is anything inside this model still waiting for its real model? (thumbnails wait and redraw)
function realModelsPending(model) {
      const waits = [];
      model.traverse(o => { if (o.userData && o.userData.realModelPending) waits.push(o.userData.realModelPending); });
      return waits.length ? Promise.all(waits) : null;
    }

// Load an item's real model ahead of time (for pictures taken once, like a shop listing's photo)
function preloadRealModel(name) {
      const entry = realModelEntry(String(name || '').toLowerCase());
      return entry ? loadRealModelFile(entry) : Promise.resolve(null);
    }

// The models he holds most, fetched well after the world is up (they are no part of the first load)
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('load', () => {
  setTimeout(() => REAL_MODELS.filter(e => e.keep).forEach(e => loadRealModelFile(e)), 25000);
});
