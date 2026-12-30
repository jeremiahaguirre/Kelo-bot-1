// Kelo-bot-1 — js/lastudio.js
// The studio lot (sheets C-102 and C-103) and Kelo-1's acting career.
// North block: Art Deco security gatehouse and vehicle gates on Beachfront Boulevard, the casting and
// production offices (a lobby with the casting board, an audition room), costume and make-up, the camera
// and grip equipment store, the equipment yard (light towers, crane, real-size grip/generator trucks),
// the scenic shop and prop storage, and the backlot street sets (false fronts round a square where
// exterior scenes are filmed). South block: three sound stages with sound-proof doors, concrete access
// ramps and red "rolling" lights; Stage 2 is fitted out inside (lighting grid, Fresnel spots on stands,
// two cameras, a boom, the director's chair, video village and the set of the day).
//
// Acting career: Kelo-1 progresses from Background Extra -> Day Player -> Supporting Cast -> Featured
// Lead -> Award-Nominated Star (earning an indie feature lead and a Hollywood Walk of Fame star). He
// reads the casting notices, auditions on a mark (stretch roles can earn a callback + craft instead of
// an automatic part), goes through costume and make-up, then shoots on Stage 2 or the Backlot Street
// Sets. Each wrapped shoot pays once (walletEarn) and hangs a live-lit poster in his Museum.
// Career state: state.la.career (migrated lazily from state.la.roles on old saves without double pay).

const LA_ACTING_RANKS = [
  { rank: 0, title: 'Background Extra', credits: 0, distinct: 0, payBonus: 0, perk: 'Commercials & backlot crowd calls' },
  { rank: 1, title: 'Day Player', credits: 3, distinct: 2, payBonus: 0.15, perk: '+15% acting fees · Drama, Western & Adventure roles' },
  { rank: 2, title: 'Supporting Cast', credits: 6, distinct: 4, payBonus: 0.30, perk: '+30% acting fees · Noir, Musical & Sci-Fi roles' },
  { rank: 3, title: 'Featured Lead', credits: 9, distinct: 6, payBonus: 0.50, perk: '+50% acting fees · Spy & Backlot Thriller leads' },
  { rank: 4, title: 'Award-Nominated Star', credits: 11, distinct: 8, payBonus: 0.75, perk: '+75% acting fees · Indie Feature lead & Walk of Fame Star' }
];

// The roles on offer (made-up productions). minRank: career rank required (stretch auditions open 1 rank up).
// location: 'stage2' | 'backlot'; backdrop (for backlot): which false front on the backlot square.
const LA_ROLES = [
  { id: 'cafe_extra', title: 'Coffee House Crowd', genre: 'Commercial', set: 'cafe_extra', minRank: 0, location: 'backlot', backdrop: 'DINER', fee: 220, poster: ['#451a03', '#fcd34d'],
    notice: 'EXTRA CALL · "Coffee House Crowd" (Backlot) · a friendly robot ordering espresso on a sunny street',
    beats: [{ mark: 0, act: 'greet', line: 'Morning! One oat-oil latte for the patio table, please.' }, { mark: 1, act: 'inspect', line: 'Best street-corner aroma in all of Los Angeles.' }, { mark: 2, act: 'celebrate', line: 'Cheers to a bright start on the boulevard!' }],
    scripts: [
      [{ mark: 0, act: 'greet', line: 'Morning! One oat-oil latte for the patio table, please.' }, { mark: 1, act: 'inspect', line: 'Best street-corner aroma in all of Los Angeles.' }, { mark: 2, act: 'celebrate', line: 'Cheers to a bright start on the boulevard!' }],
      [{ mark: 0, act: 'think', line: 'Checking the menu board… croissant or cinnamon roll?' }, { mark: 1, act: 'water', line: 'Steady pour, not a single drop spilled on the sidewalk.' }, { mark: 2, act: 'greet', line: 'Save me a seat by the awning tomorrow!' }]
    ],
    costumes: [
      { label: 'barista cap & sunny amber scarf', makeup: 'warm sunlit blush', wear: [{ kind: 'cap', color: 0x78350f }, { kind: 'scarf', color: 0xf59e0b }, { kind: 'blush', color: 0xfb7185 }] },
      { label: 'cream street cap & espresso bow-tie', makeup: 'morning patio glow', wear: [{ kind: 'cap', color: 0xf5f5f4 }, { kind: 'bowtie', color: 0x451a03 }, { kind: 'blush', color: 0xfda4af }] }
    ] },
  { id: 'cereal', title: 'Sunny Crunch (commercial)', genre: 'Commercial', set: 'kitchen', minRank: 0, location: 'stage2', fee: 260, poster: ['#fde68a', '#dc2626'],
    notice: 'COMMERCIAL · a cheerful robot for a breakfast-cereal advert',
    beats: [{ mark: 0, act: 'greet', line: 'Good morning, world!' }, { mark: 1, act: 'water', line: 'Pour the milk — hear that sunny crunch!' }, { mark: 2, act: 'celebrate', line: 'Sunny Crunch! Breakfast that smiles back.' }],
    scripts: [
      [{ mark: 0, act: 'greet', line: 'Good morning, world!' }, { mark: 1, act: 'water', line: 'Pour the milk — hear that sunny crunch!' }, { mark: 2, act: 'celebrate', line: 'Sunny Crunch! Breakfast that smiles back.' }],
      [{ mark: 0, act: 'inspect', line: 'Wait… are those real honey-toasted stars?!' }, { mark: 1, act: 'paint', line: 'Every spoonful paints a smile on your day!' }, { mark: 2, act: 'celebrate', line: 'Grab a box of Sunny Crunch today!' }],
      [{ mark: 0, act: 'think', line: 'Need fuel for a big robot adventure?' }, { mark: 1, act: 'machine', line: 'One scoop, two scoops — power level maximum!' }, { mark: 2, act: 'greet', line: 'Start bright with Sunny Crunch!' }]
    ],
    costumes: [
      { label: 'sunny yellow cap & red bow-tie', makeup: 'rosy cheeks & gold star', wear: [{ kind: 'cap', color: 0xfacc15 }, { kind: 'bowtie', color: 0xdc2626 }, { kind: 'blush', color: 0xfb7185 }, { kind: 'star', color: 0xfde047 }] },
      { label: 'cherry-red cap & bright neckerchief', makeup: 'cheerful cheek blush', wear: [{ kind: 'cap', color: 0xdc2626 }, { kind: 'scarf', color: 0xfacc15 }, { kind: 'blush', color: 0xfda4af }] }
    ] },
  { id: 'diner', title: 'Diner at Dawn', genre: 'Drama', set: 'diner', minRank: 1, location: 'stage2', fee: 380, poster: ['#1f2937', '#f59e0b'],
    notice: 'DRAMA · "Diner at Dawn" · a quiet robot who orders coffee and changes a stranger\'s day',
    beats: [{ mark: 0, act: 'think', line: 'Coffee, black. Like the sky before sunrise.' }, { mark: 1, act: 'water', line: 'Morning. Let me top off your mug before you go.' }, { mark: 2, act: 'greet', line: 'Funny. I came in for coffee and stayed for the company.' }],
    scripts: [
      [{ mark: 0, act: 'think', line: 'Coffee, black. Like the sky before sunrise.' }, { mark: 1, act: 'water', line: 'Morning. Let me top off your mug before you go.' }, { mark: 2, act: 'greet', line: 'Funny. I came in for coffee and stayed for the company.' }],
      [{ mark: 0, act: 'inspect', line: 'Rain on the neon sign… and the pie case is still warm.' }, { mark: 1, act: 'greet', line: 'Pull up a stool. Nobody should eat breakfast alone.' }, { mark: 2, act: 'celebrate', line: 'To new friends and second cups!' }],
      [{ mark: 0, act: 'water', line: 'Two sugars, steady pour, and a quiet booth.' }, { mark: 1, act: 'think', line: 'You know, every regular here has a story.' }, { mark: 2, act: 'greet', line: 'See you tomorrow at six, pal.' }]
    ],
    costumes: [
      { label: 'cream diner cap & crimson neckerchief', makeup: 'warm cheek blush', wear: [{ kind: 'cap', color: 0xf5f5f4 }, { kind: 'scarf', color: 0xdc2626 }, { kind: 'blush', color: 0xfb7185 }] },
      { label: 'espresso cap & amber bow-tie', makeup: 'golden star freckle', wear: [{ kind: 'cap', color: 0x451a03 }, { kind: 'bowtie', color: 0xf59e0b }, { kind: 'star', color: 0xfde047 }] }
    ] },
  { id: 'saloon', title: 'Dust and Daylight', genre: 'Western', set: 'saloon', minRank: 1, location: 'backlot', backdrop: 'SALOON', fee: 450, poster: ['#3b1d0e', '#fbbf24'],
    notice: 'WESTERN · "Dust and Daylight" (Backlot) · a polite tin stranger rides into town',
    beats: [{ mark: 0, act: 'greet', line: 'Afternoon, folks. Name\'s Kelo.' }, { mark: 1, act: 'water', line: 'I\'m not here for trouble. Just a tall glass of milk.' }, { mark: 2, act: 'celebrate', line: 'Well, that settles it. Drinks are on me.' }],
    scripts: [
      [{ mark: 0, act: 'greet', line: 'Afternoon, folks. Name\'s Kelo.' }, { mark: 1, act: 'water', line: 'I\'m not here for trouble. Just a tall glass of milk.' }, { mark: 2, act: 'celebrate', line: 'Well, that settles it. Drinks are on me.' }],
      [{ mark: 0, act: 'inspect', line: 'High noon already, and my boots are full of canyon dust.' }, { mark: 1, act: 'think', line: 'A good sheriff listens before drawing conclusions.' }, { mark: 2, act: 'greet', line: 'Much obliged, partner. Ride safe!' }],
      [{ mark: 0, act: 'greet', line: 'Howdy, town! Heard you needed a steady hand.' }, { mark: 1, act: 'twist', line: 'Just tightening the stagecoach wheel for ya.' }, { mark: 2, act: 'celebrate', line: 'Yeehaw! Back on the trail!' }]
    ],
    costumes: [
      { label: 'saddle-brown hat & crimson bandana', makeup: 'sunlit cheek blush', wear: [{ kind: 'hat', color: 0x78350f, band: 0xfbbf24 }, { kind: 'bandana', color: 0xb91c1c }, { kind: 'blush', color: 0xfca5a5 }] },
      { label: 'tan trail hat & sheriff star badge', makeup: 'desert dust highlight', wear: [{ kind: 'hat', color: 0xa16207, band: 0x1c1917 }, { kind: 'badge', color: 0xfbbf24 }, { kind: 'bandana', color: 0x0f766e }] }
    ] },
  { id: 'forest', title: 'Valley of the Pines', genre: 'Adventure', set: 'forest', minRank: 1, location: 'stage2', fee: 430, poster: ['#064e3b', '#6ee7b7'],
    notice: 'ADVENTURE · "Valley of the Pines" · a trail-blazing robot charting an ancient redwood valley',
    beats: [{ mark: 0, act: 'inspect', line: 'These redwoods were standing before the first gears turned.' }, { mark: 1, act: 'greet', line: 'Look! The ridge trail opens right onto the river.' }, { mark: 2, act: 'celebrate', line: 'Mapped from canyon to crest — what a view!' }],
    scripts: [
      [{ mark: 0, act: 'inspect', line: 'These redwoods were standing before the first gears turned.' }, { mark: 1, act: 'greet', line: 'Look! The ridge trail opens right onto the river.' }, { mark: 2, act: 'celebrate', line: 'Mapped from canyon to crest — what a view!' }],
      [{ mark: 0, act: 'think', line: 'Compass points north… moss grows thick on the cedar bark.' }, { mark: 1, act: 'water', line: 'Fresh mountain spring water — cool and clear.' }, { mark: 2, act: 'celebrate', line: 'We found the lost lookout!' }],
      [{ mark: 0, act: 'paint', line: 'Sketching the pine-line horizon into my field journal.' }, { mark: 1, act: 'inspect', line: 'Eagle tracks by the wooden signpost!' }, { mark: 2, act: 'greet', line: 'Follow me up the pass, crew!' }]
    ],
    costumes: [
      { label: 'forest ranger hat & emerald bandana', makeup: 'outdoorsy cheek glow', wear: [{ kind: 'hat', color: 0x14532d, band: 0xd97706 }, { kind: 'bandana', color: 0x059669 }, { kind: 'blush', color: 0xfda4af }] },
      { label: 'explorer cap & trail-scout badge', makeup: 'pine-gold star emblem', wear: [{ kind: 'cap', color: 0x065f46 }, { kind: 'scarf', color: 0xd97706 }, { kind: 'badge', color: 0x34d399 }] }
    ] },
  { id: 'noir', title: 'Rain on Pier 4', genre: 'Noir', set: 'noir', minRank: 2, location: 'stage2', fee: 490, poster: ['#0f172a', '#94a3b8'],
    notice: 'NOIR · "Rain on Pier 4" · a rain-slicked detective robot with one last clue',
    beats: [{ mark: 0, act: 'think', line: 'The fog rolled in at midnight. So did the truth.' }, { mark: 1, act: 'inspect', line: 'A brass key, still warm from someone\'s pocket.' }, { mark: 2, act: 'greet', line: 'Case closed, harbor master. Tell the papers.' }],
    scripts: [
      [{ mark: 0, act: 'think', line: 'The fog rolled in at midnight. So did the truth.' }, { mark: 1, act: 'inspect', line: 'A brass key, still warm from someone\'s pocket.' }, { mark: 2, act: 'greet', line: 'Case closed, harbor master. Tell the papers.' }],
      [{ mark: 0, act: 'inspect', line: 'Footprints by the crate… size nine, heading for the ferry.' }, { mark: 1, act: 'think', line: 'Every shadow on Pier 4 hides an alibi.' }, { mark: 2, act: 'paint', line: 'Check the manifest — the missing ledger is right here.' }],
      [{ mark: 0, act: 'greet', line: 'Evening, chief. Long night on the docks.' }, { mark: 1, act: 'typeStand', line: 'Logging the final clue into my pocket notebook.' }, { mark: 2, act: 'celebrate', line: 'Mystery solved before dawn!' }]
    ],
    costumes: [
      { label: 'slate detective fedora & dark shades', makeup: 'noir shadow tint', wear: [{ kind: 'fedora', color: 0x1e293b, band: 0x64748b }, { kind: 'sunglasses', color: 0x0f172a }] },
      { label: 'charcoal fedora & trench scarf', makeup: 'silver detective pin', wear: [{ kind: 'fedora', color: 0x18181b, band: 0x94a3b8 }, { kind: 'scarf', color: 0x334155 }, { kind: 'badge', color: 0xcbd5e1 }] }
    ] },
  { id: 'roxy', title: 'Encore at the Roxy', genre: 'Musical', set: 'roxy', minRank: 2, location: 'stage2', fee: 470, poster: ['#4c0519', '#fb7185'],
    notice: 'MUSICAL · "Encore at the Roxy" · a tap-dancing stage robot stealing the spotlight',
    beats: [{ mark: 0, act: 'greet', line: 'Good evening, Los Angeles! Ready for a show?' }, { mark: 1, act: 'paint', line: 'One, two, three — hit the brass!' }, { mark: 2, act: 'celebrate', line: 'Thank you! We\'ll be here all season!' }],
    scripts: [
      [{ mark: 0, act: 'greet', line: 'Good evening, Los Angeles! Ready for a show?' }, { mark: 1, act: 'paint', line: 'One, two, three — hit the brass!' }, { mark: 2, act: 'celebrate', line: 'Thank you! We\'ll be here all season!' }],
      [{ mark: 0, act: 'think', line: 'The velvet curtain rises… hear the orchestra tune up.' }, { mark: 1, act: 'greet', line: 'Sing it with me from the balcony!' }, { mark: 2, act: 'celebrate', line: 'Encore! One more chorus for the house!' }],
      [{ mark: 0, act: 'paint', line: 'A little jazz-hands flourish under the spotlight!' }, { mark: 1, act: 'greet', line: 'To every dreamer in row G — this song is yours!' }, { mark: 2, act: 'celebrate', line: 'Standing ovation! Goodnight, Roxy!' }]
    ],
    costumes: [
      { label: 'velvet top hat & rose bow-tie', makeup: 'crimson stage rouge', wear: [{ kind: 'tophat', color: 0x18181b, band: 0xfb7185 }, { kind: 'bowtie', color: 0xe11d48 }, { kind: 'blush', color: 0xfb7185 }] },
      { label: 'gold-band top hat & starlight makeup', makeup: 'gold star & stage blush', wear: [{ kind: 'tophat', color: 0x4c0519, band: 0xfacc15 }, { kind: 'bowtie', color: 0xfacc15 }, { kind: 'star', color: 0xfde047 }, { kind: 'blush', color: 0xfda4af }] }
    ] },
  { id: 'starship', title: 'Starlight Run', genre: 'Science fiction', set: 'starship', minRank: 2, location: 'stage2', fee: 520, poster: ['#0b1020', '#38bdf8'],
    notice: 'SCI-FI · "Starlight Run" · a ship\'s engineer robot who saves the day',
    beats: [{ mark: 0, act: 'typeStand', line: 'Captain, the core is holding… barely.' }, { mark: 1, act: 'twist', line: 'Give me ten seconds and a plasma wrench.' }, { mark: 2, act: 'celebrate', line: 'Engines are back! Let\'s go home.' }],
    scripts: [
      [{ mark: 0, act: 'typeStand', line: 'Captain, the core is holding… barely.' }, { mark: 1, act: 'twist', line: 'Give me ten seconds and a plasma wrench.' }, { mark: 2, act: 'celebrate', line: 'Engines are back! Let\'s go home.' }],
      [{ mark: 0, act: 'machine', line: 'Rerouting shields to deck three — hang on!' }, { mark: 1, act: 'inspect', line: 'The warp coil just needed a gentle tap.' }, { mark: 2, act: 'greet', line: 'Course plotted for Earth, Captain!' }],
      [{ mark: 0, act: 'inspect', line: 'Sensor sweep shows an asteroid field ahead.' }, { mark: 1, act: 'typeStand', line: 'Engaging thrusters… threading the needle now!' }, { mark: 2, act: 'celebrate', line: 'Cleared the belt without a scratch!' }]
    ],
    costumes: [
      { label: 'cyan holo-visor & fleet badge', makeup: 'metallic visor sheen', wear: [{ kind: 'visor', color: 0x38bdf8 }, { kind: 'badge', color: 0x38bdf8 }] },
      { label: 'comms headset & gold fleet badge', makeup: 'nebula silver star', wear: [{ kind: 'headphones', color: 0x1e293b }, { kind: 'badge', color: 0xfacc15 }, { kind: 'star', color: 0x7dd3fc }] }
    ] },
  { id: 'vault', title: 'The Clockwork Vault', genre: 'Spy', set: 'vault', minRank: 3, location: 'stage2', fee: 560, poster: ['#18181b', '#eab308'],
    notice: 'SPY · "The Clockwork Vault" · a tuxedoed robot cracking the world\'s trickiest safe',
    beats: [{ mark: 0, act: 'twist', line: 'Three tumblers left. Quiet as a wristwatch.' }, { mark: 1, act: 'typeStand', line: 'Bypassing the laser grid… steady.' }, { mark: 2, act: 'celebrate', line: 'Vault\'s open! And not a single alarm.' }],
    scripts: [
      [{ mark: 0, act: 'twist', line: 'Three tumblers left. Quiet as a wristwatch.' }, { mark: 1, act: 'typeStand', line: 'Bypassing the laser grid… steady.' }, { mark: 2, act: 'celebrate', line: 'Vault\'s open! And not a single alarm.' }],
      [{ mark: 0, act: 'inspect', line: 'Swiss gears, titanium bolts… impressive.' }, { mark: 1, act: 'machine', line: 'Entering the final sequence on the keypad.' }, { mark: 2, act: 'greet', line: 'Agent Kelo-1, mission accomplished.' }],
      [{ mark: 0, act: 'think', line: 'Left to seven… right to twelve… listen for the click.' }, { mark: 1, act: 'twist', line: 'One last turn of the brass wheel.' }, { mark: 2, act: 'celebrate', line: 'Got the golden blueprint! Time to vanish.' }]
    ],
    costumes: [
      { label: 'tuxedo bow-tie & spy shades', makeup: 'gold lapel emblem', wear: [{ kind: 'bowtie', color: 0x111827 }, { kind: 'sunglasses', color: 0x111827 }, { kind: 'badge', color: 0xeab308 }] },
      { label: 'amber spy visor & midnight bow-tie', makeup: 'stealth visor sheen', wear: [{ kind: 'visor', color: 0xf59e0b }, { kind: 'bowtie', color: 0x1e293b }, { kind: 'badge', color: 0xfacc15 }] }
    ] },
  { id: 'boulevard_heist', title: 'Midnight on Sunset', genre: 'Thriller', set: 'boulevard_heist', minRank: 3, location: 'backlot', backdrop: 'THEATRE', fee: 620, poster: ['#1e1b4b', '#c084fc'],
    notice: 'THRILLER · "Midnight on Sunset" (Backlot) · a sharp-eyed courier robot outsmarting rivals outside the marquee',
    beats: [{ mark: 0, act: 'inspect', line: 'The marquee lights flicker twice — that\'s our signal.' }, { mark: 1, act: 'think', line: 'Two exits on this block, and I checked both locks.' }, { mark: 2, act: 'celebrate', line: 'The reel is safe in the vault. Premiere is back on!' }],
    scripts: [
      [{ mark: 0, act: 'inspect', line: 'The marquee lights flicker twice — that\'s our signal.' }, { mark: 1, act: 'think', line: 'Two exits on this block, and I checked both locks.' }, { mark: 2, act: 'celebrate', line: 'The reel is safe in the vault. Premiere is back on!' }],
      [{ mark: 0, act: 'think', line: 'Quiet street, bright theatre sign, one missing film canister.' }, { mark: 1, act: 'typeStand', line: 'Cross-checking the courier tag by streetlamp glow.' }, { mark: 2, act: 'greet', line: 'Showtime at eight, Director — not a frame missing.' }]
    ],
    costumes: [
      { label: 'midnight fedora & violet theatre scarf', makeup: 'marquee silver highlight', wear: [{ kind: 'fedora', color: 0x0f172a, band: 0xc084fc }, { kind: 'scarf', color: 0x581c87 }, { kind: 'sunglasses', color: 0x020617 }] },
      { label: 'premiere top hat & sterling badge', makeup: 'spotlight visor sheen', wear: [{ kind: 'tophat', color: 0x1e1b4b, band: 0xe9d5ff }, { kind: 'bowtie', color: 0x9333ea }, { kind: 'badge', color: 0xe2e8f0 }] }
    ] },
  { id: 'indie_star', title: 'Okanagan Horizon', genre: 'Indie feature', set: 'indie_star', minRank: 4, location: 'stage2', fee: 850, poster: ['#0c4a6e', '#fbbf24'],
    notice: 'INDIE FEATURE LEAD · "Okanagan Horizon" · a valley robot\'s journey from a lakeside workshop to the silver screen',
    beats: [{ mark: 0, act: 'think', line: 'Back home by the lake, every bolt had a reason.' }, { mark: 1, act: 'paint', line: 'You carry the valley with you, even under Hollywood lights.' }, { mark: 2, act: 'celebrate', line: 'Here\'s to building a life one honest day at a time!' }],
    scripts: [
      [{ mark: 0, act: 'think', line: 'Back home by the lake, every bolt had a reason.' }, { mark: 1, act: 'paint', line: 'You carry the valley with you, even under Hollywood lights.' }, { mark: 2, act: 'celebrate', line: 'Here\'s to building a life one honest day at a time!' }],
      [{ mark: 0, act: 'inspect', line: 'Look at that painted skyline — golden sun over pine ridges.' }, { mark: 1, act: 'greet', line: 'Every friend who wrote me a postcard is in this scene.' }, { mark: 2, act: 'celebrate', line: 'Cut and print — that one came straight from the heart!' }]
    ],
    costumes: [
      { label: 'director-gold premiere bow-tie & star emblem', makeup: 'golden festival starlight', wear: [{ kind: 'bowtie', color: 0xf59e0b }, { kind: 'star', color: 0xfde047 }, { kind: 'badge', color: 0xfbbf24 }] },
      { label: 'festival fedora & lake-blue scarf', makeup: 'warm premiere blush', wear: [{ kind: 'fedora', color: 0x0c4a6e, band: 0xfbbf24 }, { kind: 'scarf', color: 0x0284c7 }, { kind: 'star', color: 0xfef08a }] }
    ] }
];

// --- Acting career state & old-save migration ---------------------------------------------------------------
function laCareerRankFor(credits, distinctCount) {
      let best = LA_ACTING_RANKS[0];
      for (let i = 0; i < LA_ACTING_RANKS.length; i++) {
        const r = LA_ACTING_RANKS[i];
        if (credits >= r.credits && distinctCount >= r.distinct) best = r;
      }
      return best;
    }

function laCareerState() {
      const L = laState();
      if (!L.career || typeof L.career !== 'object' || Array.isArray(L.career)) {
        // Lazy migration from old saves that only stored state.la.roles (never re-credits money)
        const roles = Array.isArray(L.roles) ? L.roles : [];
        const seen = [];
        let earned = 0;
        let lastAt = 0;
        roles.forEach(r => {
          if (!r) return;
          if (r.id && !seen.includes(r.id)) seen.push(r.id);
          if (typeof r.fee === 'number' && Number.isFinite(r.fee) && r.fee > 0) earned += r.fee;
          if (typeof r.at === 'number' && r.at > lastAt) lastAt = r.at;
        });
        const credits = roles.length;
        const rankInfo = laCareerRankFor(credits, seen.length);
        L.career = {
          v: 1,
          credits,
          auditions: credits,
          craft: Math.min(100, credits * 10),
          rank: rankInfo.rank,
          distinctIds: seen,
          totalEarned: earned,
          callbacks: {},
          indieDone: seen.includes('indie_star'),
          walkOfFameAt: rankInfo.rank >= 4 ? (lastAt || Date.now()) : 0,
          lastRoleAt: lastAt
        };
      }
      const C = L.career;
      if (typeof C.credits !== 'number' || !Number.isFinite(C.credits) || C.credits < 0) C.credits = 0;
      if (typeof C.auditions !== 'number' || !Number.isFinite(C.auditions) || C.auditions < C.credits) C.auditions = C.credits;
      if (typeof C.craft !== 'number' || !Number.isFinite(C.craft)) C.craft = 0;
      C.craft = Math.max(0, Math.min(100, Math.round(C.craft)));
      if (!Array.isArray(C.distinctIds)) C.distinctIds = [];
      if (typeof C.totalEarned !== 'number' || !Number.isFinite(C.totalEarned) || C.totalEarned < 0) C.totalEarned = 0;
      if (!C.callbacks || typeof C.callbacks !== 'object' || Array.isArray(C.callbacks)) C.callbacks = {};
      if (typeof C.indieDone !== 'boolean') C.indieDone = C.distinctIds.includes('indie_star');
      if (typeof C.walkOfFameAt !== 'number' || !Number.isFinite(C.walkOfFameAt)) C.walkOfFameAt = 0;
      const computed = laCareerRankFor(C.credits, C.distinctIds.length);
      const savedRank = typeof C.rank === 'number' && Number.isFinite(C.rank) ? Math.min(LA_ACTING_RANKS.length - 1, Math.max(0, Math.floor(C.rank))) : 0;
      C.rank = Math.max(savedRank, computed.rank);
      return C;
    }

function laCareerRank(career = laCareerState()) {
      return LA_ACTING_RANKS[Math.min(LA_ACTING_RANKS.length - 1, Math.max(0, career.rank || 0))];
    }
function laCareerNextRank(career = laCareerState()) {
      const idx = (career.rank || 0) + 1;
      return idx < LA_ACTING_RANKS.length ? LA_ACTING_RANKS[idx] : null;
    }
function laRoleFee(role, rank = laCareerState().rank) {
      const info = LA_ACTING_RANKS[Math.min(LA_ACTING_RANKS.length - 1, Math.max(0, rank || 0))];
      return Math.round((role.fee || 0) * (1 + (info ? info.payBonus : 0)));
    }
function laAuditionPass(role, career = laCareerState(), rng = Math.random) {
      const need = role.minRank || 0;
      if (need <= career.rank) return true;
      if (career.callbacks && career.callbacks[role.id]) return true;
      // Stretch audition (1 rank above): scales honestly with craft, leaving real callback tension even at high craft
      const chance = Math.min(0.78, 0.22 + (career.craft || 0) * 0.0056);
      return rng() < chance;
    }
function laCareerRecordCallback(role) {
      const C = laCareerState();
      C.auditions += 1;
      C.craft = Math.min(100, C.craft + 12);
      C.callbacks[role.id] = true;
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      laCareerRefreshUI();
      return C;
    }
function laCareerRecordRole(rec, role) {
      const C = laCareerState();
      const prevRank = C.rank;
      C.credits += 1;
      C.auditions += 1;
      C.craft = Math.min(100, C.craft + 10);
      if (role && role.id && !C.distinctIds.includes(role.id)) C.distinctIds.push(role.id);
      if (role && role.id && C.callbacks[role.id]) delete C.callbacks[role.id];
      C.totalEarned += (rec && rec.fee) || 0;
      C.lastRoleAt = (rec && rec.at) || Date.now();
      if (role && role.id === 'indie_star') C.indieDone = true;
      const computed = laCareerRankFor(C.credits, C.distinctIds.length);
      if (computed.rank > C.rank) C.rank = computed.rank;
      let earnedStar = false;
      if (C.rank >= 4 && !C.walkOfFameAt) {
        C.walkOfFameAt = C.lastRoleAt;
        earnedStar = true;
      }
      return { prevRank, newRank: C.rank, promoted: C.rank > prevRank, earnedStar, rankInfo: laCareerRank(C) };
    }
function laCareerRefreshUI() {
      try { if (typeof renderLaStorePanel === 'function') renderLaStorePanel(); } catch (e) {}
    }
function laCareerCardHtml() {
      const esc = typeof escapeHtml === 'function' ? escapeHtml : s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      const C = laCareerState(), cur = laCareerRank(C), next = laCareerNextRank(C);
      const money = typeof walletMoney === 'function' ? walletMoney(C.totalEarned) : `$${C.totalEarned}`;
      const cbList = Object.keys(C.callbacks || {}).map(id => { const r = LA_ROLES.find(x => x.id === id); return r ? r.title : null; }).filter(Boolean);
      const nextLine = next
        ? `Next rank: ${esc(next.title)} (${Math.min(C.credits, next.credits)}/${next.credits} credits · ${Math.min(C.distinctIds.length, next.distinct)}/${next.distinct} distinct roles)`
        : 'Top acting rank reached — Hollywood Boulevard legend!';
      return `<div class="mt-3 p-2.5 rounded-lg bg-slate-900/60 border border-slate-700/60" id="laActingCareerCard">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="ui-section-title">Acting Career · <span class="text-amber-300">${esc(cur.title)}</span></div>
          ${C.walkOfFameAt ? '<span class="ui-chip">★ Walk of Fame Star</span>' : `<span class="text-2xs text-slate-400">Rank ${cur.rank + 1}/${LA_ACTING_RANKS.length}</span>`}
        </div>
        <div class="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-2xs text-slate-300">
          <span>Credits: <strong>${C.credits}</strong></span>
          <span>Distinct roles: <strong>${C.distinctIds.length}/${LA_ROLES.length}</strong></span>
          <span>Craft: <strong>${C.craft}%</strong></span>
          <span>Earned: <strong>${esc(money)}</strong></span>
        </div>
        <div class="mt-1.5 h-1.5 w-full rounded bg-slate-800 overflow-hidden" role="progressbar" aria-label="Acting craft" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${C.craft}">
          <div class="h-full bg-amber-400" style="width:${C.craft}%"></div>
        </div>
        <div class="mt-1 text-2xs text-slate-400">${nextLine}</div>
        ${cbList.length ? `<div class="mt-1 text-2xs text-amber-300">Callback ready: ${cbList.map(esc).join(', ')}</div>` : ''}
      </div>`;
    }
function laInjectCareerPanel() {
      if (typeof document === 'undefined' || typeof laOwned !== 'function' || !laOwned()) return;
      const box = document.getElementById('laStoreBody');
      if (!box) return;
      const old = document.getElementById('laActingCareerCard');
      if (old) old.remove();
      const wrap = document.createElement('div');
      wrap.innerHTML = laCareerCardHtml();
      const card = wrap.firstElementChild;
      if (!card) return;
      // Insert cleanly before "His films" or Balance section
      const titles = box.querySelectorAll('.ui-section-title');
      const anchor = titles.length ? titles[0].parentElement : null;
      if (anchor && anchor.parentElement === box) box.insertBefore(card, anchor);
      else box.appendChild(card);
    }
if (typeof renderLaStorePanel === 'function') {
  const laOrigStorePanel = renderLaStorePanel;
  renderLaStorePanel = function () {
      laOrigStorePanel.apply(this, arguments);
      laInjectCareerPanel();
    };
}


// Cached sculpted Blender GLB loader for LA Studio Lot film equipment (assets/models/studio/*.glb, CC0).
// Procedural props render immediately and swap cleanly once loaded; each clone owns its own geometries and
// non-shared materials so laWorldDispose() and laDisposeObject() free GPU buffers cleanly on exit/wrap.
const laStudioGlbCache = new Map();
let laStudioGlbLoader = null;
function laLoadStudioGlb(file) { const p = laFetchStudioGlb(file); return typeof laAfterBuild === 'function' ? laAfterBuild(p) : p; }
function laFetchStudioGlb(file) {
      let rec = laStudioGlbCache.get(file);
      if (rec) return rec.promise;
      rec = { scene: null, failed: false, promise: null };
      laStudioGlbCache.set(file, rec);
      if (typeof window === 'undefined' || typeof THREE.GLTFLoader !== 'function') {
        rec.failed = true;
        rec.promise = Promise.resolve(null);
        return rec.promise;
      }
      if (!laStudioGlbLoader) {
        try { laStudioGlbLoader = new THREE.GLTFLoader(); } catch (e) { laStudioGlbLoader = null; }
      }
      if (!laStudioGlbLoader || typeof laStudioGlbLoader.load !== 'function') {
        rec.failed = true;
        rec.promise = Promise.resolve(null);
        return rec.promise;
      }
      rec.promise = new Promise(resolve => {
        laStudioGlbLoader.load('assets/models/studio/' + file, gltf => {
          rec.scene = gltf.scene;
          resolve(rec.scene);
        }, undefined, () => {
          rec.failed = true;
          resolve(null);
        });
      });
      return rec.promise;
    }
function laStudioIsLive(o) {
      let cur = o;
      while (cur && cur.parent) cur = cur.parent;
      if (!cur || cur === o) return false;
      if (typeof scene !== 'undefined' && cur === scene) return true;
      if (typeof laWorld !== 'undefined' && laWorld && cur === laWorld.group) return true;
      return false;
    }
function laDisposeStudioParts(parts, preserveMats) {
      const keep = preserveMats ? new Set(preserveMats) : null;
      parts.forEach(p => {
        if (!p) return;
        if (p.parent) p.parent.remove(p);
        p.traverse(o => {
          if (!o.isMesh) return;
          if (o.geometry && o.geometry.dispose) o.geometry.dispose();
          const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
          ms.forEach(m => { if (m && m.userData && m.userData.laNoShare && (!keep || !keep.has(m)) && m.dispose) m.dispose(); });
        });
      });
    }
function laCloneStudioGlb(root, nodeName, scale, matMap) {
      const src = root && (nodeName ? root.getObjectByName(nodeName) : root);
      if (!src) return null;
      const clone = src.clone(true);
      clone.position.set(0, 0, 0);
      clone.rotation.set(0, 0, 0);
      clone.scale.setScalar(1);
      clone.userData.laKeep = true;
      clone.userData.realModel = true;
      clone.traverse(o => {
        if (o !== clone && o.position) o.position.multiplyScalar(scale);
        if (!o.isMesh) return;
        if (o.geometry && o.geometry.clone) {
          o.geometry = o.geometry.clone();
          if (scale !== 1 && typeof o.geometry.scale === 'function') {
            o.geometry.scale(scale, scale, scale);
            if (typeof o.geometry.computeBoundingBox === 'function') o.geometry.computeBoundingBox();
            if (typeof o.geometry.computeBoundingSphere === 'function') o.geometry.computeBoundingSphere();
          }
        }
        const cast = typeof laLowShadows === 'function' ? !laLowShadows() : true;
        o.castShadow = cast;
        o.receiveShadow = true;
        o.userData.castLocked = true;
        o.userData.laKeep = true;
        o.userData.realModel = true;
        const bind = m => {
          if (m && matMap && matMap[m.name]) return matMap[m.name];
          const cm = m ? m.clone() : new THREE.MeshStandardMaterial({ color: 0x333333 });
          cm.userData = Object.assign({}, cm.userData, { laNoShare: true });
          if (typeof matchRendererEncoding === 'function') matchRendererEncoding(cm);
          if (cm.metalness > 0.3 && !cm.envMap && typeof materialReflections === 'function') {
            cm.envMap = materialReflections();
            cm.envMapIntensity = 1;
          }
          return cm;
        };
        o.material = Array.isArray(o.material) ? o.material.map(bind) : bind(o.material);
      });
      if (typeof laOnLayers === 'function') laOnLayers(clone);
      return clone;
    }
function laSwapStudioProp(container, parts, file, nodeName, matMap, onMesh) {
      laLoadStudioGlb(file).then(root => {
        if (!root || !laStudioIsLive(container) || !parts.length || !parts[0].parent) return;
        const U = typeof LA_U === 'number' ? LA_U : 1.6;
        const mesh = laCloneStudioGlb(root, nodeName, U, matMap);
        if (!mesh) return;
        if (typeof onMesh === 'function') onMesh(mesh);
        laDisposeStudioParts(parts, matMap ? Object.values(matMap) : null);
        container.add(mesh);
        container.userData.blenderModel = file;
      });
    }

// Real-size 10-ton Hollywood grip & electric box truck at LA_U 1.6 u/m
// Reference: Freightliner M2 106 26-ft studio grip truck (8.6 m long, 2.45 m wide, 3.45 m high,
// 0.98 m tire diameter -> R = 0.784 u, 5.2 m wheelbase -> axle offset ±4.16 u, 0.45 m ground clearance).
// Truck local frame: +x front cab, -x rear cargo box, y = 0 tire contact plane.
function laBuildGripTruck(parent, x, y0, z, ry, livery, cabColor) {
      const M = laMaterials(), g = new THREE.Group();
      const U = typeof LA_U === 'number' ? LA_U : 1.6;
      const m = v => v * U;
      g.position.set(x, y0, z);
      g.rotation.y = ry || 0;
      g.userData.laKeep = true;
      const R = m(0.49), W = m(2.45), hw = W / 2;
      const ownMat = mat => { mat.userData.laNoShare = true; return mat; };
      const tyreMat = ownMat(new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.92 }));
      const rimMat = ownMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.75 }));
      const cabMat = ownMat(new THREE.MeshStandardMaterial({ color: cabColor || 0x1e293b, roughness: 0.42, metalness: 0.25 }));
      const boxMat = ownMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55, metalness: 0.15 }));
      const stripeMat = ownMat(new THREE.MeshStandardMaterial({ color: cabColor || 0x1e3a5f, roughness: 0.5 }));
      const headMat = ownMat(new THREE.MeshStandardMaterial({ color: 0xfefce8, emissive: 0xfef08a, emissiveIntensity: 0.35, roughness: 0.2 }));
      const tailMat = ownMat(new THREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0xef4444, emissiveIntensity: 0.25, roughness: 0.3 }));
      const amberMat = ownMat(new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0xf59e0b, emissiveIntensity: 0.35, roughness: 0.3 }));
      const truckParts = [];
      const tp = o => { truckParts.push(o); return o; };
      // Wheels touching y = 0: 2 front steer singles + 4 rear dual tires on axles
      const wheelSpec = [
        [m(2.75), -hw + m(0.18), m(0.28)], [m(2.75), hw - m(0.18), m(0.28)],
        [m(-2.45), -hw + m(0.18), m(0.26)], [m(-2.45), -hw + m(0.48), m(0.26)],
        [m(-2.45), hw - m(0.18), m(0.26)], [m(-2.45), hw - m(0.48), m(0.26)]
      ];
      wheelSpec.forEach(([wx, wz, tw]) => {
        tp(laCyl(g, R, R, tw, tyreMat, wx, R, wz, 14, { rx: Math.PI / 2 }));
        tp(laCyl(g, R * 0.54, R * 0.54, tw + 0.04, rimMat, wx, R, wz, 10, { rx: Math.PI / 2 }));
      });
      // Axles, steel chassis rails, fuel tank, steps, rear mudflaps
      [m(2.75), m(-2.45)].forEach(ax => tp(laCyl(g, m(0.08), m(0.08), W - m(0.4), M.dark, ax, R, 0, 8, { rx: Math.PI / 2 })));
      [-m(0.45), m(0.45)].forEach(rz => tp(laBox(g, m(8.2), m(0.24), m(0.14), M.dark, m(-0.1), m(0.86), rz)));
      [-1, 1].forEach(sd => {
        tp(laBox(g, m(1.2), m(0.45), m(0.42), M.steel, m(0.6), m(0.72), sd * (hw - m(0.28))));
        tp(laBox(g, m(0.55), m(0.06), m(0.28), M.steel, m(1.95), m(0.54), sd * (hw - m(0.12))));
        tp(laBox(g, m(0.06), m(0.65), m(0.6), M.dark, m(-3.15), m(0.65), sd * (hw - m(0.32))));
      });
      // Cargo box: 6.0 m long x 2.45 m wide x 2.42 m high (top at 3.45 m = 5.52 u)
      const bx0 = m(-1.25), bLen = m(6.0), bH = m(2.42), bBot = m(1.03);
      tp(laBox(g, bLen, bH, W, boxMat, bx0, bBot + bH / 2, 0));
      tp(laBox(g, bLen + m(0.04), m(0.16), W + m(0.04), M.steel, bx0, bBot + m(0.08), 0));
      tp(laBox(g, bLen + m(0.04), m(0.22), W + m(0.04), stripeMat, bx0, bBot + m(0.55), 0));
      // Vertical side panel ribs
      for (let k = -2; k <= 2; k++) [-1, 1].forEach(sd => tp(laBox(g, m(0.05), bH - m(0.2), m(0.04), M.steel, bx0 + k * m(1.15), bBot + bH / 2, sd * (hw + m(0.01)), { shadow: false })));
      // Rear roll-up shutter door, latch bar, liftgate & ICC bumper
      tp(laBox(g, m(0.06), bH - m(0.28), W - m(0.28), M.steel, bx0 - bLen / 2 - m(0.02), bBot + bH / 2, 0));
      for (let r = 0; r < 7; r++) tp(laBox(g, m(0.08), m(0.03), W - m(0.32), M.dark, bx0 - bLen / 2 - m(0.04), bBot + m(0.3) + r * m(0.3), 0, { shadow: false }));
      tp(laBox(g, m(0.35), m(0.1), W - m(0.15), M.steel, bx0 - bLen / 2 - m(0.18), bBot - m(0.02), 0));
      tp(laBox(g, m(0.14), m(0.14), W - m(0.3), M.steel, bx0 - bLen / 2 - m(0.08), m(0.55), 0));
      // Cab (+x): engine hood, grille, front bumper, raked windscreen, side windows, mirrors
      tp(laBox(g, m(1.6), m(1.48), W - m(0.18), cabMat, m(2.55), m(1.78), 0));             // main cab lower + back
      tp(laBox(g, m(1.15), m(1.02), W - m(0.34), cabMat, m(3.65), m(1.45), 0));            // sloped bonnet
      tp(laBox(g, m(0.08), m(0.76), W - m(0.75), M.steel, m(4.24), m(1.44), 0));           // chrome grille
      tp(laBox(g, m(0.22), m(0.32), W + m(0.06), M.steel, m(4.26), m(0.68), 0));           // front bumper
      tp(laBox(g, m(0.08), m(0.74), W - m(0.38), M.glass, m(3.26), m(2.14), 0, { rz: 0.14, shadow: false })); // windscreen
      [-1, 1].forEach(sd => {
        tp(laBox(g, m(1.05), m(0.66), m(0.05), M.glass, m(2.55), m(2.12), sd * (hw - m(0.08)), { shadow: false }));
        // Side mirror arm & housing
        tp(laBox(g, m(0.04), m(0.04), m(0.28), M.steel, m(3.0), m(2.05), sd * (hw + m(0.06)), { shadow: false }));
        tp(laBox(g, m(0.08), m(0.34), m(0.12), M.dark, m(3.0), m(2.05), sd * (hw + m(0.2)), { shadow: false }));
        // Headlamps, rear tail lamps & amber roof clearance markers
        tp(laBox(g, m(0.08), m(0.18), m(0.28), headMat, m(4.24), m(1.02), sd * (hw - m(0.38)), { shadow: false }));
        tp(laBox(g, m(0.08), m(0.16), m(0.3), tailMat, bx0 - bLen / 2 - m(0.04), bBot - m(0.12), sd * (hw - m(0.34)), { shadow: false }));
        tp(laBox(g, m(0.08), m(0.08), m(0.12), amberMat, bx0 - bLen / 2 - m(0.03), bBot + bH - m(0.1), sd * (hw - m(0.18)), { shadow: false }));
        tp(laBox(g, m(0.08), m(0.08), m(0.12), amberMat, m(3.15), m(2.55), sd * (hw - m(0.45)), { shadow: false }));
      });
      // Cab roof fairing
      tp(laBox(g, m(1.55), m(0.24), W - m(0.22), cabMat, m(2.52), m(2.6), 0));
      // Side studio livery signs (laKeep so canvas textures aren't merged)
      if (livery) {
        [-1, 1].forEach(sd => {
          const sign = laSignPlane(livery, m(4.4), m(0.78), { bg: '#0f172a', fg: '#fde68a', font: 'bold 42px Inter, Arial, sans-serif' });
          sign.position.set(bx0, bBot + m(1.48), sd * (hw + m(0.055)));
          sign.rotation.y = sd > 0 ? 0 : Math.PI;
          g.add(sign);
        });
      }
      parent.add(g);
      laSwapStudioProp(g, truckParts, 'grip-truck.glb', 'Body', { CabPaint: cabMat, StripePaint: stripeMat });
      return g;
    }

// --- Studio north ----------------------------------------------------------------------------------------
function* laBuildStudioNorth(W) {
      const M = laMaterials(), L = laLot('studioNorth'), g = new THREE.Group();
      g.name = 'la-studio-north';
      const S = (px, py) => laSheet(px, py);
      const lot = new THREE.MeshStandardMaterial({ color: 0xa8a39a, roughness: 0.9 });
      laBox(g, L.w, 0.1, L.d, laFloor('asphalt', { color: 0xa09c94 }), L.cx, 0.05, L.cz, { shadow: false });
      // perimeter fence with Art Deco security gate at the bottom middle (reference: classic Hollywood
      // studio arched entry, 5.5 m clear drive = 8.8 u, 4.8 m clearance = 7.68 u, fluted piers 5.4 m tall)
      const fence = new THREE.MeshStandardMaterial({ color: 0xdcc9a6, roughness: 0.9 });   // (a studio's wall round its lot: sand-coloured stucco with a coping)
      if (typeof finishMaterial === 'function') finishMaterial(fence, 'plaster');
      const gx = S(965, 0).x, gp = new THREE.Group(); gp.name = 'la-gate-plain'; gp.userData.laKeep = true; g.add(gp);   // (gp: gate, booth and the wall to the boulevard, plain, till the model is here: js/lastudiolot.js laGateTick)
      [[L.x0, L.z0, L.x1, L.z0], [L.x0, L.z0, L.x0, L.z1], [L.x1, L.z0, L.x1, L.z1], [L.x0, L.z1, gx - 6.0, L.z1], [gx + 6.0, L.z1, gx + 6.5, L.z1], [gx + 9.5, L.z1, L.x1, L.z1]].forEach(([ax, az, bx, bz]) => { const l = Math.hypot(bx - ax, bz - az); laBox(az === L.z1 && bz === L.z1 ? gp : g, ax === bx ? 0.12 : l, 4.2, ax === bx ? l : 0.12, fence, (ax + bx) / 2, 2.1, (az + bz) / 2, { shadow: false }); });
      // Art Deco fluted entry piers flanking the 8.8 u (5.5 m) drive + warm globe lamps
      [-5.2, 5.2].forEach(dx => {
        const px = gx + dx;
        laBox(gp, 2.0, 0.65, 2.0, M.concreteDark, px, 0.325, L.z1 + 0.1);
        laBox(gp, 1.6, 7.6, 1.6, M.stucco, px, 4.1, L.z1 + 0.1);
        // Vertical Art Deco flutes on front and back faces
        [-0.45, 0, 0.45].forEach(fx => [-0.82, 0.82].forEach(fz => laBox(gp, 0.16, 6.6, 0.08, M.concreteDark, px + fx, 4.1, L.z1 + 0.1 + fz, { shadow: false })));
        // Stepped Art Deco crown capital + glowing globe finial
        laBox(gp, 1.9, 0.38, 1.9, M.concreteDark, px, 8.05, L.z1 + 0.1);
        laBox(gp, 1.45, 0.32, 1.45, M.stucco, px, 8.4, L.z1 + 0.1);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), laShopLampMat());
        globe.position.set(px, 8.95, L.z1 + 0.1);
        gp.add(globe);
        laPolSconce(W, g, px, 4.6, L.z1 + 1.0);
      });
      // Overhead Art Deco marquee arch bridge spanning the entry piers (clear height 7.5 u = 4.7 m)
      laBox(gp, 11.4, 0.55, 1.35, M.stucco, gx, 7.85, L.z1 + 0.1);
      laBox(gp, 9.6, 0.35, 1.45, M.concreteDark, gx, 8.3, L.z1 + 0.1);
      laBox(gp, 7.2, 0.32, 1.45, M.stucco, gx, 8.62, L.z1 + 0.1);
      const gs = laPolSignNight(W, 'THE STUDIO LOT', 7.8, 1.05, { bg: '#0f172a', fg: '#fde68a', on: 1.5, day: 0.18, family: 'Georgia, serif' });
      gs.position.set(gx, 7.85, L.z1 + 0.82); gp.add(gs);
      // Guard booth east of the right pier (x: gx+6.5..gx+9.5, z: L.z1-3.0..L.z1), clear of right pier & sidewalk
      const bz = L.z1 - 1.5;
      laBox(gp, 3.0, 4.2, 3.0, M.stucco, gx + 8.0, 2.1, bz);
      laBox(gp, 3.2, 0.4, 3.2, M.concreteDark, gx + 8.0, 0.2, bz, { shadow: false });
      laBox(gp, 0.06, 1.5, 2.0, M.glass, gx + 6.49, 2.65, bz, { shadow: false });
      laBox(gp, 2.0, 1.5, 0.06, M.glass, gx + 8.0, 2.65, L.z1 + 0.01, { shadow: false });
      laBox(gp, 3.4, 0.24, 3.4, M.canopy, gx + 8.0, 4.32, bz);
      laMergeStatic(gp); W.studio = W.studio || {}; W.studio.gate = { x: gx, z: L.z1, x0: L.x0, x1: L.x1, plain: gp, parent: g };
      // Grounded traffic barrier pedestal & raised arm inside the gate, clear of the marquee arch & right pier
      const barZ = L.z1 - 1.65;
      laBox(g, 0.55, 1.3, 0.55, M.yellow, gx + 4.25, 0.65, barZ);
      laBox(g, 0.62, 0.16, 0.62, M.concreteDark, gx + 4.25, 0.08, barZ, { shadow: false });
      laCyl(g, 0.16, 0.16, 0.24, M.dark, gx + 4.25, 1.15, barZ, 10, { rz: Math.PI / 2 });
      const barMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
      laBox(g, 0.14, 6.2, 0.14, barMat, gx + 4.25, 4.25, barZ);
      for (let sy = 2.0; sy <= 6.8; sy += 1.2) laBox(g, 0.16, 0.42, 0.16, M.white, gx + 4.25, sy, barZ, { shadow: false });
      // the backlot street sets: false fronts round a square, braced from behind
      const fronts = [['SALOON', 0x8b5a2b], ['DINER', 0xef4444], ['HOTEL', 0x6b7280], ['GENERAL STORE', 0x15803d], ['BANK', 0xd6d3d1], ['THEATRE', 0x7c3aed], ['POST OFFICE', 0x1d4ed8], ['BAKERY', 0xf59e0b]];
      const bl = { x0: S(770, 0).x, x1: S(1120, 0).x, z0: S(0, 545).z, z1: S(0, 700).z };
      const backlotFronts = {};
      const plywood = new THREE.MeshStandardMaterial({ color: 0xc9a978, roughness: 0.95 }), trimM = new THREE.MeshStandardMaterial({ color: 0xf2eadb, roughness: 0.7 });
      const setGlass = new THREE.MeshStandardMaterial({ color: 0x3a4a56, roughness: 0.1, metalness: 0.4 }), canopyM = new THREE.MeshStandardMaterial({ color: 0x5b3a22, roughness: 0.8 });
      fronts.forEach(([name, col], i) => {
        const side = i < 4 ? 0 : 1, k = i % 4, w = (bl.x1 - bl.x0) / 4 - 1.2, x = bl.x0 + w / 2 + 0.6 + k * ((bl.x1 - bl.x0) / 4), z = side ? bl.z1 : bl.z0, ry = side ? Math.PI : 0;
        const f = new THREE.Group(); f.position.set(x, 0, z); f.rotation.y = ry;
        const h = 10.5 + (i % 3) * 2.2, mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 });
        if (typeof finishMaterial === 'function') finishMaterial(mat, 'plaster');   // (painted set flats: a red one is no brick wall)
        backlotFronts[name] = { x, z, w, h, dir: side ? -1 : 1 };
        // (three are film sets from Blender, which take this front's place as he comes near: js/lastudiolot.js; the five others the real fronts, built
        // after real streets: js/lasetfronts.js. The plain one below stands until the set is there, or where the fronts' model did not come)
        if (typeof LA_STREET_SETS !== 'undefined' && LA_STREET_SETS[name]) { f.userData.laKeep = true; backlotFronts[name].plain = f; }
        else if (typeof laSetFrontsReady === 'function' && laSetFrontsReady()) {
          laSetSconce(W, f, name); g.add(f);
          (W.poolSpots = W.poolSpots || []).push({ x, y: 0.1, z: z + (side ? -3.2 : 3.2), size: 11, k: 0.9 });
          return;
        }
        // painted face, bare plywood behind (a set flat): from the street a town, from behind the bracing
        laBox(f, w, h, 0.12, mat, 0, h / 2, 0.06);
        laBox(f, w, h, 0.12, plywood, 0, h / 2, -0.06);
        // pilasters at the ends, a door in a frame, a shop window, and upstairs windows with sills
        [-1, 1].forEach(e => laBox(f, 0.45, h, 0.22, trimM, e * (w / 2 - 0.22), h / 2, 0.14));
        laBox(f, 2.8, 4.0, 0.1, M.dark, -w * 0.2, 2.0, 0.15, { shadow: false });
        laBox(f, 3.2, 0.25, 0.2, trimM, -w * 0.2, 4.1, 0.18);
        [-1, 1].forEach(e => laBox(f, 0.2, 4.0, 0.2, trimM, -w * 0.2 + e * 1.5, 2.0, 0.18));
        laBox(f, w * 0.34, 2.8, 0.08, setGlass, w * 0.2, 2.4, 0.14, { shadow: false });
        laBox(f, w * 0.34 + 0.3, 0.2, 0.25, trimM, w * 0.2, 0.9, 0.2);
        if (h > 11) [-0.3, 0, 0.3].forEach(fx => { laBox(f, w * 0.14, 2.2, 0.08, setGlass, fx * w, h - 4.2, 0.14, { shadow: false }); laBox(f, w * 0.14 + 0.25, 0.18, 0.25, trimM, fx * w, h - 5.4, 0.2); });
        // a canopy on brackets over the walk (above head height)
        laBox(f, w * 0.9, 0.14, 2.6, canopyM, 0, 4.6, 1.4, { rx: -0.08 });
        laBox(f, w * 0.9, 0.4, 0.08, canopyM, 0, 4.48, 2.7);
        [-0.4, 0, 0.4].forEach(fx => laBox(f, 0.12, 0.12, 2.2, trimM, fx * w, 4.1, 1.15, { rx: 0.55 }));
        laBox(f, w + 0.4, 0.4, 0.5, M.white, 0, h - 0.3, 0.2);
        const sg = laSignPlane(name, Math.min(w - 1, 5.5), 0.8, { bg: '#f8fafc', fg: '#1f2937', family: 'Georgia, serif' }); sg.position.set(0, h - 1.6, 0.16); f.add(sg);
        laPolSconce(W, f, -w * 0.2 + 1.8, 3.4, 0.14);
        (W.poolSpots = W.poolSpots || []).push({ x: x + (side ? 1 : -1) * w * 0.2 * (side ? 1 : 1), y: 0.1, z: z + (side ? -3.2 : 3.2), size: 11, k: 0.9 });
        [-w / 3, w / 3].forEach(bx => laBox(f, 0.2, h * 1.05, 0.2, M.boardwalk, bx, h / 2, -h * 0.3, { rx: -0.55 }));
        if (f.userData.laKeep) laMergeStatic(f);
        g.add(f);
      });
      if (typeof laSetFrontsReady === 'function' && laSetFrontsReady()) laSetFronts(W, Object.fromEntries(Object.entries(backlotFronts).filter(([, q]) => !q.plain)));
      // the set street's lamp posts
      const setLamp = laPolNightMat(W, { color: 0xfff8e6, emissive: 0xffd98e, on: 2.0, day: 0.1 });
      for (let k = 0; k < 4; k++) [bl.z0 + 5.5, bl.z1 - 5.5].forEach(z => laGlobeLamp(W, g, setLamp, bl.x0 + (k + 0.98) * (bl.x1 - bl.x0) / 4, z));
      yield;
      // the casting and production offices (lobby with the casting board, the audition room)
      // (fronts 4 units inside the fence: the lot's own walk runs along them from the gate)
      const inZ = L.z1 - 4.5;
      const co = { x0: S(715, 0).x, x1: S(900, 0).x, z1: inZ };
      const offices = laShopShell(W, { id: 'casting', name: 'Casting & Production Offices', Wd: co.x1 - co.x0, D: 24, H: 8.4, top: 14.9, x: (co.x0 + co.x1) / 2, z: co.z1, wall: new THREE.MeshStandardMaterial({ color: 0xf0e6d0, roughness: 0.8 }), inner: new THREE.MeshStandardMaterial({ color: 0xf8f5ef, roughness: 0.9 }) });
      const of = new THREE.Group(), ou = new THREE.Group(), ow = offices.Wd; of.userData.laKeep = ou.userData.laKeep = true;   // (its front and upper storey, plain till the model is here: js/lastudiolot.js laFaceTick)
      laBox(ou, ow, 6.8, 24, new THREE.MeshStandardMaterial({ color: 0xf0e6d0, roughness: 0.8 }), 0, 8.73 + 3.4, -12); offices.roof.add(ou);
      laFrontWall(of, ow, 8.4, [{ x0: -12, x1: -3, y0: 1.0, y1: 4.2, glass: true }, { x0: -1.5, x1: 1.5, y0: 0, y1: 3.6 }], new THREE.MeshStandardMaterial({ color: 0xf0e6d0, roughness: 0.8 }));
      const os = laPolSignNight(W, 'CASTING & PRODUCTION', 9, 0.8, { bg: '#0f172a', fg: '#f8fafc', on: 1.2, day: 0.1 }); os.position.set(0, 6.0, 0.08); of.add(os);
      laBox(of, 4.4, 0.12, 1.6, M.canopy, 0, 3.9, 0.8, { rx: 0.15 });
      [-2.0, 2.0].forEach(sx => laPolSconce(W, of, sx, 3.2, 0.05));
      laMergeStatic(of); offices.g.add(of);
      laPolRooftopUnits(offices.roof, ow, 24, 15.25, { count: 2, hatch: true });
      laFaceAdd(W, { file: 'lot-casting.glb', shop: offices, plain: [of, ou], h: 20 });
      const oi = laInteriorGroup(offices.g, offices.F);
      // the audition room (east half): a partition with a doorway, the floor mark
      const op = new THREE.Group(); op.userData.laKeep = true; oi.add(op);   // (plain, till the furnished room comes: js/lastudiolot.js LA_ROOMS)
      laBox(op, 0.2, 4.8, 6.0, M.white, 2.0, 2.4, -3.4); laBox(op, 0.2, 4.8, 15.0, M.white, 2.0, 2.4, -16.2);
      laBox(oi, 0.6, 0.02, 0.06, M.yellow, 9.0, 0.02, -7.5, { shadow: false }); laBox(oi, 0.06, 0.02, 0.6, M.yellow, 9.0, 0.02, -7.5, { shadow: false });
      laMergeStatic(offices.g);
      // the casting board with a notice for every role, the waiting chairs, the casting table and the casting camera:
      // real-size models (js/lastudio.js LA_OFFICE_PROPS)
      W.studio = W.studio || {};
      W.studio.notices = laOfficeProps(oi, ow);
      const casters = [laCrewFigure(0x7c3aed), laCrewFigure(0x0ea5e9)];
      casters.forEach((c, i) => { const p = laShopToLocal({ g: offices.g }, 8.2 + i * 1.6, -13.0); c.position.set(p.x, offices.F, p.z); c.rotation.y = 0; c.userData.seated = true; W.group.add(c); });
      yield;
      // costume and make-up, and the camera and grip store (a row facing the lot's south road)
      const cm = { x0: S(1010, 0).x, x1: S(1120, 0).x };
      const costume = laShopShell(W, { id: 'costume', name: 'Costume & Make-up', Wd: cm.x1 - cm.x0, D: 20, H: 8.0, x: (cm.x0 + cm.x1) / 2, z: inZ, wall: new THREE.MeshStandardMaterial({ color: 0xf3d9e6, roughness: 0.8 }), inner: M.white });
      const cf = new THREE.Group(), cw = costume.Wd;
      laFrontWall(cf, cw, 8.0, [{ x0: -1.4, x1: 1.4, y0: 0, y1: 3.4 }, { x0: 3, x1: cw / 2 - 1.5, y0: 1.0, y1: 3.6, glass: true }], new THREE.MeshStandardMaterial({ color: 0xf3d9e6, roughness: 0.8 }));
      const cs = laPolSignNight(W, 'COSTUME & MAKE-UP', 7, 0.7, { bg: '#831843', fg: '#fdf2f8', on: 1.2, day: 0.1 }); cs.position.set(0, 5.8, 0.08); cf.add(cs);
      [-1.8, 1.8].forEach(sx => laPolSconce(W, cf, sx, 3.1, 0.05));
      costume.g.add(cf);
      laPolRooftopUnits(costume.roof, cw, 20, 8.35, { count: 1 });
      const ci = laInteriorGroup(costume.g, costume.F);
      // the make-up mirror with its bulbs and the chair in front of it; costume rails (plain, till the furnished room comes: js/lastudiolot.js LA_ROOMS)
      const cp = new THREE.Group(); cp.userData.laKeep = true; ci.add(cp);
      laBox(cp, 3.0, 1.6, 0.1, M.glass, -4.0, 2.1, -18.9, { shadow: false });
      for (let k = 0; k < 7; k++) laCyl(cp, 0.07, 0.07, 0.05, laShopLampMat(), -5.4 + k * 0.47, 3.0, -18.8, 8, { rx: Math.PI / 2 });
      laBox(cp, 3.4, 1.2, 0.6, M.white, -4.0, 0.6, -18.4);
      intChairLA(cp, -4.0, -17.2, Math.PI, true);
      laClothesRun(cp, 2.0, -3.0, 2.0, -18.0, 2.48, [0x7c3aed, 0x0ea5e9, 0xf59e0b, 0x1f2937, 0xdc2626].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })));
      // the costume shelves: every costume piece the roles use laid out on them, for him to take and put on himself
      const ct = LA_COSTUME_TABLE, shelfWood = new THREE.MeshStandardMaterial({ color: 0x5b4636, roughness: 0.6 });
      ct.levels.forEach(y => laBox(cp, ct.d, 0.05, ct.z0 - ct.z1, shelfWood, ct.x, y - 0.025, (ct.z0 + ct.z1) / 2));
      laBox(cp, 0.05, ct.levels[ct.levels.length - 1] + 0.6, ct.z0 - ct.z1, shelfWood, ct.x - ct.d / 2, (ct.levels[ct.levels.length - 1] + 0.6) / 2, (ct.z0 + ct.z1) / 2);
      [ct.z0, ct.z1].forEach(z => laBox(cp, ct.d, ct.levels[ct.levels.length - 1] + 0.6, 0.05, shelfWood, ct.x, (ct.levels[ct.levels.length - 1] + 0.6) / 2, z));
      laMergeStatic(cp); laMergeStatic(costume.g);
      (W.studio.rooms = W.studio.rooms || []).push({ file: 'room-casting.glb', shop: offices, inner: oi, plain: op, wide: [-ow / 2, ow / 2, 6] }, { file: 'room-costume.glb', shop: costume, inner: ci, plain: cp });
      costume.pieces = laCostumePieces(ci);
      costume.kit = laMakeupKit(ci);
      // (the store's east end stops at the lot's edge, behind the sidewalk of the street beside it)
      const gx1 = Math.min(S(1200, 0).x, L.x1 - 0.5);
      const cam = laStudioHouse(W, { id: 'grip', name: 'Camera & Grip Equipment', Wd: gx1 - S(1125, 0).x, D: 20, H: 8.0, x: (S(1125, 0).x + gx1) / 2, z: inZ, wall: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 }), door: [-3.5, 3.5, 5.4] });
      const ks = laPolSignNight(W, 'CAMERA & GRIP', 6, 0.7, { bg: '#0f172a', fg: '#fbbf24', on: 1.2, day: 0.1 }); ks.position.set(0, 6.4, 0.08); cam.g.add(ks);
      laPolRooftopUnits(cam.roof, cam.Wd, 20, 8.35, { count: 1 });
      laMergeStatic(cam.g);
      yield;
      // equipment yard (light towers, a crane arm, real-size grounded grip & generator trucks), scenic shop and prop storage
      const ey = S(1005, 492);
      for (let k = 0; k < 3; k++) { laBox(g, 0.3, 11.0, 0.3, M.steel, ey.x - 6 + k * 4, 5.5, ey.z); laBox(g, 2.2, 1.2, 0.4, laShopLampMat(), ey.x - 6 + k * 4, 11.3, ey.z); }
      laBox(g, 14.0, 0.6, 0.6, new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 }), ey.x + 5, 6.0, ey.z + 3, { rz: 0.4 });
      laBuildGripTruck(g, ey.x - 10, 0.1, ey.z + 8.5, 0, 'KELO GRIP & ELECTRIC', 0x1e3a5f);
      laBuildGripTruck(g, ey.x + 12, 0.1, ey.z + 8.5, 0, 'STUDIO GENERATOR', 0x334155);
      const sc = S(1122, 485);
      const shopWall = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.6, metalness: 0.3 });
      // (the prop store is a house of its own before the shop's east end, as on sheet C-103; both with their big door drawn up)
      for (const [id, name, x, Wd, D, H, door, sy] of [['scenic', 'SCENIC SHOP', sc.x, 32, 20, 13, [-7.0, 1.0, 7.4], 9.6], ['props', 'PROP STORAGE', sc.x + 7.9, 16, 16, 9, [-2.6, 2.6, 5.3], 7.2]]) {
        const sh = laStudioHouse(W, { id, name, Wd, D, H, x, z: sc.z + (id === 'props' ? 26.1 : 10), wall: shopWall, door }), mid = (door[0] + door[1]) / 2, dw = door[1] - door[0];
        laBox(sh.g, dw + 0.7, 0.8, 0.6, M.steel, mid, door[2] + 0.35, 0.3); [door[0] - 0.12, door[1] + 0.12].forEach(q => { laBox(sh.g, 0.24, door[2], 0.2, M.concreteDark, q, door[2] / 2, 0.08); laCyl(sh.g, 0.16, 0.18, 1.45, M.yellow, q + Math.sign(q - mid) * 0.5, 0.82, 0.9, 10); });
        laBox(sh.g, dw + 0.4, 0.16, 1.4, M.concrete, mid, 0.13, 0.6, { rx: 0.06, shadow: false });
        laPolRooftopUnits(sh.roof, Wd, D, H + 0.35, { count: id === 'scenic' ? 2 : 1 });
        const sign = laSignPlane(name, id === 'scenic' ? 10 : 7, 1.2, { bg: '#1f2937', fg: '#e5e7eb' }); sign.position.set(mid, sy, 0.05); sh.g.add(sign);
        laPolSconce(W, sh.g, door[1] + 1.4, 4.2, 0.05); laMergeStatic(sh.g);
      }
      // staff and cast parking along the lot's west side: painted bays and cars (C-103)
      const pk = { x0: L.x0 + 1.5, x1: L.x0 + 14, z0: L.z0 + 3, z1: S(0, 700).z };
      laBox(g, pk.x1 - pk.x0, 0.04, pk.z1 - pk.z0, M.asphalt, (pk.x0 + pk.x1) / 2, 0.12, (pk.z0 + pk.z1) / 2, { shadow: false });
      const spots = [];
      for (let z = pk.z0 + 2.5; z < pk.z1 - 2.5; z += 4.4) { laBox(g, 8.0, 0.02, 0.12, M.paint, pk.x0 + 4.5, 0.15, z - 2.2, { shadow: false }); if ((Math.round(z) * 7) % 5 !== 0) spots.push({ x: pk.x0 + 4.5, z, r: 0, y: 0.14 }); }
      if (typeof laParkedCars === 'function') laParkedCars(W, spots, g);
      laMergeStatic(g);
      W.group.add(g);
      W.studio = W.studio || {};
      W.studio.offices = offices; W.studio.casters = casters; W.studio.costume = costume;
      W.studio.backlot = { bl, fronts: backlotFronts };
      if (typeof laStreetTick === 'function') W.ticks.push(() => laStreetTick(W), () => laHousesFrame(W));
      if (typeof laYardInAdd === 'function') laYardInAdd(W, g, backlotFronts);
      W.done.studioNorth = true;
      // the gate: the studio is entered from Beachfront Boulevard; inside, one shared hub connects
      // Casting, Costume & Make-up, and the Backlot Street Sets without ever leaving the lot or crossing the fence
      laPlace(W, 'studioGate', 'the studio gate', { x: gx, z: L.z1 + 2.2, y: LA_CURB });
      const walkZ = L.z1 - 2.2;
      const hubZ = 17.2; // open courtyard north of guard booth canopy (19.68) and barrier pedestal (20.92)
      const door = laShopToLocal({ g: offices.g }, 0, 2.2);
      const cdoor = laShopToLocal({ g: costume.g }, 0, 2.2);
      const backlotMidZ = (bl.z0 + bl.z1) / 2;
      const backlotEntry = { x: backlotFronts.DINER ? backlotFronts.DINER.x : (bl.x0 + bl.x1) / 2, z: backlotMidZ, y: 0.1 };
      const castingPts = [{ x: gx - 11.5, z: hubZ, y: 0.1 }, { x: gx - 11.5, z: walkZ, y: 0.1 }, { x: door.x, z: walkZ, y: 0.1 }, { x: door.x, z: door.z, y: 0.1 }];
      const costumePts = [{ x: gx + 12.5, z: hubZ, y: 0.1 }, { x: gx + 12.5, z: walkZ, y: 0.1 }, { x: cdoor.x, z: walkZ, y: 0.1 }, { x: cdoor.x, z: cdoor.z, y: 0.1 }];
      const backlotPts = [
        { x: gx, z: -8.1, y: 0.1 },
        { x: bl.x0 - 12.0, z: -8.1, y: 0.1 },
        { x: bl.x0 - 12.0, z: backlotMidZ, y: 0.1 },
        backlotEntry
      ];
      if (W.nav && W.nav.adj && W.places && W.places.studioGate && W.places.studioGate.node) {
        const N = W.nav;
        const addN = (id, p) => {
          const n = { id, x: p.x, z: p.z, y: p.y !== undefined ? p.y : 0.1 };
          N.nodes.push(n); N.adj.set(n, []); N.byId.set(id, n);
          return n;
        };
        const linkN = (a, b) => {
          const d = Math.hypot(a.x - b.x, a.z - b.z);
          N.adj.get(a).push({ n: b, d }); N.adj.get(b).push({ n: a, d });
        };
        // Densify Beachfront Blvd's north sidewalk line along the studio frontage so laNavNearest from
        // any exterior sidewalk/kerb spot always picks the street sidewalk rather than an interior node across the fence
        if (Array.isArray(W.navLines)) {
          let bfLine = null, bestDz = 4.0;
          W.navLines.forEach(line => {
            if (line && line.axis === 'x' && Array.isArray(line.list) && line.list.length >= 2) {
              const dz = Math.abs(line.z - (L.z1 + 3.5));
              if (dz < bestDz) { bestDz = dz; bfLine = line; }
            }
          });
          if (bfLine) {
            let fi = 0;
            for (let sx = L.x0 + 4; sx <= L.x1 - 4; sx += 8) {
              for (let i = 1; i < bfLine.list.length; i++) {
                const a = bfLine.list[i - 1], b = bfLine.list[i];
                if (sx >= a.x && sx <= b.x) {
                  if (Math.abs(a.x - sx) >= 2.0 && Math.abs(b.x - sx) >= 2.0) {
                    const m = addN(`studio:front:${fi++}`, { x: sx, z: bfLine.z, y: LA_CURB });
                    N.adj.set(a, N.adj.get(a).filter(e => e.n !== b));
                    N.adj.set(b, N.adj.get(b).filter(e => e.n !== a));
                    linkN(a, m); linkN(m, b);
                    bfLine.list.splice(i, 0, m);
                  }
                  break;
                }
              }
            }
          }
        }
        const chain = (from, id, name, pts) => {
          let prev = from;
          pts.forEach((p, idx) => {
            const isLast = idx === pts.length - 1;
            const n = addN(isLast ? id : `${id}:s${idx}`, p);
            linkN(prev, n);
            prev = n;
          });
          W.places[id] = { id, name, door: pts[pts.length - 1], node: prev };
          return prev;
        };
        const gateMid = addN('studio:gateIn', { x: gx, z: L.z1 + 1.0, y: LA_CURB });
        const hub = addN('studio:hub', { x: gx, z: hubZ, y: 0.1 });
        linkN(W.places.studioGate.node, gateMid);
        linkN(gateMid, hub);
        chain(hub, 'casting', 'the casting office', castingPts);
        chain(hub, 'costume', 'Costume & Make-up', costumePts);
        chain(hub, 'backlot', 'Backlot Street Sets', backlotPts);
      } else {
        const gateIn = [{ x: gx, z: L.z1 + 2.2, y: LA_CURB }, { x: gx, z: L.z1 + 1.0, y: LA_CURB }, { x: gx, z: hubZ, y: 0.1 }];
        laPlace(W, 'casting', 'the casting office', { x: door.x, z: door.z, y: 0.1 }, [...gateIn, ...castingPts.slice(0, -1)]);
        laPlace(W, 'costume', 'Costume & Make-up', { x: cdoor.x, z: cdoor.z, y: 0.1 }, [...gateIn, ...costumePts.slice(0, -1)]);
        laPlace(W, 'backlot', 'Backlot Street Sets', backlotEntry, [...gateIn, ...backlotPts.slice(0, -1)]);
      }
    }

// A crew member / casting person (a simple figure until the LA crowds dress them, js/lacrowd.js)
function laCrewFigure(shirt) {
      const g = new THREE.Group();
      const skin = new THREE.MeshStandardMaterial({ color: 0xc58c5c, roughness: 0.7 }), cloth = new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.8 }), dark = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.8 });
      const body = new THREE.Group();
      laCyl(body, 0.32, 0.28, 1.1, cloth, 0, 1.75, 0, 12);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 10), skin); head.position.y = 2.55; head.castShadow = true; body.add(head);
      [-0.15, 0.15].forEach(x => laCyl(body, 0.12, 0.1, 1.2, dark, x, 0.6, 0, 8));
      [-0.42, 0.42].forEach(x => laCyl(body, 0.08, 0.07, 1.0, cloth, x, 1.75, 0, 8));
      g.add(body);
      g.userData.body = body;
      g.traverse(o => { if (o.isMesh) o.castShadow = true; });
      return g;
    }

// The slate is in the hands of one of the crew all the time: he waits beside the set with it, comes in with it before the lens,
// and goes back. B: { slate, arm, who(): { root, person }, home, clap: { x, z, yaw }, at(x, z): the same spot for his figure, turn }
function laSlateHold(B, x, z, yaw) {
      const w = B.who(), p = B.at(x, z), s = B.slate;
      w.root.position.x = p.x; w.root.position.z = p.z; w.root.rotation.y = yaw + B.turn;
      s.position.x = x + Math.sin(yaw) * 0.52; s.position.z = z + Math.cos(yaw) * 0.52; s.rotation.y = yaw;
      B.now = { x, z, yaw }; s.visible = true;
      if (w.person && w.person.mixer && !w.person.holds) laPersonHolds(w.person, s);
    }
// Both hands of a person on the two side edges of a thing that goes with them (the slate hung before him, his arms at his sides):
// after every step of their animation each arm is bent, upper arm and forearm, till its palm is there
const LA_PALM = 0.15;   // (units: wrist to the middle of the hand)
function laPersonHolds(P, thing) {
      const bone = n => P.root.getObjectByName(n), arms = ['L', 'R'].map(k => ({ up: bone('upperarm' + k), low: bone('forearm' + k), hand: bone('hand' + k) }));
      P.holds = thing;
      if (arms.some(a => !a.up || !a.low || !a.hand)) return;
      const v = () => new THREE.Vector3(), s = v(), e = v(), h = v(), t = v(), d = v(), pole = v(), a = v(), b = v(), box = new THREE.Box3(), q = new THREE.Quaternion(), pq = new THREE.Quaternion(), rq = new THREE.Quaternion();
      // (the bone turned in the world so that what lay along `from` lies along `to`)
      const aim = (o, from, to) => { q.setFromUnitVectors(from.normalize(), to.normalize()); o.parent.getWorldQuaternion(pq); o.quaternion.premultiply(pq).premultiply(q).premultiply(pq.invert()); o.updateMatrixWorld(true); };
      let edge = null;
      const pose = () => {
        if (!thing.visible || !thing.parent) return;
        P.root.updateWorldMatrix(true, true); thing.updateWorldMatrix(true, true);
        const G = thing.userData.grips;   // (where each hand holds it, in its own frame; none: that arm is left to the clip)
        if (!edge && !G) {   // (the board without its arm, in its own frame)
          const inv = thing.matrixWorld.clone().invert(); box.makeEmpty();
          thing.traverseVisible(o => { if (o.isMesh && o.geometry.attributes.position) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).applyMatrix4(inv)); } });
          if (box.isEmpty()) return;
          edge = { w: Math.min(0.3, (box.max.x - box.min.x) / 2), y: box.min.y + (box.max.y - box.min.y) * 0.3, z: (box.min.z + box.max.z) / 2 };
        }
        for (const [i, A] of arms.entries()) {
          if (G && !(i ? G.R : G.L)) continue;
          A.up.getWorldPosition(s); A.low.getWorldPosition(e); A.hand.getWorldPosition(h);
          let side = i ? -1 : 1;
          if (G) thing.localToWorld(t.fromArray(i ? G.R : G.L)); else { thing.worldToLocal(t.copy(s)); side = Math.sign(t.x) || 1; thing.localToWorld(t.set(side * edge.w, edge.y, edge.z)); }
          const l1 = s.distanceTo(e), l2 = e.distanceTo(h) + LA_PALM, D = Math.min((l1 + l2) * 0.995, Math.max(0.05, s.distanceTo(t)));
          d.copy(t).sub(s).normalize();
          // (the elbow down and a little out and back)
          (G ? P.root : thing).getWorldQuaternion(rq); pole.set(side * 0.5, -1, -0.3).applyQuaternion(rq); pole.addScaledVector(d, -pole.dot(d)).normalize();
          const c = Math.max(-1, Math.min(1, (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D)));
          a.copy(e).sub(s); b.copy(d).multiplyScalar(c).addScaledVector(pole, Math.sqrt(1 - c * c)); aim(A.up, a, b);
          A.low.getWorldPosition(e); A.hand.getWorldPosition(h);
          a.copy(h).sub(e); b.copy(t).sub(e); aim(A.low, a, b);
        }
      };
      const step = P.mixer.update.bind(P.mixer);
      P.mixer.update = dt => { const r = step(dt); pose(); return r; };
      pose();
    }
function laSlateGo(B, where) {
      if (!B) return Promise.resolve();
      const to = B[where];
      const a = B.now || B.home, d = Math.hypot(to.x - a.x, to.z - a.z);
      if (d < 0.05 || typeof keloTween !== 'function') { laSlateHold(B, to.x, to.z, to.yaw); return Promise.resolve(); }
      const way = Math.atan2(to.x - a.x, to.z - a.z), turn = (p, q, k) => p + Math.atan2(Math.sin(q - p), Math.cos(q - p)) * k, ms = 500 + d / 2.6 * 1000, t = 250 / ms, P = B.who().person;
      const walks = on => { if (P && P.walk) { P.w = on; P.walk.weight = on; if (P.idle) P.idle.weight = 1 - on; } };
      let last = 0;
      return keloTween(ms, k => {
        const m = Math.max(0, Math.min(1, (k - t) / (1 - 2 * t)));   // (he turns, goes, turns)
        laSlateHold(B, a.x + (to.x - a.x) * m, a.z + (to.z - a.z) * m, k < 1 - t ? turn(a.yaw, way, Math.min(1, k / t)) : turn(way, to.yaw, (k - 1 + t) / t));
        walks(k >= 1 ? 0 : Math.min(1, k / t, (1 - k) / t));
        if (P && P.mixer && !B.crowd) P.mixer.update(Math.max(0, k - last) * ms / 1000);
        last = k;
      });
    }

// The script's board on her knees: ply with a sheet under its clip
function laScriptBoard(W, g, y) {
      const b = new THREE.Group(), U = LA_U; b.userData.laKeep = true; b.name = 'script-board';
      laBox(b, 0.23 * U, 0.32 * U, 0.005 * U, new THREE.MeshStandardMaterial({ color: 0x7a5430, roughness: 0.6 }), 0, 0, 0); laBox(b, 0.21 * U, 0.29 * U, 0.003 * U, new THREE.MeshStandardMaterial({ color: 0xf3efe4, roughness: 0.9 }), 0, -0.01 * U, 0.004 * U, { shadow: false }); laBox(b, 0.1 * U, 0.03 * U, 0.012 * U, laMaterials().steel, 0, 0.145 * U, 0.004 * U, { shadow: false });
      b.position.set(-9.36 + 0.711 * 0.62, y + 0.72 * U, -4.88 - 0.703 * 0.62); b.rotation.set(-0.75, 2.35 + Math.PI, 0, 'YXZ'); g.add(b);
      return b;
    }

// Shared architectural detail for a sound stage's elephant door (reference: 6.9 m x 7.5 m
// Hollywood soundstage elephant door with steel frame, corrugated ribs, concrete access ramp & bollards)
function laStageElephantDoor(parent, x, z, dir, M, open = 0) {   // (open: how high its curtain is drawn up)
      // dir = +1 when front wall faces +z (Stage 2 local), -1 when front wall faces -z (Stages 1 & 3 world)
      const curtain = M.stageDoor || (M.stageDoor = new THREE.MeshStandardMaterial({ color: 0x9b958a, roughness: 0.55, metalness: 0.25 }));   // (painted steel, as his drawing has it; the bare steel showed the sky's blue)
      laBox(parent, 11.0, 12.0 - open, 0.3, curtain, x, open + (12.0 - open) / 2, z + dir * 0.1);
      // Horizontal corrugated door slats & heavy steel header/jambs
      for (let ry = open + 1.2; ry < 11.6; ry += 1.15) laBox(parent, 10.6, 0.12, 0.12, M.concreteDark, x, ry, z + dir * 0.25, { shadow: false });
      laBox(parent, 11.8, 0.55, 0.75, M.concreteDark, x, 12.2, z + dir * 0.35);
      [-5.65, 5.65].forEach(dx => laBox(parent, 0.45, 12.2, 0.55, M.concreteDark, x + dx, 6.1, z + dir * 0.2));
      // Concrete loading access ramp (C-103) sloping from door threshold to lot asphalt
      laBox(parent, 11.6, 0.28, 3.2, M.concrete, x, 0.22, z + dir * 1.75, { rx: dir * 0.06, shadow: false });
      [-5.7, 5.7].forEach(dx => laBox(parent, 0.28, 0.36, 3.2, M.concreteDark, x + dx, 0.28, z + dir * 1.75, { shadow: false }));
      // Yellow safety bollards flanking the elephant door
      [-6.2, 6.2].forEach(dx => laCyl(parent, 0.16, 0.18, 1.45, M.yellow, x + dx, 0.82, z + dir * 1.2, 10));
    }

// What a big plain stage wall has on it (BUG-161: bare walls 40 m long): buttresses, a painted base, a belt course,
// rainwater pipes, a caged roof ladder, a fire door with its lamp, and on the street side the stage's name and a painted
// poster with its own lamps. The posters are the game's own films.
// What stands painted on each stage: seen from the gate they are 1, 2, 3 from left to right, as in his drawing. The ids, files and halls keep the plan's numbers (from the west)
const LA_STAGE_SAYS = { 1: '3', 2: '2', 3: '1' };
const LA_STAGE_POSTERS = [['THE LAST\nORCHARD', '#8a3b1c', '#ffe9c4'], ['MIDNIGHT\nEXPRESS WEST', '#16324f', '#f7d774'], ['KELO AND\nTHE STARS', '#4a2370', '#ffe9f4']];
// Letters painted on a stage's wall: paint, so no plate behind them and no light of their own by night (they were white panels that glowed)
function laWallPaint(text, w, h) {
      const m = laSignPlane(text, w, h, { bg: null, fg: '#2b3440', family: 'Arial Black, Arial, sans-serif' });
      m.material.roughness = 0.9; Object.assign(m.material, { depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.receiveShadow = true;
      return m;
    }
function laStageDress(W, g, M, st, i) {
      const w = st.x1 - st.x0, d = st.z1 - st.z0, cx = (st.x0 + st.x1) / 2, cz = (st.z0 + st.z1) / 2, H = 20, U = LA_U;
      const front = st.plain, two = st.n === '2'; st.fx = x => (two ? cx - x : x); st.fz = z => (two ? st.z0 - z : z);   // (Stage 2's front is in its own frame, turned to the north)
      const base = W.stageBaseMat || (W.stageBaseMat = new THREE.MeshStandardMaterial({ color: 0xb3a285, roughness: 0.85 })), butt = W.stageButtMat || (W.stageButtMat = new THREE.MeshStandardMaterial({ color: 0xd9c8a6, roughness: 0.9 }));
      if (typeof finishMaterial === 'function' && !base.userData.finish) { finishMaterial(base, 'plaster'); finishMaterial(butt, 'plaster'); }
      const sh = { shadow: false };
      // the street side (south) and the two ends
      laBox(g, w + 0.1, 1.5 * U, 0.12, base, cx, 0.75 * U + 0.1, st.z1 + 0.03, sh);
      laBox(g, w + 0.14, 0.25 * U, 0.2, butt, cx, 8.6 * U, st.z1 + 0.05, sh);
      const n = Math.max(3, Math.round(w / (7 * U)));
      for (let k = 0; k <= n; k++) laBox(g, 0.5 * U, H - 0.4, 0.35 * U, butt, st.x0 + 0.4 + k * (w - 0.8) / n, H / 2, st.z1 + 0.15);
      const nd = Math.max(2, Math.round(d / (7 * U)));
      [-1, 1].forEach(sd => {
        const x = sd < 0 ? st.x0 : st.x1;
        laBox(g, 0.12, 1.5 * U, d, base, x + sd * 0.03, 0.75 * U + 0.1, cz, sh); laBox(g, 0.2, 0.25 * U, d, butt, x + sd * 0.05, 8.6 * U, cz, sh);
        for (let k = 1; k < nd; k++) laBox(g, 0.35 * U, H - 0.4, 0.5 * U, butt, x + sd * 0.15, H / 2, st.z0 + k * d / nd);
      });
      // the front (north): the painted base between its doors, the belt course above them
      const f = st.n === '2' ? -1 : 1, open = [[cx + (f < 0 ? 3 : -2) - 6.6, cx + (f < 0 ? 3 : -2) + 6.6], f < 0 ? [cx - 8.4, cx - 5.6] : [cx + 6.8, cx + 9.2]].sort((a, b) => a[0] - b[0]);
      let from = st.x0;
      [...open, [st.x1, st.x1]].forEach(([a, b]) => { if (a - from > 0.3) laBox(front, a - from, 1.5 * U, 0.12, base, st.fx((from + a) / 2), 0.75 * U + 0.1, st.fz(st.z0 - 0.03), sh); from = Math.max(from, b); });
      laBox(front, w + 0.14, 0.25 * U, 0.2, butt, st.fx(cx), 8.6 * U, st.fz(st.z0 - 0.05), sh);
      // rainwater pipes with their hoppers, beside every other buttress
      for (let k = 1; k < n; k += 2) { const x = st.x0 + 0.4 + k * (w - 0.8) / n + 0.55 * U; laCyl(g, 0.06 * U, 0.06 * U, H - 1.4, M.steel, x, (H - 1.4) / 2 + 0.2, st.z1 + 0.18, 8, sh); laBox(g, 0.35 * U, 0.3 * U, 0.25 * U, M.steel, x, H - 1.1, st.z1 + 0.2, sh); }
      // the roof ladder: 0.45 m wide, rungs every 0.3 m, its cage from 2.2 m up
      const lx = st.x0 + 0.4 + (w - 0.8) / n * (n - 0.5), lz = st.z1 + 0.35;
      [-1, 1].forEach(e => laBox(g, 0.05 * U, H + 0.8, 0.05 * U, M.steel, lx + e * 0.225 * U, (H + 0.8) / 2 + 0.6, lz, sh));
      for (let y = 0.5 * U; y < H; y += 0.3 * U) laBox(g, 0.45 * U, 0.03 * U, 0.03 * U, M.steel, lx, y, lz, sh);
      for (let y = 2.4 * U; y < H; y += 1.2 * U) { [-1, 1].forEach(e => laBox(g, 0.03 * U, 0.05 * U, 0.7 * U, M.steel, lx + e * 0.35 * U, y, lz + 0.35 * U, sh)); laBox(g, 0.73 * U, 0.05 * U, 0.03 * U, M.steel, lx, y, lz + 0.7 * U, sh); }
      // the stage's name, high up, and the poster between two buttresses with a row of lamps over it
      const bay = (w - 0.8) / n, nm = laWallPaint('STAGE ' + LA_STAGE_SAYS[st.n], Math.min(bay - 1.4, 9), 1.7);
      nm.position.set(st.x0 + 0.4 + bay * 0.5, 16.2, st.z1 + 0.12); g.add(nm);
      const [title, bg, fg] = LA_STAGE_POSTERS[i % 3], pb = 1 + (n > 4 ? 1 : 0), px = st.x0 + 0.4 + bay * (pb + 0.5), pw = bay - 1.6, ph = pw * 0.62, py = 7.2;
      laBox(g, pw + 0.4, ph + 0.4, 0.14, M.steel, px, py, st.z1 + 0.1, sh);
      const post = laPolSignNight(W, title, pw, ph, { bg, fg, family: 'Georgia, serif', on: 1.0, day: 0.5 }); post.position.set(px, py, st.z1 + 0.2); g.add(post);
      const strip = W.stageLampMat || (W.stageLampMat = laPolNightMat(W, { color: 0xfff3d6, emissive: 0xffe2b0, on: 2.0, day: 0.05 }));
      [-0.3, 0, 0.3].forEach(f => { laBox(g, 0.05 * U, 0.05 * U, 0.8 * U, M.steel, px + f * pw, py + ph / 2 + 0.55, st.z1 + 0.5 * U, sh); laBox(g, 0.5 * U, 0.12 * U, 0.2 * U, strip, px + f * pw, py + ph / 2 + 0.5, st.z1 + 0.85 * U, sh); });
      (W.poolSpots = W.poolSpots || []).push({ x: px, y: 0.1, z: st.z1 + 2.4, size: 12, k: 0.6 }, { x: cx + 6.4, y: 0.1, z: st.z0 - 2.0, size: 10, k: 0.9 });
    }

// --- Studio south: the three sound stages; Stage 2 fitted out inside ------------------------------------------
function* laBuildStudioSouth(W) {
      const M = laMaterials(), L = laLot('studioSouth'), g = new THREE.Group();
      g.name = 'la-studio-south';
      const S = (px, py) => laSheet(px, py);
      laBox(g, L.w, 0.1, L.d, laFloor('asphalt', { color: 0xa09c94 }), L.cx, 0.05, L.cz, { shadow: false });
      const shell = new THREE.MeshStandardMaterial({ color: 0xe6dabf, roughness: 0.85 });
      const stages = [[690, 820, '1'], [843, 970, '2'], [995, 1120, '3']].map(([a, b, n]) => ({ x0: S(a, 0).x, x1: S(b, 0).x, z0: S(0, 1000).z, z1: S(0, 1145).z, n }));
      W.studio = W.studio || {};
      for (const st of stages) {
        yield;
        const w = st.x1 - st.x0, d = st.z1 - st.z0, cx = (st.x0 + st.x1) / 2, cz = (st.z0 + st.z1) / 2, H = 20;
        if (st.n === '2') { W.studio.stage = yield* laBuildStageTwo(W, st, H); continue; }
        const open = 7.4, sh = laStudioHouse(W, { id: 'stage' + st.n, name: 'Sound Stage ' + LA_STAGE_SAYS[st.n], Wd: w, D: d, H, top: H, x: cx, z: st.z0, ry: Math.PI, wall: shell, door: [2.0 - 5.5, 2.0 + 5.5, open] });   // (its big door drawn up to 4.5 m: one looks into the hall)
        const fp = st.plain = new THREE.Group(); fp.userData.laKeep = true; g.add(fp);   // (what the front has till its model is here: js/lastudiolot.js laFaceTick)
        for (let k = -2; k <= 2; k++) if (k) laBox(fp, 0.5, H, 0.45, M.concreteDark, cx + k * (w * 0.2), H / 2, cz - d / 2 - 0.15);   // (the front's; the street side has its buttresses from laStageDress: these stood before its film posters)
        // Exterior HVAC/electrical conduit runs on front facade
        [-w * 0.36, w * 0.36].forEach(dx => {
          laCyl(fp, 0.16, 0.16, H - 1.5, M.steel, cx + dx, H / 2, st.z0 - 0.22, 8);
          laBox(fp, 0.7, 0.9, 0.45, M.steel, cx + dx, 2.2, st.z0 - 0.25);
        });
        laMergeStatic(sh.g); st.shop = sh;
        const nm = laWallPaint(LA_STAGE_SAYS[st.n], 4, 5); nm.position.set(cx, H - 4, st.z0 - 0.08); nm.rotation.y = Math.PI; fp.add(nm);
        laStageElephantDoor(g, cx - 2.0, st.z0, -1, M, open);
        laBox(g, 2.2, 3.8, 0.2, M.canopy, cx + 8.0, 1.9, st.z0 - 0.1);
        laCyl(g, 0.18, 0.18, 0.1, new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff2020, emissiveIntensity: 0.3 }), cx + 8.0, 4.4, st.z0 - 0.2, 10, { rx: Math.PI / 2 });
        laPolSconce(W, g, cx + 6.4, 3.4, st.z0 - 0.12, Math.PI);
      }
      for (let i = 0; i < stages.length; i++) { yield; const st = stages[i]; if (st.n === '2') { const t = W.studio.stage; st.shop = { g: t.g, Wd: t.w, D: t.d }; st.plain = t.plain; } laStageDress(W, g, M, st, i); laMergeStatic(st.plain); laFaceAdd(W, { file: 'lot-front' + st.n + '.glb', shop: st.shop, plain: [st.plain], h: 32 }); }
      laYardAdd(W, g, stages); laLockAdd(W);
      yield;
      // Classic Hollywood studio water tower west of Stage 1
      const wt = S(672, 1080);
      [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]].forEach(([dx, dz]) => laBox(g, 0.35, 16.0, 0.35, M.steel, wt.x + dx, 8.0, wt.z + dz, { rz: -dx * 0.04, rx: dz * 0.04 }));
      [5.5, 11.0].forEach(hy => laBox(g, 4.4, 0.2, 4.4, M.steel, wt.x, hy, wt.z));
      laBox(g, 5.0, 0.3, 5.0, M.steel, wt.x, 16.0, wt.z);
      laCyl(g, 3.2, 3.2, 5.8, M.white, wt.x, 19.0, wt.z, 18);
      const wtCone = new THREE.Mesh(new THREE.ConeGeometry(3.6, 2.4, 18), M.canopy);
      wtCone.position.set(wt.x, 23.1, wt.z); wtCone.castShadow = true; g.add(wtCone);
      const wtSign = laPolSignNight(W, 'KELO STUDIOS', 4.6, 1.0, { bg: '#f1f2f4', fg: '#1e3a5f', on: 1.2, day: 0.1, family: 'Arial Black, Arial, sans-serif' });
      wtSign.position.set(wt.x, 19.2, wt.z - 3.28); wtSign.rotation.y = Math.PI; g.add(wtSign);
      laMergeStatic(g);
      W.group.add(g);
      W.done.studioSouth = true;
      W.ticks.push((t, dt) => laStageCrewTick(W, dt));
      const st2 = W.studio.stage;
      const door = laShopToLocal(st2, st2.door.x, st2.door.z + 2.0);
      laPlace(W, 'stage2', 'Sound Stage 2', { x: door.x, z: door.z, y: LA_CURB });
    }

// The stage's working light: six of its own Fresnel heads (fresnel-light.glb, real size) hung from the grid, looking straight
// down. Drawn as copies of one; the room's one light stands for all of them. Gives back the lamps' glass, to dim for a take
function laStageGridLamps(inner, gridY) {
      const at = []; for (const x of [-7, 0, 7]) for (const z of [-7, -15]) at.push([x, z]);
      const glass = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1dc, emissiveIntensity: 2.4 }), m = new THREE.Matrix4(), down = new THREE.Matrix4().makeRotationX(Math.PI / 2);
      glass.userData.laNoShare = true;
      const copies = (geo, mat) => {
        const im = new THREE.InstancedMesh(geo, mat, at.length);
        at.forEach(([x, z], i) => im.setMatrixAt(i, m.makeTranslation(x, gridY - 0.62, z).multiply(down)));
        perfInstanceBounds(im);
        im.castShadow = false; im.userData.laKeep = true; im.userData.castLocked = true; im.name = 'stage-grid-lamp';
        inner.add(im);
      };
      copies(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 16).rotateX(Math.PI / 2).translate(0, 0.05, 0.37), glass);
      laLoadStudioGlb('fresnel-light.glb').then(root => {
        const head = root && laStudioIsLive(inner) && laCloneStudioGlb(root, 'Head', LA_U, null);
        if (!head) return;
        head.updateMatrixWorld(true);
        head.traverse(o => { if (o.isMesh) copies(o === head ? o.geometry : o.geometry.applyMatrix4(o.matrixWorld), o.material); });
      });
      return glass;
    }

// Stage 2: the shell (its roof hides while he is inside), the sound-proof door with its red light, the
// lighting grid, lights on stands, two cameras, a boom, the director's chair and video village. The set
// of the day is built when a shoot starts (laStageSet).
function* laBuildStageTwo(W, st, H) {
      const M = laMaterials(), w = st.x1 - st.x0, d = st.z1 - st.z0;
      // its frame: front (the door side) facing north onto Beachfront Boulevard, so ry = PI
      const sh = laShopShell(W, { id: 'stage2', name: 'Sound Stage 2', Wd: w, D: d, H, top: H, x: (st.x0 + st.x1) / 2, z: st.z0, ry: Math.PI, wall: new THREE.MeshStandardMaterial({ color: 0xe6dabf, roughness: 0.85 }), inner: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.95 }), ceiling: new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 }) });
      const g = sh.g, f = new THREE.Group();
      const plug = new THREE.Group(), LK = LA_LOCK, wallMat = new THREE.MeshStandardMaterial({ color: 0xe6dabf, roughness: 0.85 }); plug.userData.laKeep = true; g.add(plug);   // (the big door's lower half: there while he looks from inside, half open to who comes by: js/lastudiolot.js laLockTick)
      laFrontWall(f, w, H, [{ x0: 6.0, x1: 8.0, y0: 0, y1: 3.8 }, { x0: LK.x0, x1: LK.x1, y0: 0, y1: LK.h }], wallMat);
      laBox(plug, LK.x1 - LK.x0, LK.h, 0.3, wallMat, (LK.x0 + LK.x1) / 2, LK.h / 2, -0.15, { shadow: false });
      const fp = new THREE.Group(); fp.userData.laKeep = true; g.add(fp);
      const nm = laWallPaint('2', 4, 5); nm.position.set(0, H - 4, 0.08); fp.add(nm);
      laStageElephantDoor(f, -3, 0, 1, M, LK.h); laBox(plug, 11.0, LK.h, 0.3, M.stageDoor, -3, LK.h / 2, 0.1);
      yield;
      // (the front wall's inside: the same black acoustic lining as the other walls, on battens, round the door)
      const lining = new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 0.95 }), batten = new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.9 });
      [[-w / 2 + 0.4, LK.x0, 0.1, H - 0.3], [LK.x0, LK.x1, LK.h, H - 0.3], [LK.x0, LK.x1, 0.1, LK.h, plug], [LK.x1, 6.0, 0.1, H - 0.3], [8.0, w / 2 - 0.4, 0.1, H - 0.3], [6.0, 8.0, 3.8, H - 0.3]].forEach(([a, b, c, d2, to = f]) => laBox(to, b - a, d2 - c, 0.06, lining, (a + b) / 2, (c + d2) / 2, -0.36, { shadow: false }));
      for (let y = 4.4; y < H - 1; y += laM(2.4)) (y > LK.h ? [[-w / 2 + 0.4, w / 2 - 0.4, f]] : [[-w / 2 + 0.4, LK.x0, f], [LK.x0, LK.x1, plug], [LK.x1, w / 2 - 0.4, f]]).forEach(([a, b, to]) => laBox(to, b - a, 0.12, 0.08, batten, (a + b) / 2, y, -0.4, { shadow: false }));
      yield;
      // (its number painted large on the sides too, as on real lots; the street side has its name, js/lastudio.js laStageDress)
      [[-w / 2, -d / 2, -Math.PI / 2], [w / 2, -d / 2, Math.PI / 2]].forEach(([nx, nz, r]) => { const q = nm.clone(); q.position.set(nx + Math.sin(r) * 0.03, H - 4.5, nz + Math.cos(r) * 0.03); q.rotation.y = r; g.add(q); });
      const sound = laSignPlane('SOUND STAGE · QUIET PLEASE', 5, 0.5, { bg: '#0f172a', fg: '#f8fafc' }); sound.position.set(7.0, 4.4, 0.08); f.add(sound);
      const red = new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff0a06, emissiveIntensity: 0.2 });
      const lamp = laCyl(f, 0.22, 0.22, 0.12, red, 7.0, 5.1, 0.12, 12, { rx: Math.PI / 2 });
      lamp.userData.laKeep = true;
      laPolSconce(W, f, 5.4, 3.4, 0.08);
      yield;
      // Exterior HVAC/electrical conduit runs
      [-w * 0.36, w * 0.36].forEach(dx => {
        laCyl(fp, 0.16, 0.16, H - 1.5, M.steel, dx, H / 2, 0.22, 8);
        laBox(fp, 0.7, 0.9, 0.45, M.steel, dx, 2.2, 0.25);
      });
      for (let k = -2; k <= 2; k++) { if (k === 0) continue; laBox(fp, 0.5, H, 0.45, M.concreteDark, k * (w * 0.2), H / 2, -0.15); }
      g.add(f);
            const inner = laInteriorGroup(g, sh.F);
      yield;
      // lighting grid overhead and lamps hanging from it
      for (let x = -w / 2 + 3; x < w / 2 - 2; x += 4) laBox(inner, 0.15, 0.15, d - 4, M.steel, x, H - 4.0, -d / 2);
      for (let z = -3; z > -d + 2; z -= 4) laBox(inner, w - 4, 0.15, 0.15, M.steel, 0, H - 4.0, z);
      yield;
      // the floor marks for the scene (three tape crosses), the director's chair, video village
      const markZ = [-11.5, -14.5, -12.5], markX = [-3.5, 0.5, 4.0];
      const marks = markX.map((x, i) => { laBox(inner, 0.7, 0.02, 0.08, M.yellow, x, 0.02, markZ[i], { shadow: false }); laBox(inner, 0.08, 0.02, 0.7, M.yellow, x, 0.02, markZ[i], { shadow: false }); return { x, z: markZ[i] }; });
      const dc = new THREE.Group(); dc.position.set(-7.5, 0, -5.0); dc.userData.laKeep = true;
      const canvasM = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.9 });
      canvasM.userData.laNoShare = true;
      const dcParts = [
        laBox(dc, 0.9, 0.08, 0.8, canvasM, 0, 1.15, 0),
        laBox(dc, 0.9, 0.6, 0.06, canvasM, 0, 1.6, -0.4),
        ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => laBox(dc, 0.06, 1.2, 0.06, M.boardwalk, a * 0.4, 0.6, b * 0.35, { rx: b * 0.2 }))
      ];
      const dn = laSignPlane('DIRECTOR', 0.74, 0.22, { bg: '#1f2937', fg: '#f8fafc' }); dn.position.set(0, 1.62, -0.352); dc.add(dn);
      inner.add(dc);
      laSwapStudioProp(dc, dcParts, 'directors-chair.glb', 'Body', null);
      const workMat = laStageGridLamps(inner, H - 4.0);
      laMergeStatic(g);
      yield;
      // moving / switching parts (kept apart from the merge): Fresnel lights + beams, dolly/tripod cameras, boom, clapperboard
      const lights = [], spotLights = [], lightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4d6, emissiveIntensity: 0 });
      [[-8, -9], [8, -9], [-1.2, -20.6], [10.5, -13]].forEach(([x, z], idx) => {
        const s = new THREE.Group(); s.position.set(x, sh.F, z); s.userData.laKeep = true;
        // C-stand with 3 splayed legs and riser collars
        const standParts = [
          laCyl(s, 0.045, 0.055, 3.6, M.steel, 0, 1.8, 0, 8),
          laCyl(s, 0.08, 0.08, 0.14, M.dark, 0, 1.4, 0, 8),
          laCyl(s, 0.07, 0.07, 0.12, M.dark, 0, 2.6, 0, 8),
          ...[0, 2.1, 4.2].map(a => laBox(s, 0.06, 0.05, 1.05, M.steel, Math.cos(a) * 0.42, 0.14, Math.sin(a) * 0.42, { ry: a }))
        ];
        // U-yoke + Fresnel lamp housing + 4 barn doors (no drawn cone of light: it lay as a hard-edged fan on wall and floor)
        const head = new THREE.Group(); head.position.y = 3.75;
        const headParts = [
          laBox(head, 0.96, 0.06, 0.1, M.steel, 0, -0.4, 0),
          ...[-0.45, 0.45].map(sx => laBox(head, 0.06, 0.5, 0.1, M.steel, sx, -0.15, 0)),
          laCyl(head, 0.36, 0.4, 0.72, M.dark, 0, 0.05, 0, 12, { rx: Math.PI / 2 }),
          laBox(head, 0.68, 0.28, 0.03, M.dark, 0, 0.44, 0.48, { rx: -0.45, shadow: false }),
          laBox(head, 0.68, 0.28, 0.03, M.dark, 0, -0.34, 0.48, { rx: 0.45, shadow: false }),
          laBox(head, 0.28, 0.66, 0.03, M.dark, -0.44, 0.05, 0.48, { ry: 0.45, shadow: false }),
          laBox(head, 0.28, 0.66, 0.03, M.dark, 0.44, 0.05, 0.48, { ry: -0.45, shadow: false })
        ];
        laCyl(head, 0.32, 0.32, 0.04, lightMat, 0, 0.05, 0.37, 12, { rx: Math.PI / 2, shadow: false });
        if (idx < 2) {
          const sp = new THREE.SpotLight(0xfff4d6, 0, 34, Math.PI / 3.8, 0.55, 1.1);
          sp.position.set(0, 0.05, 0.4);
          sp.target.position.set(0, 0.05, 9.0);
          sp.layers.enable(LA_LAYER);
          head.add(sp); head.add(sp.target);
          spotLights.push(sp);
        }
        s.add(head);
        head.lookAt(0, sh.F + 1.5, -13);
        g.add(s);
        laSwapStudioProp(s, standParts, 'fresnel-light.glb', 'Stand', null);
        laSwapStudioProp(head, headParts, 'fresnel-light.glb', 'Head', null);
        lights.push(s);
      });
      yield;
      // Dolly track for Camera A
      [-2.95, -2.05].forEach(rx => laCyl(g, 0.035, 0.035, 4.6, M.steel, rx, sh.F + 0.04, -6.5, 8, { rx: Math.PI / 2 }));
      for (let t = 0; t < 7; t++) laBox(g, 1.1, 0.04, 0.1, M.dark, -2.5, sh.F + 0.02, -4.5 - t * 0.65);
      const cams = [];
      [[-2.5, -5.6], [5.5, -7.0]].forEach(([x, z], i) => {
        const c = new THREE.Group(); c.position.set(x, sh.F, z); c.userData.laKeep = true; c.userData.baseZ = z;
        if (i === 0) {
          // Wheeled dolly cart + riser column
          laBox(c, 1.05, 0.14, 1.25, M.dark, 0, 0.18, 0);
          [-0.45, 0.45].forEach(wx => [-0.45, 0.45].forEach(wz => laCyl(c, 0.09, 0.09, 0.08, M.steel, wx, 0.1, wz, 10, { rz: Math.PI / 2 })));
          laCyl(c, 0.12, 0.14, 1.85, M.steel, 0, 1.15, 0, 10);
        } else {
          // Heavy tripod legs
          [0, 2.1, 4.2].forEach(a => laBox(c, 0.07, 2.0, 0.07, M.steel, Math.cos(a) * 0.45, 0.95, Math.sin(a) * 0.45, { rz: Math.cos(a) * 0.3, rx: -Math.sin(a) * 0.3 }));
        }
        const body = new THREE.Group(); body.position.y = 2.2;
        const sdiMat = new THREE.MeshStandardMaterial({ color: 0x0b1220, emissive: 0x60a5fa, emissiveIntensity: 0.7 });
        sdiMat.userData.laNoShare = true;
        // Cinema camera body, top handle, magazine, prime lens, matte box, follow focus & SDI monitor
        const camParts = [
          laCyl(body, 0.2, 0.22, 0.18, M.steel, 0, -0.25, 0, 10),
          laCyl(body, 0.025, 0.025, 0.65, M.steel, 0.22, -0.22, 0.35, 6, { rx: 0.9, rz: -0.2 }),
          laBox(body, 0.48, 0.46, 0.86, M.dark, 0, 0, 0),
          laBox(body, 0.12, 0.1, 0.55, M.steel, 0, 0.3, 0.02),
          laCyl(body, 0.22, 0.22, 0.2, M.dark, 0, 0.34, 0.22, 12, { rz: Math.PI / 2 }),
          laCyl(body, 0.14, 0.17, 0.46, M.dark, 0, 0.02, -0.64, 12, { rx: Math.PI / 2 }),
          laCyl(body, 0.17, 0.17, 0.06, M.steel, 0, 0.02, -0.58, 12, { rx: Math.PI / 2 }),
          laBox(body, 0.46, 0.36, 0.18, M.dark, 0, 0.02, -0.94),
          laBox(body, 0.48, 0.03, 0.24, M.dark, 0, 0.25, -0.98, { rx: 0.35, shadow: false }),
          laCyl(body, 0.11, 0.11, 0.06, M.steel, -0.28, -0.02, -0.56, 10, { rz: Math.PI / 2 }),
          laBox(body, 0.34, 0.24, 0.04, sdiMat, 0.34, 0.12, 0.25, { ry: Math.PI / 2, shadow: false })
        ];
        const tally = laCyl(body, 0.055, 0.055, 0.06, new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff0a06, emissiveIntensity: 0 }), 0, 0.38, -0.25, 8);
        c.add(body); c.userData.body = body; c.userData.tally = tally;
        g.add(c);
        laSwapStudioProp(body, camParts, 'cinema-camera.glb', 'Body', null);
        cams.push(c);
      });
      yield;
      // Boom pole with shockmount + fuzzy blimp windscreen (west side, clear of Camera B close-up sightline)
      const boom = new THREE.Group(); boom.userData.laKeep = true; boom.position.set(-5.2, sh.F, -8.6);
      const boomArm = new THREE.Group(); boomArm.position.set(0, 2.45, 0); boomArm.rotation.set(-0.2, 0, 0, 'YXZ');   // (beside the man's head, its mic just over the picture)
      const blimpMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.95 });
      blimpMat.userData.laNoShare = true;
      const boomParts = [
        laCyl(boomArm, 0.03, 0.035, 5.4, M.steel, 0, 1.0, -1.8, 8, { rx: 1.12 }),
        laCyl(boomArm, 0.11, 0.11, 0.56, blimpMat, 0, 2.15, -4.15, 10, { rx: Math.PI / 2 }),
        laCyl(boomArm, 0.07, 0.07, 0.16, M.dark, 0, 2.15, -3.85, 8, { rx: Math.PI / 2 })
      ];
      boom.add(boomArm); boom.userData.arm = boomArm;
      g.add(boom);
      laSwapStudioProp(boomArm, boomParts, 'boom-mic.glb', 'Body', null);
      yield;
      // 3D Clapperboard / Slate near Camera A
      const slate = new THREE.Group(); slate.userData.laKeep = true; slate.position.set(-0.9, sh.F + 1.55, -7.8); slate.visible = false;
      const boardParts = [
        laBox(slate, 0.56, 0.42, 0.04, M.dark, 0, 0, 0),
        laBox(slate, 0.48, 0.26, 0.01, M.white, 0, -0.05, 0.025, { shadow: false })
      ];
      const clapArm = new THREE.Group(); clapArm.position.set(-0.28, 0.22, 0);
      const clapParts = [laBox(clapArm, 0.56, 0.09, 0.045, M.white, 0.28, 0.045, 0)];
      for (let s = 0; s < 4; s++) clapParts.push(laBox(clapArm, 0.08, 0.095, 0.05, M.dark, 0.07 + s * 0.14, 0.045, 0));
      slate.add(clapArm); slate.userData.arm = clapArm;
      g.add(slate);
      laSwapStudioProp(slate, boardParts, 'clapperboard.glb', 'Board', null);
      laSwapStudioProp(clapArm, clapParts, 'clapperboard.glb', 'ClapArm', null);
      yield;
      // the crew: director, camera operator, boom operator
      const crew = { director: laCrewFigure(0x111827), camera: laCrewFigure(0x2563eb), boom: laCrewFigure(0x16a34a), slate: laCrewFigure(0x7c3aed), lamp: laCrewFigure(0x0f766e), script: laCrewFigure(0x9f1239) };
      const place = (c, x, z, ry) => { const p = laShopToLocal({ g }, x, z); c.position.set(p.x, sh.F, p.z); c.rotation.y = g.rotation.y + ry; W.group.add(c); };
      place(crew.director, -7.52, -4.4, Math.PI - 0.22); crew.director.userData.seated = true;
      place(crew.script, -9.36, -4.88, 2.35); crew.script.userData.seated = true; place(crew.lamp, 8.75, -8.5, -2.5);
      [crew.director, crew.script].forEach(c => { c.userData.ownSeat = true; });   // (their chairs come with the hall)
      place(crew.camera, -2.5, -4.5, Math.PI); place(crew.boom, -5.2, -8.6, Math.PI); place(crew.slate, -4.0, -7.1, 0);
      slate.userData.bearer = { slate, crowd: true, turn: g.rotation.y, home: { x: -4.0, z: -7.1, yaw: Math.PI }, clap: { x: -0.9, z: -8.3, yaw: 0 }, at: (x, z) => laShopToLocal({ g }, x, z), who: () => ({ root: crew.slate.userData.person ? crew.slate.userData.person.root : crew.slate, person: crew.slate.userData.person }) };
      laSlateHold(slate.userData.bearer, -4.0, -7.1, Math.PI);
      yield;
      // lightAt sits at lighting-grid level (y = 10) instead of near the 20-unit ceiling; Fresnel spots supply theatrical key light
      laMergeStatic(plug); return { id: 'stage2', name: 'Sound Stage 2', plain: fp, plug, inner, g, F: sh.F, H, w, d, lightAt: { x: 0, z: -12, y: 10 }, lightPower: 130, workMat, door: { x: 7.0, z: 0.8 }, entryIn: { x: 7.0, z: -2.0 }, marks, lights, spotLights, lightMat, cams, oldChair: dc, script: laScriptBoard(W, g, sh.F), boom, slate, crew, redLamp: red, camH: 17, camOut: 4 };
    }

// Cleanly dispose a temporary object tree (geometries, non-shared materials, and all non-shared textures)
// without ever touching shared subtrees (e.g. Kenney crowd GLBs), laMaterials(), laMatCanon, laShopLamp,
// or global texture caches (laPbrCache, MATERIAL_TEXTURES, lookCC0Tex, surfNormalByTexture).
function laDisposeObject(root) {
      if (!root) return;
      const sharedMats = new Set(typeof laMaterials === 'function' ? Object.values(laMaterials()) : []);
      if (typeof laShopLamp !== 'undefined' && laShopLamp) sharedMats.add(laShopLamp);
      if (typeof laMatCanon !== 'undefined' && laMatCanon && typeof laMatCanon.values === 'function') {
        for (const m of laMatCanon.values()) sharedMats.add(m);
      }
      const sharedTex = new Set();
      const addSharedTex = v => {
        if (!v) return;
        if (v.isTexture || typeof v.dispose === 'function') { sharedTex.add(v); return; }
        if (typeof v === 'object') Object.values(v).forEach(x => { if (x && (x.isTexture || typeof x.dispose === 'function')) sharedTex.add(x); });
      };
      if (typeof laPbrCache !== 'undefined' && laPbrCache) Object.values(laPbrCache).forEach(addSharedTex);
      if (typeof MATERIAL_TEXTURES !== 'undefined' && MATERIAL_TEXTURES) Object.values(MATERIAL_TEXTURES).forEach(addSharedTex);
      if (typeof lookCC0Tex !== 'undefined' && lookCC0Tex) Object.values(lookCC0Tex).forEach(addSharedTex);
      if (typeof surfNormalByTexture !== 'undefined' && surfNormalByTexture) {
        if (typeof surfNormalByTexture.values === 'function') for (const t of surfNormalByTexture.values()) sharedTex.add(t);
        if (typeof surfNormalByTexture.keys === 'function') for (const t of surfNormalByTexture.keys()) sharedTex.add(t);
      }
      const mats = new Set(), texs = new Set();
      const mapKeys = ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap', 'alphaMap', 'aoMap', 'lightMap'];
      const visit = o => {
        if (!o) return;
        if (o.userData && o.userData.laShared) {
          // Shared crowd meshes/materials stay alive, while each clone owns its own skeleton bone texture
          // (a copy dressed in its own colours has its own material too, js/lacrowd.js laDressCopy: that goes)
          if (typeof o.traverse === 'function') o.traverse(c => { if (c.isSkinnedMesh && c.skeleton && typeof c.skeleton.dispose === 'function') c.skeleton.dispose(); if (c.userData && c.userData.laOwnMaterial) c.material.dispose(); });
          return;
        }
        if (o.geometry && !(o.userData && o.userData.laSharedGeo)) o.geometry.dispose();
        if (o.material) {
          const list = Array.isArray(o.material) ? o.material : [o.material];
          list.forEach(m => {
            if (!m || sharedMats.has(m) || (m.userData && m.userData.laShared)) return;
            mats.add(m);
            mapKeys.forEach(k => {
              const t = m[k];
              if (t && !sharedTex.has(t) && !(t.userData && t.userData.laShared)) texs.add(t);
            });
          });
        }
        if (o.children) for (let i = 0; i < o.children.length; i++) visit(o.children[i]);
      };
      visit(root);
      texs.forEach(t => { try { t.dispose(); } catch (e) {} });
      mats.forEach(m => { try { m.dispose(); } catch (e) {} });
    }

// The set of the day on Stage 2 (and Museum clip playback): built for the shoot, fully disposed after
// The set's light in a take: the wall behind him keeps its colour (at 90 and 45 it was white over most of its middle)
const LA_FILM_LIGHT = { spot: 38, room: 26 };
// The sets that are models (tools/blender/studio/set_*.py: metres, their origin the middle of the back wall's foot), each fetched when its shoot is
// asked for and let go after the wrap. floor: what lies in it; via: the places he goes round the table by, to and from the middle mark (left, right);
// (the third: from the right mark back to the left one, where he must go round something); walls: the side flats' x, if not at 5 m;
// hand: what he does in a line, by the act and its mark ('water0'; without a number it is the middle mark): a part he takes (where its grip is, in the
// set), or hands: where they go on what stands there ({ l, r, move }); turn: how far he turns from the camera for it; pose: another way to stand;
// moves: parts that move with a line (part -> its place, axis, how far or hide, or blink: so often out and on again, with which lines, s seconds; spin, fall: always; of: it hangs on that part); label: words on a thing (x, y, z, turn, width, height)
const LA_SETS = {
  kitchen: { file: 'set-kitchen.glb', floor: { w: 10, d: 4.5, look: { size: [0.4, 0.4], color: 0xcfc6b0, check: 0x7d9c98 } }, via: [[-1.5, -14.5], [2.6, -14.5]],
    block: [[-0.44, 1.07, 0.6, 0.73, 2.27, 2.97], [0.75, 0.98, 0.7, 1.03, 2.5, 2.64]],
    hand: { water: { part: 'Jug', at: [-0.07, 0.82, 2.44], pour: { spout: [0.15, 0.105, 0], to: [0.225, 0.79, 2.48], over: 0.1, tip: -1.1, r: 0.0055, color: 0xf6f3ea, fill: [0.768, 0.779, 0.074, 0.09], rest: [0.58, 0.735, 2.31] } }, paint: { part: 'Spoon', at: [0.44, 0.727, 2.44], pour: { spout: [-0.09, 0, 0], to: [0.225, 0.775, 2.48], tip: 0.9, stir: 0.03, arm: 'r', rest: [0.0, 0.735, 2.31] } }, machine: 'paint' }, label: [{ text: 'SUNNY CRUNCH', at: [0.8555, 0.986, 2.6055], ry: -0.2, w: 0.18, h: 0.038, bg: '#b02f25', fg: '#fff3cf' }] },
  diner: { file: 'set-diner.glb', walls: [-4.35, 5], floor: { w: 9.35, x: 0.325, d: 4.5, look: { size: [0.4, 0.4], color: 0xe4ddcb, check: 0x2a2c31 } }, via: [[-2.4, -14.5], [4.0, -14.5], [0.6, -10.4]],
    block: [[-1.15, 1.95, 0, 0.95, 2.36, 2.92], [-0.86, -0.5, 0.9, 1.43, 2.44, 2.8], [3.4, 5, 0, 1.1, 0.4, 2.4]],
    hand: { water: { part: 'Pot', at: [-0.08, 1.004, 2.52], pour: { spout: [0.193, 0.068, 0], to: [0.225, 1.0, 2.5], over: 0.07, tip: -1.1, r: 0.004, color: 0x2a150b, fill: [0.937, 0.986, 0.034, 0.0365], rest: [0.6, 0.93, 2.42] } },
      water0: { part: 'PotTable', at: [-2.76, 0.83, 3.42], ry: -Math.PI / 2, turn: -Math.PI / 2, pour: { spout: [0.193, 0.068, 0], to: [-2.76, 0.826, 3.79], over: 0.07, tip: -1.1, r: 0.004, color: 0x2a150b, fill: [0.763, 0.812, 0.034, 0.0365], rest: [-2.7, 0.755, 4.05] } }, inspect0: { pose: 'think', turn: 1.1 } } },
  forest: { file: 'set-forest.glb', high: 5.2, via: [[-2.1, -13.8], [2.48, -15.8]], block: [[-3.8, -2.5, 0, 5, 2.5, 3.8], [-2.5, -1.88, 0, 0.8, 3.94, 4.54], [0.65, 1.8, 0, 1.1, 1.75, 2.7], [2.7, 3.7, 0, 5, 0.1, 1.1], [4, 5, 0, 5, 1.4, 2.6]],
    hand: { inspect0: { turn: -2.13, pose: 'workMid', hands: { r: [-2.67, 1.3, 3.45], move: 'stroke' } },
      paint0: { part: 'Pencil', at: [-2.2, 0.785, 4.27], ry: Math.PI, pour: { spout: [-0.071, 0, 0], to: [-2.265, 0.782, 4.2], tip: 0.9, write: [0.09, 0.02], rest: [-2.03, 0.785, 4.14] } },
      water1: { part: 'Dipper', at: [0.825, 0.706, 2.06], ry: -0.34, turn: 0.95, pour: { ry: -0.908, spout: [0.229, 0, 0], to: [0.72, 0.68, 2.4], over: 0.08, tip: -1, r: 0.004, color: 0x9fd2d4, fill: [0.615, 0.668, 0.036, 0.0385] } } } },
  noir: { file: 'set-noir.glb', via: [[-1.92, -14.14], [3.5, -14.1]], moves: { Rain: { fall: 0.875, speed: 5 } }, block: [[-4.8, -2.3, 0, 3.6, 0, 1.2], [-3.9, -2.8, 0, 1.35, 2.85, 3.85], [-0.12, 0.75, 0, 0.8, 2.27, 2.83], [2.1, 2.9, 0, 0.8, 3.48, 4], [3.5, 4.6, 0, 1.55, 0.95, 2.05], [-1.2, -1, 0, 3.4, 0.9, 1.1]],
    hand: { inspect1: { part: 'Key', at: [0.16, 0.7862, 2.45], ry: 0.5, pour: { spout: [0.04, 0, 0], to: [0.24, 1.1, 2.3], tip: 0.35, show: 0.8 } },
      typeStand1: { part: 'Pencil', at: [0.46, 0.7985, 2.47], ry: Math.PI, pour: { spout: [-0.071, 0, 0], to: [0.391, 0.7945, 2.47], tip: 0.9, write: [0.07, 0.018], rest: [0.6, 0.79, 2.42] } },
      paint2: { part: 'Pen', at: [2.6, 0.809, 3.7], ry: Math.PI, pour: { spout: [-0.071, 0, 0], to: [2.447, 0.8045, 3.68], tip: 0.9, write: [0.15, 0.022], rest: [2.74, 0.8, 3.58] } } } },
  roxy: { file: 'set-roxy.glb', high: 4.4, via: [[-1.6, -14.38], [2.6, -14.4]], block: [[-4.7, -3.6, 0, 4, 0.7, 1.35], [3.6, 4.7, 0, 4, 0.7, 1.35], [-0.35, 0.12, 0.8, 1.05, 2.25, 2.55]],
    hand: { paint0: { pose: 'celebrate' }, paint1: { part: 'Baton', at: [-0.26, 0.8985, 2.29], pour: { spout: [0.35, 0, 0], to: [0.2, 1.46, 2.2], tip: 0.5, beat: 0.12, rest: [0.6, 1.2, 2.2] } } } },
  starship: { file: 'set-starship.glb', via: [[-1.6, -14.4], [2.6, -14.3]], block: [[-2.85, -1.55, 0, 0.95, 4.04, 4.45], [-0.2, 0.88, 0, 0.95, 2.1, 2.75], [-0.7, -0.2, 0, 0.8, 2.2, 2.7], [-2.2, -1.3, 0, 1.6, 0.9, 1.7]],
    hand: { typeStand0: { hands: { l: [-2.02, 0.945, 4.2], r: [-2.36, 0.945, 4.2], w: 0.07 } }, machine0: 'typeStand0', inspect0: 'typeStand0', typeStand1: { turn: 0.55, hands: { l: [0.73, 0.925, 2.38], r: [0.59, 0.925, 2.38], w: 0.04 } },
      twist1: { part: 'Wrench', at: [0.44, 0.8195, 2.34], ry: -Math.PI / 2, pour: { ry: 0, spout: [0.198, 0, 0], to: [0.1, 0.912, 2.39], tip: 0, twist: 0.42, rest: [0.42, 0.9, 2.2] } }, inspect1: 'twist1' } },
  vault: { file: 'set-vault.glb', floor: { w: 10, d: 4.5, look: { size: [0.5, 0.5], color: 0xd9d4c8, check: 0x2c3b36 } }, via: [[-2.1, -13.8], [3.0, -13.7]], block: [[-3.4, -2.5, 0, 1.46, 3, 3.95], [2.25, 2.75, 0, 0.92, 3.5, 3.95], [-2, -1.4, 0, 3.4, 0.45, 1], [2.1, 2.65, 0, 3.4, 0.45, 1]],
    moves: { Door: { at: [1.23, 0, 0.9], axis: 'y', to: 1.4, s: 2.6, with: ['celebrate2', 'greet2'] }, Wheel: { of: 'Door', at: [-0.9175, 1.32, 0.54] }, Dial: { at: [-2.6041, 0.94, 3.6036] }, Lasers: { hide: true, s: 0.6, back: 4, with: ['typeStand1', 'machine1', 'twist1', 'celebrate2', 'greet2'] },
      GearA: { at: [-1.02, 2.6, 0.85], spin: 0.25 }, GearB: { at: [-0.8283, 2.023, 0.85], spin: -0.4167 }, GearC: { at: [-0.8994, 1.6304, 0.85], spin: 0.5556 }, GearD: { at: [1.76, 2.72, 0.85], spin: -0.294 }, GearE: { at: [1.8218, 2.2107, 0.85], spin: 0.5 } },
    hand: { twist0: { turn: -1.9, hands: { r: [-2.56, 0.945, 3.625], at: [-2.6041, 0.94, 3.6036], axis: [0.8912, 0, 0.4536], move: 'turn', swing: 2.4, speed: 1.3, part: 'Dial' } }, inspect0: { pose: 'think', turn: 1.7 },
      typeStand1: { turn: -0.35, hands: { l: [0.14, 1.03, 2.45], r: [0.02, 1.03, 2.45], w: 0.05 } }, machine1: 'typeStand1', twist1: { turn: 2.9, hands: { l: [0.0466, 1.273, 1.45], r: [0.4861, 1.113, 1.45], at: [0.3125, 1.32, 1.44], move: 'turn', swing: 0.8, part: 'Wheel' } },
      celebrate2: { part: 'Blueprint', at: [2.5, 0.946, 3.72], pour: { spout: [0, 0, 0], to: [2.4, 1.2, 3.62], tip: 0.3, show: 0.4 } } } },
  indie_star: { file: 'set-indie.glb', high: 4.5, via: [[-1.92, -14.4], [3.2, -14.4], [0.6, -10.9]], block: [[-0.85, 1.75, 0, 0.95, 2.25, 3.2], [-5, -2.55, 0, 2.7, 0, 2.3]],
    hand: { inspect0: { pose: 'think', turn: 2.1 }, paint1: { part: 'Brush', at: [0.8, 0.9153, 2.4], ry: Math.PI, pour: { spout: [-0.119, 0, 0], to: [0.2, 0.866, 2.277], tip: 0.75, write: [0.36, 0], rest: [0.62, 0.87, 2.28] } } } },
  // (the street sets of the backlot: out, they stand there all the time, js/lastudiolot.js; fill: how strong the film's lamp is on them, beside the sun)
  cafe_extra: { file: 'set-coffee.glb', out: true, fill: 30, high: 7.7, via: [[-1.5, -14.5], [2.6, -14.5]], block: [[-0.21, 0.49, 0, 1, 2.17, 2.87], [2.73, 3.43, 0, 1, 3.15, 3.85], [-3.6, -2.8, 0, 1.25, 3.2, 4], [-10.95, 10.95, 0, 7, -3, 0]],
    hand: { think0: { pose: 'think', turn: -1.35 }, inspect1: { part: 'Cup', at: [-0.066, 0.797, 2.32], pour: { spout: [0.05, 0, 0], to: [0.14, 1.04, 2.36], tip: 0.05, show: 0.5 } },
      water1: { part: 'Pot', at: [-0.1, 0.83, 2.48], pour: { spout: [0.235, 0.06, 0], to: [0.225, 0.824, 2.5], over: 0.07, tip: -1.1, r: 0.004, color: 0x3a1d0e, fill: [0.757, 0.806, 0.033, 0.0355], rest: [0.36, 0.755, 2.38] } },
      celebrate2: { part: 'Cheers', at: [2.814, 0.797, 3.4], pour: { spout: [0.05, 0, 0], to: [2.3, 1.06, 3.62], tip: 0.12, show: 0.35 } } } },
  saloon: { file: 'set-saloon.glb', out: true, fill: 30, high: 6.8, via: [[-1.5, -14.5], [2.75, -14.1]], block: [[-0.2, 0.4, 0, 0.95, 2.2, 2.85], [2.8, 3.45, 0, 0.95, 3.2, 3.8], [0.2, 4.1, 0, 2.6, 0.1, 1.65], [-3, -2.5, 0, 0.8, 3.35, 3.8], [-10.95, 10.95, 0, 6, -4, -1.6], [-10.95, 10.95, 2.9, 3.4, -1.6, 0]],
    hand: { inspect0: { part: 'Watch', at: [-2.62, 0.8, 3.62], pour: { spout: [0.045, 0, 0], to: [-2.32, 1.0, 4.2], tip: 0.25, show: 0.5 } },
      water1: { part: 'Jug', at: [-0.07, 0.875, 2.53], pour: { spout: [0.152, 0.104, 0], to: [0.225, 0.94, 2.5], over: 0.06, tip: -1.1, r: 0.005, color: 0xf6f3ea, fill: [0.805, 0.923, 0.028, 0.032], rest: [0.28, 0.8, 2.37] } },
      twist1: { part: 'Wrench', at: [0.74, 0.502, 2.4], turn: 1.75, pour: { spout: [0.278, 0, 0], to: [1, 0.752, 1.65], tip: 0, crank: 0.3, rest: [0.53, 1.31, 1.52] } },
      celebrate2: { part: 'Toast', at: [2.93, 0.864, 3.42], pour: { spout: [0, 0, 0], to: [2.3, 1.06, 3.62], tip: 0.1, show: 0.3 } } } },
  boulevard_heist: { file: 'set-palace.glb', out: true, fill: 26, high: 10.3, via: [[-1.5, -14.5], [2.9, -14.3]], moves: { Bulbs: { blink: 2, with: ['inspect0'] } }, block: [[-0.2, 0.55, 0, 0.9, 2.28, 2.76], [2.8, 3.3, 0, 1, 3.25, 3.75], [-10.95, 10.95, 0, 7, -4, -0.4], [-5.25, 5.25, 3.3, 4.7, -0.4, 1.35]],
    hand: { inspect0: { pose: 'think', turn: 2.5 }, think1: { part: 'Keys', at: [0.1, 0.8465, 2.4], pour: { spout: [0.05, 0, 0], to: [0.14, 1.02, 2.36], tip: 0.3, show: 0.7 } },
      typeStand1: { part: 'Pencil', at: [0.4, 0.805, 2.56], ry: Math.PI, pour: { spout: [-0.071, 0, 0], to: [0.355, 0.8035, 2.45], tip: 0.9, write: [0.08, 0.018], rest: [0.47, 0.805, 2.36] } },
      celebrate2: { part: 'Can', at: [2.87, 0.97, 3.5], pour: { spout: [0, 0, 0], to: [2.315, 0.98, 3.62], tip: 0, show: 0.06, rest: [2.685, 0.98, 3.62] } }, greet2: 'celebrate2' } }
};
const laSetAsk = kind => (LA_SETS[kind] ? laLoadStudioGlb(LA_SETS[kind].file) : Promise.resolve(null));
// Its materials, one of each kind. own: a material of the game's instead (by the kind's name)
function laSetDress(body, own, shadows) {
      const mats = new Map();
      const dress = m => {
        if (mats.has(m.name)) return mats.get(m.name);
        const kind = m.name.replace(/^set_|\.\d+$/g, '');
        // (what is painted to be far off has its own light: a board behind a window, the hall's walls with their lamps' light painted on)
        const c = own && own[kind] || (/glow|baked|lit|soft/.test(kind) ? new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xd8d8d8 }) : m.clone());
        if (!own || !own[kind]) {
          c.userData = { laNoShare: true };
          if (typeof matchRendererEncoding === 'function') matchRendererEncoding(c);
          if (c.metalness > 0.3 && typeof materialReflections === 'function') { c.envMap = materialReflections(); c.envMapIntensity = 1; }
        }
        mats.set(m.name, c);
        return c;
      };
      body.scale.setScalar(LA_U);
      body.traverse(o => { o.userData = { ...o.userData, laKeep: true, realModel: true }; if (!o.isMesh) return; const n = o.material.name; o.material = dress(o.material); o.castShadow = shadows && !/glow|glass|baked|lit|soft|night|wash|window|floor/.test(n); o.receiveShadow = true; o.userData.castLocked = true; });
      return mats;
    }
function laSetMade(stage, kind) {
      const D = LA_SETS[kind], rec = D && laStudioGlbCache.get(D.file);
      if (!rec || !rec.scene) return null;
      const U = LA_U, g = new THREE.Group(), body = rec.scene.clone(true), hand = {};
      g.name = 'film-set-' + kind;
      laSetDress(body, null, !laLowShadows());
      g.add(body);
      for (const act in D.hand || {}) { const h = D.hand[act]; if (typeof h === 'string') { hand[act] = hand[h]; continue; } const q = h.part && body.getObjectByName(h.part); if (!q) continue; q.removeFromParent(); const holder = new THREE.Group(); holder.add(q); q.scale.setScalar(U); holder.position.set(...h.at).multiplyScalar(U); holder.rotation.y = h.ry || 0; holder.name = 'set-' + h.part; holder.userData.itemName = h.part.toLowerCase(); holder.userData.pour = h.pour || null; g.add(holder); hand[act] = holder; }
      if (D.floor) { const f = floorMaterial('vinyl', { still: false, own: false, ...D.floor.look }); f.userData.laShared = true; laBox(g, D.floor.w * U, 0.02, D.floor.d * U, f, (D.floor.x || 0) * U, 0.002, D.floor.d * U / 2, { shadow: false }).userData.laKeep = true; }
      for (const l of D.label || []) { const q = laSignPlane(l.text, l.w * U, l.h * U, { bg: l.bg, fg: l.fg }); q.position.set(...l.at).multiplyScalar(U); q.rotation.y = l.ry || 0; g.add(q); }
      g.position.set(0, stage.F, -17.5);
      const move = g.userData.move = {}, [x0, x1] = D.walls || [-5, 5];
      for (const n in D.moves || {}) { const q = body.getObjectByName(n), v = D.moves[n]; if (!q) continue; q.removeFromParent(); q.position.set(...(v.at || [0, 0, 0])); if (v.of && move[v.of]) move[v.of].o.add(q); else { q.scale.setScalar(U); q.position.multiplyScalar(U); g.add(q); } move[n] = { o: q, v, k: 0, goal: 0 }; }
      g.userData.hand = hand; g.userData.play = D.hand || {}; g.userData.via = D.via; g.userData.shotBlock = laShotBoxes([...(D.out ? [] : [[x0 - 0.05, x1 + 0.05, 0, 3.6, -0.1, 0.05], [x0 - 0.06, x0 + 0.02, 0, 3.6, 0, 4.4], [x1 - 0.02, x1 + 0.06, 0, 3.6, 0, 4.4]]), ...(D.block || [])]);
      g.userData.stage = stage;
      stage.g.add(g);
      laOnLayers(g);
      return g;
    }
// The hall round the set (tools/blender/studio/set_hall.py, metres, the origin on the floor in the middle of the door wall): lining, trusses, lamps, stands, cases,
// tables, the painted backdrop, video village. It comes with the set and goes with it. screens: the two monitors (middle, turn, width, height);
// block: what may stand between the lens and him (x0, x1, y0, y1, z0, z1), asked instead of the model's triangles
const LA_HALL = { file: 'hall-stage.glb', take: 1.6, work: 2.4, door: [3.76, 0, -0.34], screens: [[-4.6, 0.96, -4.214, 0.1], [-4.08, 0.96, -4.214, -0.1]], size: [0.46, 0.2588],
  block: [[-4.9, -3.8, 0.6, 1.14, -4.5, -4.15], [5.7, 6.9, 1.8, 2.9, -5, -3.9], [-7.2, -6, 2, 3.1, -5.6, -4.5], [5.1, 6, 1.8, 2.8, -7.6, -6.2], [-5.9, -5.0, 2, 2.7, -7.7, -7.2]] };
function laHallMade(W, st) {
      const rec = laStudioGlbCache.get(LA_HALL.file);
      if (!rec || !rec.scene) return null;
      const g = new THREE.Group(), body = rec.scene.clone(true), red = st.redLamp, soft = new THREE.MeshBasicMaterial({ color: 0x46453f });
      g.name = 'film-hall'; soft.userData.laNoShare = true;
      const mats = laSetDress(body, { red, soft }, false), far = [...mats.values()].filter(m => m.isMeshBasicMaterial && m !== soft);
      far.forEach(m => { m.color.setScalar(LA_HALL.work); });
      const roof = (W.roofs || []).find(r => r.group === st.g), top = body.getObjectByName('Roof'), hall = { g, far, soft, level: LA_HALL.work, on: 0, roof, extra: [] };
      if (top && roof) { top.removeFromParent(); top.scale.setScalar(LA_U); roof.roof.add(top); hall.extra.push(top); laOnLayers(top); }
      const leaf = body.getObjectByName('Door');
      if (leaf) { leaf.removeFromParent(); hall.door = new THREE.Group(); hall.door.add(leaf); leaf.scale.setScalar(LA_U); hall.door.position.set(...LA_HALL.door).multiplyScalar(LA_U); hall.door.rotation.y = 1.6; hall.door.userData.laKeep = true; g.add(hall.door); }
      g.add(body);
      hall.view = laHallView(st, g); g.position.y = st.F; g.userData.shotBlock = laShotBoxes(LA_HALL.block);
      st.g.add(g);
      laOnLayers(g);
      if (st.oldChair) st.oldChair.visible = false;
      return (st.hall = hall);
    }
// What the camera on its track sees, on both monitors: the set and Kelo alone, small, a few times a second
function laHallView(st, g) {
      const V = { rt: new THREE.WebGLRenderTarget(320, 180), cam: new THREE.PerspectiveCamera(34, 16 / 9, 0.3, 60), at: 0, scene: null };
      V.cam.layers.set(LA_LAYER);
      const m = new THREE.MeshBasicMaterial({ map: V.rt.texture }); m.userData.laNoShare = true; m.toneMapped = false;
      if (typeof matchRendererEncoding === 'function') matchRendererEncoding(m);
      for (const [x, y, z, t] of LA_HALL.screens) { const q = new THREE.Mesh(new THREE.PlaneGeometry(LA_HALL.size[0] * LA_U, LA_HALL.size[1] * LA_U), m); q.position.set(x, y, z).multiplyScalar(LA_U); q.rotation.y = t; q.userData.laKeep = true; g.add(q); }
      return V;
    }
function laHallViewDraw(W, st, now) {
      const V = st.hall.view, every = typeof graphicsLevel === 'string' && graphicsLevel === 'fast' ? 1000 : 200;
      if (now - V.at < every || typeof renderer === 'undefined' || !renderer || !renderer.render || !st.film) return;
      V.at = now;
      if (!V.scene) {
        // (a scene of its own that borrows the set, him and every lamp, so that all of LA is not gone through for it; with other lamps the shaders would be others)
        const lamps = []; (function find(o) { if (o.isLight && o.visible) lamps.push(o); for (const c of o.children) if (c.visible || c.isLight) find(c); })(scene);
        V.scene = new THREE.Scene(); V.scene.matrixWorldAutoUpdate = false; V.scene.background = new THREE.Color(0x0c0d10); V.scene.children = [st.film, keloGroup, ...lamps.filter(l => { for (let o = l; o; o = o.parent) if (o === keloGroup || o === st.film) return false; return true; })];
      }
      V.scene.environment = scene.environment; V.scene.fog = scene.fog;
      const b = st.cams[0].userData.body; b.getWorldPosition(V.cam.position); V.cam.position.y += 0.1;
      const p = indoorTrip.pos; V.cam.lookAt(p.x, p.y + 1.5, p.z); V.cam.position.addScaledVector(laShotTmp.d.set(p.x - V.cam.position.x, 0, p.z - V.cam.position.z).normalize(), 1.5); V.cam.updateMatrixWorld(true);
      const was = renderer.getRenderTarget(), sh = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      try { renderer.setRenderTarget(V.rt); renderer.render(V.scene, V.cam); } finally { renderer.setRenderTarget(was); renderer.shadowMap.autoUpdate = sh; }
    }
// With the door shut and the lens in the hall nothing of the streets is to be seen: it is not drawn (and is still there for whoever walks: solidKept).
// What has a lamp in it stays, or every shader would be made anew
function laHallShut(W, st, shut) {
      const H = st.hall;
      if (!H || Boolean(H.out) === shut) return;
      if (!shut) { for (const [o, kept] of H.out) { o.visible = true; o.userData.solidKept = kept; } H.out = null; return; }
      H.out = [];
      for (const o of W.group.children) {
        if (!/^la-/.test(o.name) || o === st.g || !o.visible || o.name === 'la-solid') continue;
        let lamp = false; o.traverse(q => { if (q.isLight) lamp = true; });
        if (lamp) continue;
        H.out.push([o, o.userData.solidKept]); o.userData.solidKept = true; o.visible = false;
      }
    }
function laHallGone(st) {
      const H = st.hall; if (!H) return;
      laHallShut(laWorld || { group: { children: [] } }, st, false);
      st.hall = null; if (H.sun !== undefined && !sunLight.intensity) sunLight.intensity = H.sun;
      H.view.rt.dispose(); if (H.view.scene) H.view.scene.children = [];
      for (const o of [H.g, ...H.extra]) { o.removeFromParent(); o.traverse(q => { if (q.isMesh && q.material !== st.redLamp) q.material.dispose(); if (q.isMesh) q.geometry.dispose(); }); }
      if (st.oldChair) st.oldChair.visible = true;
    }
// The crew at its work while a shoot is on: the operator behind the camera with both hands on it, the boom man's hands on his pole, the lamp hand at a stand,
// the script on a lap; everyone looks where the work is. where(who): what they look at now
const LA_CREW_SPOT = { boom: 0.33, camera: 1.12 };
function laCrewJobs(W, st) {
      const P = k => st.crew[k] && st.crew[k].userData.person, him = v => { const k = keloGroup.position; return v.set(k.x, k.y + 1.9, k.z); }, at = (x, y, z) => v => { const p = laShopToLocal(st, x, z); return v.set(p.x + LA_ORIGIN.x, LA_CURB + y, p.z + LA_ORIGIN.z); };
      const screen = at(-7, 1.55, -6.7), rolling = () => st.film && st.film.userData.rolling;
      const looks = { camera: him, boom: him, slate: him, lamp: (v, t) => (rolling() || t % 9 < 6 ? him(v) : at(8, 3.7, -9)(v)), director: (v, t) => (rolling() ? (t % 11 < 7 ? screen(v) : him(v)) : t % 13 < 9 ? him(v) : at(-9.4, 2, -4.9)(v)), script: (v, t) => (t % 8 < 3.5 ? at(-8.7, 1.2, -5.5)(v) : t % 8 < 6 ? him(v) : screen(v)) };
      for (const k in looks) { const p = P(k); if (p && p.mixer && !p.looks) laPersonLooks(p, looks[k]); }
      const c = P('camera'), b = P('boom'), l = P('lamp'), s = P('script'), grip = (o, L, R) => { o.userData.grips = { L, R }; return o; };
      if (c && !c.holds) laPersonHolds(c, grip(st.cams[0].userData.body, [-0.2, -0.12, 0.42], [0.2, -0.12, 0.42]));
      if (b && !b.holds) laPersonHolds(b, grip(st.boom.userData.arm, [0, 0.5, -0.34], [0, 0.285, 0.1]));
      if (l && !l.holds) laPersonHolds(l, grip(st.lights[1], [0, 2.1, 0], null));
      if (s && !s.holds && st.script) laPersonHolds(s, st.script);
      const sl = P('slate'), B = st.slate.userData.bearer; if (sl && !sl.holds && B.now) laSlateHold(B, B.now.x, B.now.z, B.now.yaw);
    }
function laPersonLooks(P, where) {
      const head = P.root.getObjectByName('head'), v = new THREE.Vector3(), a = new THREE.Vector3(), q = new THREE.Quaternion(), pq = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), rq = new THREE.Quaternion(), rot = { y: 0, x: 0 };
      P.looks = where;
      if (!head) return;
      const step = P.mixer.update.bind(P.mixer), off = P.root.position.x * 7 % 5; let t = off;
      let owed = 0, turn = Math.round(Math.abs(P.root.position.x * 13)) % 3;
      P.mixer.update = d => {
        const dt = owed += d; if (P.w <= 0 && ++turn % 3) return P.mixer;   // (at their work, not walking: every third frame is enough)
        owed = 0; const r = step(dt); if (!P.out && (!laWorld || !laWorld.studio || !laWorld.studio.stage || !laWorld.studio.stage.hall)) return r;
        t += dt; P.root.updateWorldMatrix(true, true); where(v, t); head.getWorldPosition(a); a.y += 0.15; v.sub(a);
        P.root.getWorldQuaternion(rq); v.applyQuaternion(q.copy(rq).invert());
        const y = Math.max(-1.05, Math.min(1.05, Math.atan2(v.x, v.z))), x = Math.max(-0.45, Math.min(0.6, -Math.atan2(v.y, Math.hypot(v.x, v.z)))), k = 1 - Math.exp(-5 * Math.min(dt, 0.2));
        rot.y += (y - rot.y) * k; rot.x += (x - rot.x) * k;
        // (turned in the person's own frame, over what the clip gives)
        q.setFromEuler(e.set(rot.x, rot.y, 0)).premultiply(rq).multiply(rq.invert()); head.parent.getWorldQuaternion(pq);
        head.quaternion.premultiply(pq).premultiply(q).premultiply(pq.invert()); head.updateMatrixWorld(true);
        return r;
      };
    }
// Every frame of a shoot: roof and trusses are there whenever the lens is in the hall, the lamps go down for a take and up again, camera and boom glide to
// their next mark with the people at them
function laStageCrewTick(W, dt) {
      const st = W.studio && W.studio.stage, H = st && st.hall;
      if (!H) return;
      laSetTick(st.film, dt);
      const e = 1 - Math.exp(-3 * dt), now = performance.now(), on = st.spotLights[0].intensity > 0;
      if (H.roof && laTrip.shot && laTrip.room === st) { const b = st.camBox || (st.camBox = new THREE.Box3().setFromObject(st.g)), c = camera.position, inside = c.x > b.min.x + 0.4 && c.x < b.max.x - 0.4 && c.z > b.min.z + 0.4 && c.z < b.max.z - 0.4 && c.y < LA_CURB + 19; if (H.roof.roof.visible !== inside) laShellShow(H.roof, inside); }
      // (the door shuts behind him, and opens as he comes to it)
      if (H.door) {
        const h = indoorTrip.pos, d = laShopToLocal(st, 7, 0), near = !h || Math.hypot(h.x - LA_ORIGIN.x - d.x, h.z - LA_ORIGIN.z - d.z) < 5.5, a = H.door.rotation, to = near && !laTrip.shot ? 1.6 : 0;
        a.y += Math.sign(to - a.y) * Math.min(Math.abs(to - a.y), dt * 1.9);
        laHallShut(W, st, a.y === 0 && Boolean(laTrip.shot) && Boolean(H.roof) && H.roof.roof.visible);
      }
      // (under this roof no sun: far behind the set, past the reach of its shadows, it lay on the floor)
      if (typeof sunLight !== 'undefined' && sunLight) { if (H.roof && H.roof.roof.visible) { if (sunLight.intensity > 0) { H.sun = sunLight.intensity; sunLight.intensity = 0; } } else if (H.sun !== undefined && !sunLight.intensity) sunLight.intensity = H.sun; }
      H.level += ((on ? LA_HALL.take : LA_HALL.work) - H.level) * e; H.on += ((on ? 1 : 0) - H.on) * (1 - Math.exp(-9 * dt));
      for (const m of H.far) m.color.setScalar(H.level);
      H.soft.color.setRGB(0.27 + 0.73 * H.on, 0.265 + 0.7 * H.on, 0.24 + 0.63 * H.on);
      if (now - (H.jobsAt || 0) > 400) { H.jobsAt = now; laCrewJobs(W, st); }
      const A = st.cams[0], arm = st.boom.userData.arm;
      if (st.camGoal !== undefined) A.position.z += (st.camGoal - A.position.z) * e;
      if (st.boomGoal !== undefined) arm.rotation.y += (st.boomGoal - arm.rotation.y) * e;
      const put = (k, x, z, yaw) => { const f = st.crew[k], o = f && (f.userData.person ? f.userData.person.root : f); if (!o) return; const p = laShopToLocal(st, x, z); o.position.x = p.x; o.position.z = p.z; o.rotation.y = st.g.rotation.y + yaw; };
      // (the camera's back is its +z: he stands there and looks along it)
      const w = A.userData.body.getWorldDirection(laShotTmp.a), g = st.g.rotation.y, yaw = Math.atan2(w.x, w.z) - g; put('camera', A.position.x + Math.sin(yaw) * LA_CREW_SPOT.camera, A.position.z + Math.cos(yaw) * LA_CREW_SPOT.camera, yaw + Math.PI);
      const t = arm.rotation.y, B = st.boom.position; put('boom', B.x - Math.cos(t) * LA_CREW_SPOT.boom, B.z + Math.sin(t) * LA_CREW_SPOT.boom, t + Math.PI);
      laHallViewDraw(W, st, now);
    }
// Round what stands in the set: the places between where he is and mark i (to and from the middle one)
function laSetVia(st, set, i) {
      const V = set && set.userData.via, h = laHere();
      if (!V || !h) return [];
      const far = m => { const p = laShopToLocal(st, m.x, m.z); return Math.hypot(p.x - h.x, p.z - h.z); }, from = st.marks.reduce((b, m, k) => (far(m) < far(st.marks[b]) ? k : b), 0);
      if (from === i || (from !== 1 && i !== 1 && !V[2])) return [];
      const p = V[from !== 1 && i !== 1 ? 2 : (from === 1 ? i : from) === 0 ? 0 : 1], q = laShopToLocal(st, p[0], p[1]);
      return [{ x: q.x, z: q.z, y: st.walkY || LA_CURB + 0.05 }];
    }
// What the line needs, off the table into his hand, and back to its place after it. Gives back how it is put down
const laSetKey = (set, act, mark) => { const P = set && set.userData.play, own = act + mark; let k = P && (P[own] ? own : mark === 1 && P[act] ? act : null); while (k && typeof P[k] === 'string') k = P[k]; return k; };
async function laSetTake(set, act, mark = 1) {
      laSetMoves(set, act, mark);
      const key = laSetKey(set, act, mark), Q = key && set.userData.play[key], h = key && set.userData.hand[key];
      if (!Q) return null;
      const face = Q.turn ? () => laFace(laShopYaw(set.userData.stage, 0) + Q.turn) : null, done = o => { o.face = face; if (Q.pose && !o.pose) o.pose = () => keloAction(Q.pose); return o; };
      if (face) { face(); await laWait(350); }
      if (Q.hands) { const H = laSetHands(set, Q.hands); H.start(); return done(Object.assign(async () => H.stop(), { pose: () => { H.step(); return keloAction(Q.pose || 'workMid'); } })); }
      if (!h || !h.visible || typeof setCarriedObject !== 'function') return Q.part ? null : done(async () => {});
      h.children[0].visible = true;   // (hidden from afar, js/lastudiolot.js: the copy he takes must be seen)
      await laMakeupTake(h);
      h.visible = false;
      const D = h.userData.pour, pour = D && carriedObject ? laSetPour(set, { ry: Q.ry, ...D }) : null;
      const put = async () => { const to = h.getWorldPosition(new THREE.Vector3()); if (pour) await pour.stop(); try { await laMakeupPut(to); } finally { h.visible = true; } };
      if (pour) put.pose = pour.pose;
      return done(put);
    }
// His hands on what stands there. l, r: where (metres, in the set); move: 'type' (each finger's tap in turn, along the keys: w, how far they go), 'stroke' (slowly down and up), 'turn'
// (both go round at [x, y, z] in the plane of the set's x and y, or by ry another one, to and fro by swing; part: what turns with them)
function laSetHands(set, D) {
      const U = LA_U, out = {}, base = {}, was = {}, c = D.at && new THREE.Vector3(...D.at).multiplyScalar(U), ax = new THREE.Vector3(...(D.axis || [0, 0, 1])).normalize(), P = D.part && set.userData.move[D.part], palms = [], clock = keloClock();
      for (const s of ['l', 'r']) if (D[s]) { base[s] = new THREE.Vector3(...D[s]).multiplyScalar(U); out[s] = new THREE.Vector3(); }
      // (where they are t seconds on, in the world)
      const at = t => {
        const a = D.move === 'turn' ? (D.swing || 0.5) * (1 - Math.cos(Math.max(0, t - 0.9) * (D.speed || 1.6))) / 2 : 0;
        let k = 0;
        for (const s in base) {
          const o = out[s].copy(base[s]);
          if (D.move === 'turn') o.sub(c).applyAxisAngle(ax, a).add(c);
          else if (D.move === 'stroke') o.y -= 0.09 * U * (1 - Math.cos(t * 1.4)) / 2;
          else { const b = t * 7.5 + k * Math.PI, w = (D.w === undefined ? 0.05 : D.w) * U; o.y += Math.max(0, Math.sin(b)) * 0.028 * U; o.x += Math.sin(Math.floor(b / (2 * Math.PI)) * 2.4 + k) * w; }
          o.applyMatrix4(set.matrixWorld); k++;
        }
        if (P) P.o.setRotationFromAxisAngle(ax, a);
        return out;
      };
      const step = () => {
        const t = clock() / 1000, e = Math.min(1, t / 0.8), k = e * e * (3 - 2 * e); at(t);
        // (from where his hands are, not in one jump)
        for (const s in out) { if (!was[s]) { const n = palms.reduce((m, p) => (!m || p.distanceTo(out[s]) < m.distanceTo(out[s]) ? p : m), null); was[s] = (n || out[s]).clone(); } if (k < 1) out[s].lerpVectors(was[s], out[s], k); }
      };
      const reach = () => ({ l: out.l || null, r: out.r || null });
      set.updateWorldMatrix(true, false);
      return {
        at, step,
        start: () => { if (typeof keloGroup !== 'undefined' && keloGroup && typeof keloPalmLocal === 'function') { keloGroup.updateWorldMatrix(true, true); for (const h of [keloLeftHand, keloRightHand]) palms.push(keloGroup.localToWorld(keloPalmLocal(h, new THREE.Vector3()))); } step(); if (typeof setKeloReach === 'function') setKeloReach(reach, 60000, { held: true }); },
        stop: () => { if (typeof clearKeloReach === 'function') clearKeloReach(reach); }
      };
    }
// Parts of the set that move with a line: they start with the lines named in `with`, go back with the first line of the next take
function laSetMoves(set, act, mark) {
      const all = set && set.userData.move;
      for (const n in all) { const m = all[n]; if ((m.v.with || []).includes(act + mark)) m.goal = 1; else if (mark === 0) m.goal = 0; }
    }
function laSetTick(set, dt) {
      const all = set && set.userData.move;
      for (const n in all) {
        const m = all[n], v = m.v; if (v.fall) { v.t = ((v.t || 0) + dt * v.speed) % v.fall; m.o.position.y = -v.t * LA_U; continue; } if (v.spin) { m.o.rotation.z = (m.o.rotation.z + dt * v.spin) % (2 * Math.PI); continue; } if (v.blink) { m.k = m.goal ? Math.min(1, m.k + dt / 2.4) : 0; const b = m.k * v.blink % 1; m.o.visible = b < 0.35 || b > 0.7; continue; } if (!v.to && !v.hide) continue;
        const k = m.k; m.k += Math.sign(m.goal - m.k) * Math.min(Math.abs(m.goal - m.k), dt / (m.goal < m.k && v.back || v.s || 2)); if (m.k === k) continue;
        if (v.hide) { m.o.visible = m.k < 0.5; continue; }
        const e = m.k * m.k * (3 - 2 * m.k); m.o.rotation[v.axis || 'y'] = v.to * e;
      }
    }
// He pours: the jug (its origin the middle of its grip) goes from where he has it over the bowl and tips till its spout is over the middle, his right hand on
// its grip, the other on the table; it runs from the spout into the bowl, which fills. pour (metres, in the set): spout in the jug's own frame, to: the middle
// of what is poured into; stir: no pouring, its tip goes round in there this far from the middle and comes up now and then; arm: 'r', his left; ry: which way it lies when he stands turned; twist: it goes to and fro about the upright through its tip by so much (a wrench on a
// nut), crank: the same up and down (on a wheel's hub); write: [w, d], its tip goes along lines so long, so far under each other; beat: it beats time, so far to either side; show: held there and turned a little, to be looked at; over: how high the spout is above it, tip: how far (radians), r: how thick it runs, fill: its surface (y and radius, before and after)
function laSetWay(D) {
      const U = LA_U, z = new THREE.Vector3(0, 0, 1), up = new THREE.Vector3(0, 1, 0), qy = new THREE.Quaternion(), a = new THREE.Vector3(), to = new THREE.Vector3(...D.to).multiplyScalar(U);
      const ease = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }, W = { p: new THREE.Vector3(), q: new THREE.Quaternion(), qz: new THREE.Quaternion(), to };
      // (t seconds from when he has it, now: the clock, in seconds; from, q0: where it was, in the set)
      W.at = (t, now, from, q0) => {
        const p = W.p.copy(to), go = ease(t / 0.9), w = t > 1.55 ? now : 0;
        W.qz.setFromAxisAngle(z, D.tip * ease((t - 0.75) / 0.8) + (D.crank ? D.crank * Math.sin(w * 2.2) : 0));
        if (D.ry || D.twist || D.show) W.qz.premultiply(qy.setFromAxisAngle(up, (D.ry || 0) + (D.twist ? D.twist * Math.sin(w * 2.2) : D.show ? D.show * Math.sin(w * 1.3) : 0)));
        // (where the grip is, so that the tipped spout is over the bowl)
        a.set(...D.spout).multiplyScalar(U).applyQuaternion(W.qz);
        if (D.stir) { const u = Math.max(0, Math.sin(w * 1.1) - 0.55) / 0.45; p.x += Math.cos(w * 4.2) * D.stir * U * (1 - u); p.z += Math.sin(w * 4.2) * D.stir * U * (1 - u); p.y += u * 0.16 * U; }
        else if (D.write) { const l = w * 0.45, f = l % 1; p.x += (Math.min(1, f / 0.85) - 0.5) * D.write[0] * U + Math.sin(w * 13) * 0.003 * U; p.z += ((Math.floor(l) % 4) - 1.5) * D.write[1] * U; p.y += (f > 0.85 ? 0.02 : 0) * U + Math.abs(Math.sin(w * 13)) * 0.002 * U; }
        else if (D.beat) { p.x += D.beat * U * Math.sin(w * 2.7); p.y += D.beat * U * (0.9 * Math.abs(Math.cos(w * 2.7)) - 0.6); }
        else p.y += (D.over || 0) * U;
        p.sub(a).lerp(from, 1 - go); p.y += 0.05 * U * Math.sin(Math.PI * go); W.q.copy(q0).slerp(W.qz, go);
        return W;
      };
      return W;
    }
// What runs from the spout, and the surface it makes
function laSetStream(set, D) {
      if (!D.fill) return { dry: () => {}, run: () => {}, empty: () => {} };
      const U = LA_U, all = set.userData.milk || (set.userData.milk = {}), a = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), key = D.color + '|' + D.r;
      let P = all[key];
      if (!P) {
        const mat = new THREE.MeshStandardMaterial({ color: D.color, roughness: 0.35 }); mat.userData.laNoShare = true;
        P = all[key] = { run: new THREE.Mesh(new THREE.CylinderGeometry(D.r * U, D.r * 0.6 * U, 1, 8), mat), top: new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), mat), full: 0 };
        for (const m of [P.run, P.top]) { m.userData.laKeep = true; m.castShadow = false; m.visible = false; m.layers.mask = set.layers.mask; set.add(m); laOnLayers(m); }
      }
      const empty = () => { P.full = 0; P.top.visible = P.run.visible = false; };
      empty();
      return {
        empty, dry: () => { P.run.visible = false; },
        run: (W, dt) => {
          P.run.visible = true; P.full = Math.min(1, P.full + dt / 2.4);
          const y = (D.fill[0] + (D.fill[1] - D.fill[0]) * P.full) * U; a.set(...D.spout).multiplyScalar(U).applyQuaternion(W.qz).add(W.p); s.set(a.x + Math.sign(W.to.x - a.x || 1) * 0.004, y, W.to.z);
          P.run.scale.set(1, a.distanceTo(s), 1); P.run.position.copy(a).lerp(s, 0.5); P.run.quaternion.setFromUnitVectors(up, a.clone().sub(s).normalize());
          P.top.visible = true; P.top.position.set(W.to.x, y, W.to.z); P.top.scale.setScalar((D.fill[2] + (D.fill[3] - D.fill[2]) * P.full) * U);
        }
      };
    }
function laSetPour(set, D) {
      const U = LA_U, M = new THREE.Matrix4(), W2 = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), b = new THREE.Vector3(), s = new THREE.Vector3(), from = new THREE.Vector3(), q0 = new THREE.Quaternion(), hand = new THREE.Vector3(), rest = D.rest && new THREE.Vector3(...D.rest).multiplyScalar(U), way = laSetWay(D), flow = laSetStream(set, D);
      let t = 0, last = performance.now(), dir = 1, on = false;
      const reach = () => { const other = rest ? b.copy(rest).applyMatrix4(set.matrixWorld) : null; return D.arm === 'r' ? { l: other, r: hand, own: true } : { l: hand, r: other, own: true }; };
      const step = () => {
        const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000), o = carriedObject; last = now;
        if (!o || !keloGroup || o.parent !== keloGroup) { flow.dry(); return; }
        if (!on) { on = true; o.updateWorldMatrix(true, false); set.updateWorldMatrix(true, false); W2.copy(set.matrixWorld).invert().multiply(o.matrixWorld).decompose(from, q0, s); if (typeof setKeloReach === 'function') setKeloReach(reach, 60000, { held: true }); }
        t = Math.max(0, Math.min(1.7, t + dt * dir * (dir < 0 ? 1.6 : 1)));
        const W = way.at(t, now / 1000, from, q0);
        M.compose(W.p, W.q, one).premultiply(set.matrixWorld); hand.copy(W.p).applyMatrix4(set.matrixWorld);
        W2.copy(keloGroup.matrixWorld).invert().multiply(M); const H = o.userData.armHold || (o.userData.armHold = { p: new THREE.Vector3(), q: new THREE.Quaternion() }); W2.decompose(H.p, H.q, s);
        if (t > 1.35) flow.run(W, dt); else flow.dry();
      };
      return {
        pose: () => { step(); return keloAction('workMid'); },
        stop: async () => { if (on) { dir = -1; const old = indoorTrip.pose; indoorTrip.pose = () => { step(); return keloAction('workMid'); }; const t0 = performance.now(); while (t > 0.02 && performance.now() - t0 < 2500) await laWait(50); indoorTrip.pose = old; } flow.dry(); if (typeof clearKeloReach === 'function') clearKeloReach(reach); if (carriedObject && carriedObject.userData.armHold) delete carriedObject.userData.armHold; }
      };
    }
function laStageSet(stage, kind) {
      const made = laSetMade(stage, kind);
      if (made) return made;
      const M = laMaterials(), g = new THREE.Group();
      const matCache = new Map();
      const col = (c, rough = 0.7, metal = 0) => {
        const key = `${c}|${rough}|${metal}`;
        if (matCache.has(key)) return matCache.get(key);
        const m = new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal });
        m.userData.laNoShare = true;
        matCache.set(key, m);
        return m;
      };
      const glowMat = (c, em, emI) => {
        const m = new THREE.MeshStandardMaterial({ color: c, emissive: em, emissiveIntensity: emI });
        m.userData.laNoShare = true;
        return m;
      };
      const goldM = col(0xd4af37, 0.28, 0.78);
      // a back wall and two side flats round the marks
      const back = {
        diner: 0xf5e6c8, starship: 0x1e293b, saloon: 0x8b5a2b, kitchen: 0xfef3c7,
        noir: 0x1e293b, vault: 0x334155, roxy: 0x4c0519, forest: 0x0f2922,
        cafe_extra: 0xf3e8d2, boulevard_heist: 0x1e1b4b, indie_star: 0x164e63
      }[kind] || 0xdddddd;
      laBox(g, 16, 6, 0.3, col(back), 0, 3, -17.5);
      [-1, 1].forEach(sd => laBox(g, 0.3, 6, 7, col(back), sd * 8, 3, -14.0));
      if (kind === 'diner') {
        laBox(g, 9, 1.1, 1.0, col(0xdc2626), -1, 0.55, -16.0); laBox(g, 9.2, 0.08, 1.2, M.white, -1, 1.12, -16.0);
        for (let k = 0; k < 5; k++) { laCyl(g, 0.3, 0.3, 0.12, col(0xdc2626), -4.5 + k * 1.8, 0.85, -14.9, 12); laCyl(g, 0.05, 0.05, 0.8, M.steel, -4.5 + k * 1.8, 0.4, -14.9, 6); }
        const sg = laSignPlane('EAT', 3, 1.0, { bg: '#7f1d1d', fg: '#fde68a', glow: 1.2 }); sg.position.set(0, 4.5, -17.3); g.add(sg);
      } else if (kind === 'starship') {
        laBox(g, 6, 1.2, 1.4, col(0x334155), 0, 0.6, -16.2);
        for (let k = 0; k < 4; k++) laBox(g, 1.2, 0.7, 0.05, glowMat(0x0b1220, [0x22d3ee, 0xa78bfa, 0x34d399, 0xf472b6][k], 1.2), -2.1 + k * 1.4, 1.5, -15.5, { rx: -0.4, shadow: false });
        const winMat = new THREE.MeshBasicMaterial({ map: laStarfieldTexture() }); winMat.userData.laNoShare = true;
        const win = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.2), winMat); win.position.set(0, 3.6, -17.3); g.add(win);
      } else if (kind === 'saloon') {
        laBox(g, 8, 1.2, 1.0, col(0x5b3a1e), 0, 0.6, -16.2); laBox(g, 8.2, 0.08, 1.2, col(0x3b2414), 0, 1.22, -16.2);
        for (let k = 0; k < 6; k++) laCyl(g, 0.08, 0.08, 0.3, M.glass, -3 + k * 1.2, 1.4, -16.2, 8);
        [-1, 1].forEach(sd => laBox(g, 0.9, 1.2, 0.08, col(0x8b5a2b), 6.2 + sd * 0.5, 1.6, -11, { ry: sd * 0.3 }));
      } else if (kind === 'noir') {
        // Foggy harbor pier: streetlamp, crates, brick dockhouse, PIER 4 neon sign
        laCyl(g, 0.07, 0.1, 4.2, M.dark, -4.8, 2.1, -15.5, 8);
        laBox(g, 0.5, 0.4, 0.5, glowMat(0xfef08a, 0xfde047, 1.4), -4.8, 4.3, -15.5, { shadow: false });
        laBox(g, 1.4, 1.2, 1.4, col(0x78350f), 3.6, 0.6, -15.6); laBox(g, 1.0, 0.9, 1.0, col(0x92400e), 4.9, 0.45, -15.3);
        const sg = laSignPlane('PIER 4', 3.4, 0.9, { bg: '#0f172a', fg: '#38bdf8', glow: 1.3 }); sg.position.set(0, 4.5, -17.3); g.add(sg);
      } else if (kind === 'vault') {
        // Circular steel vault door + gold bar display pedestal
        laCyl(g, 2.2, 2.2, 0.4, M.steel, 0, 2.5, -17.2, 20, { rx: Math.PI / 2 });
        laCyl(g, 1.6, 1.6, 0.46, col(0x475569), 0, 2.5, -17.15, 16, { rx: Math.PI / 2 });
        for (let k = 0; k < 6; k++) laBox(g, 0.1, 1.4, 0.1, goldM, 0, 2.5, -16.85, { rz: k * Math.PI / 3 });
        laBox(g, 1.2, 1.0, 1.0, col(0x18181b), -4.2, 0.5, -15.4);
        laBox(g, 0.7, 0.25, 0.4, goldM, -4.2, 1.15, -15.4);
      } else if (kind === 'roxy') {
        // Crimson stage curtains + gold arch + marquee + mic stand
        [-5.2, 5.2].forEach(cx => laBox(g, 2.4, 5.8, 0.4, col(0x991b1b), cx, 2.9, -17.1));
        laBox(g, 11.5, 0.5, 0.5, goldM, 0, 5.5, -17.0);
        const sg = laSignPlane('ROXY', 3.6, 1.0, { bg: '#4c0519', fg: '#fda4af', glow: 1.5 }); sg.position.set(0, 4.4, -17.25); g.add(sg);
        laCyl(g, 0.04, 0.04, 1.5, M.steel, 0, 0.75, -14.8, 8); laCyl(g, 0.22, 0.22, 0.06, M.dark, 0, 0.03, -14.8, 10);
      } else if (kind === 'forest') {
        // Redwood trunks, pine canopies, wooden trail sign
        [[-5.2, -16.2, 1.3], [-2.4, -16.8, 1.0], [2.8, -16.5, 1.2], [5.4, -15.8, 1.1]].forEach(([tx, tz, sc]) => {
          laCyl(g, 0.28 * sc, 0.36 * sc, 3.4, col(0x5c3a21), tx, 1.7, tz, 8);
          laCyl(g, 0.1, 1.4 * sc, 3.0 * sc, col(0x14532d), tx, 3.8, tz, 9);
        });
        laCyl(g, 0.07, 0.07, 1.8, col(0x78350f), -4.0, 0.9, -14.8, 6);
        const sg = laSignPlane('PINES TRAIL', 1.8, 0.5, { bg: '#fef3c7', fg: '#14532d' }); sg.position.set(-4.0, 1.6, -14.7); g.add(sg);
      } else if (kind === 'cafe_extra') {
        // Sidewalk espresso patio: awning, bistro tables, coffee cups & menu sign
        laBox(g, 10.5, 0.18, 2.2, col(0xb45309), 0, 3.8, -16.4, { rx: 0.14 });
        [-3.4, 3.2].forEach(tx => {
          laCyl(g, 0.65, 0.65, 0.08, M.white, tx, 1.05, -15.4, 14);
          laCyl(g, 0.06, 0.08, 1.05, M.dark, tx, 0.52, -15.4, 8);
          laCyl(g, 0.1, 0.08, 0.18, col(0x78350f), tx + 0.18, 1.18, -15.35, 10);
        });
        const sg = laSignPlane('SUNRISE CAFE', 3.8, 0.9, { bg: '#451a03', fg: '#fcd34d', glow: 0.9 }); sg.position.set(0, 4.7, -17.3); g.add(sg);
      } else if (kind === 'boulevard_heist') {
        // Midnight theatre marquee: glowing violet sign, red carpet, brass stanchions, streetlamp
        laBox(g, 4.2, 0.03, 5.2, col(0x991b1b), 0, 0.02, -14.8, { shadow: false });
        [-2.2, 2.2].forEach(sx => [-15.8, -13.6].forEach(sz => {
          laCyl(g, 0.05, 0.05, 1.25, goldM, sx, 0.62, sz, 8);
          laCyl(g, 0.16, 0.16, 0.06, goldM, sx, 0.03, sz, 10);
        }));
        laCyl(g, 0.08, 0.1, 4.2, M.dark, -5.2, 2.1, -15.5, 8);
        laBox(g, 0.48, 0.42, 0.48, glowMat(0xe9d5ff, 0xc084fc, 1.4), -5.2, 4.3, -15.5, { shadow: false });
        const sg = laSignPlane('SUNSET MARQUEE', 4.6, 1.0, { bg: '#1e1b4b', fg: '#e9d5ff', glow: 1.4 }); sg.position.set(0, 4.6, -17.3); g.add(sg);
      } else if (kind === 'indie_star') {
        // Okanagan Horizon indie feature: painted lakeside valley cyclorama, timber dock & workbench
        const cycMat = new THREE.MeshBasicMaterial({ map: laValleyBackdropTexture() }); cycMat.userData.laNoShare = true;
        const cyc = new THREE.Mesh(new THREE.PlaneGeometry(14.6, 5.2), cycMat); cyc.position.set(0, 3.1, -17.3); g.add(cyc);
        laBox(g, 11.0, 0.24, 3.4, col(0x7c5432), 0, 0.12, -15.6);
        laBox(g, 2.8, 1.15, 1.0, col(0x6b4423), -4.2, 0.72, -15.8);
        laBox(g, 0.22, 0.65, 0.22, goldM, -3.5, 1.6, -15.7);
        laBox(g, 0.45, 0.3, 0.45, glowMat(0xfef3c7, 0xfbbf24, 1.3), -3.5, 1.95, -15.7, { shadow: false });
        const sg = laSignPlane('OKANAGAN HORIZON', 4.8, 0.75, { bg: '#0c4a6e', fg: '#fde68a', glow: 1.0 }); sg.position.set(0, 5.4, -17.25); g.add(sg);
      } else {
        laBox(g, 7, 1.0, 1.0, M.white, 0, 0.5, -16.2); laBox(g, 7.2, 0.08, 1.2, col(0xfacc15), 0, 1.04, -16.2);
        laBox(g, 0.5, 0.7, 0.3, col(0xdc2626), 1.5, 1.4, -16.0); laCyl(g, 0.3, 0.25, 0.25, M.white, -1.0, 1.2, -16.0, 14);
      }
      g.position.y = stage.F;
      laMergeStatic(g);
      stage.g.add(g);
      laOnLayers(g);
      return g;
    }
function laStarfieldTexture() {
      const c = document.createElement('canvas'); c.width = 512; c.height = 160;
      const x = c.getContext('2d'); x.fillStyle = '#020617'; x.fillRect(0, 0, 512, 160);
      for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + (i % 7) / 10})`; x.fillRect((i * 97) % 512, (i * 53) % 160, 1 + (i % 3 === 0), 1 + (i % 3 === 0)); }
      x.fillStyle = '#7c3aed'; x.beginPath(); x.arc(400, 60, 30, 0, Math.PI * 2); x.fill();
      return new THREE.CanvasTexture(c);
    }
function laValleyBackdropTexture() {
      const c = document.createElement('canvas'); c.width = 512; c.height = 192;
      const x = c.getContext('2d');
      const sky = x.createLinearGradient(0, 0, 0, 130);
      sky.addColorStop(0, '#0c4a6e'); sky.addColorStop(0.55, '#f59e0b'); sky.addColorStop(1, '#fde68a');
      x.fillStyle = sky; x.fillRect(0, 0, 512, 192);
      // Golden setting sun over Okanagan ridges
      x.fillStyle = '#fef3c7'; x.beginPath(); x.arc(256, 86, 26, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#1e3a5f';
      x.beginPath(); x.moveTo(0, 128); x.lineTo(80, 74); x.lineTo(175, 105); x.lineTo(270, 68); x.lineTo(375, 102); x.lineTo(455, 76); x.lineTo(512, 118); x.lineTo(512, 140); x.lineTo(0, 140); x.closePath(); x.fill();
      // Pine silhouettes & calm lake reflection
      x.fillStyle = '#0f2922'; x.fillRect(0, 122, 512, 16);
      const lake = x.createLinearGradient(0, 136, 0, 192);
      lake.addColorStop(0, '#0e7490'); lake.addColorStop(1, '#082f49');
      x.fillStyle = lake; x.fillRect(0, 136, 512, 56);
      x.fillStyle = 'rgba(254, 243, 199, 0.45)';
      for (let i = 0; i < 6; i++) x.fillRect(224 + i * 3, 142 + i * 8, 64 - i * 6, 3);
      return new THREE.CanvasTexture(c);
    }

// --- Captions: the director's calls and lines, like subtitles ------------------------------------------------
function laCaption(text, ms = 2600) {
      let el = document.getElementById('laCaption');
      if (!el) {
        el = document.createElement('div');
        el.id = 'laCaption';
        el.setAttribute('role', 'status');
        el.setAttribute('aria-live', 'polite');
        el.style.cssText = 'position:fixed;left:50%;bottom:18%;transform:translateX(-50%);max-width:min(90vw,640px);padding:8px 14px;border-radius:12px;background:rgba(2,6,23,0.78);color:#f8fafc;font:600 14px Inter,Arial,sans-serif;text-align:center;pointer-events:none;z-index:55;transition:opacity .25s;opacity:0';
        document.body.appendChild(el);
      }
      el.textContent = text;
      el.style.opacity = '1';
      clearTimeout(el._t);
      el._t = setTimeout(() => { el.style.opacity = '0'; }, ms * LA_TIME_SCALE + 300);
      return laWait(ms);
    }

// --- Acting -------------------------------------------------------------------------------------------------
function laPickGig(role) {
      const prev = (laState().roles || []).find(r => r.id === role.id && r.clip);
      const scripts = role.scripts && role.scripts.length ? role.scripts : [role.beats];
      const costumes = role.costumes && role.costumes.length ? role.costumes : [{ label: 'studio wardrobe', makeup: 'visor polish', wear: [] }];
      const pickIdx = (len, avoid) => {
        if (len <= 1) return 0;
        const idx = Math.floor(Math.random() * len);
        return idx === avoid ? (idx + 1) % len : idx;
      };
      const scriptIdx = pickIdx(scripts.length, prev && prev.clip ? prev.clip.scriptIdx : -1);
      const costumeIdx = pickIdx(costumes.length, prev && prev.clip ? prev.clip.costumeIdx : -1);
      return { ...role, beats: scripts[scriptIdx], costume: costumes[costumeIdx], scriptIdx, costumeIdx };
    }
function laNextRole(career = laCareerState()) {
      const done = career.distinctIds || [];
      const rank = career.rank || 0;
      const cbs = career.callbacks || {};
      // 1. Return for any open callback first
      const cbRole = LA_ROLES.find(r => cbs[r.id]);
      if (cbRole) return laPickGig({ ...cbRole, isCallback: true });
      // 2. Unplayed role at or below current rank
      const eligibleNew = LA_ROLES.filter(r => (r.minRank || 0) <= rank && !done.includes(r.id));
      if (eligibleNew.length) return laPickGig(eligibleNew[0]);
      // 3. Stretch audition 1 rank above once current-tier new roles are complete
      const stretch = LA_ROLES.filter(r => (r.minRank || 0) === rank + 1 && !done.includes(r.id));
      if (stretch.length) return laPickGig({ ...stretch[0], isStretch: true });
      // 4. Replay an eligible role (avoiding repeating the exact last role when possible)
      const eligible = LA_ROLES.filter(r => (r.minRank || 0) <= rank);
      const pool = eligible.length ? eligible : LA_ROLES;
      const lastId = (laState().roles && laState().roles[0] && laState().roles[0].id) || null;
      const alt = pool.filter(r => r.id !== lastId);
      const list = alt.length ? alt : pool;
      return laPickGig(list[Math.floor(Math.random() * list.length)]);
    }

// The casting and production offices' furniture, real size (tools/blender/items/models/casting-board.py,
// waiting-chair.py, casting-table.py, camcorder-tripod.py), each model's front -z: an 8 x 4 ft cork board on the lobby's
// west wall, its bottom 0.25 m off the floor so every notice is in his reach, a letter-size notice pinned on it for
// every role (3 rows x 4); three stacking waiting chairs (0.43 m seat); a 6 ft folding casting table; a camcorder on
// a tripod looking at the mark. Shop frame, game units.
const LA_OFFICE_PROPS = {
  board: { file: 'casting-board.glb', size: [2.52, 1.3, 0.047], y: 0.4, z: -4.0, wall: 0.39 },
  chair: { file: 'waiting-chair.glb', size: [0.532, 0.802, 0.53], at: [-8.5, -7.7, -6.9] },
  table: { file: 'casting-table.glb', size: [1.83, 0.74, 0.76], x: 9.0, z: -12.0 },
  camera: { file: 'camcorder-tripod.glb', size: [0.802, 1.533, 0.844], x: 7.2, z: -9.0 },
  notice: { w: 0.216, h: 0.279 }
};
// (the pins on the board, metres from its middle and bottom, the notices' tops)
const laNoticePin = i => ({ x: (Math.floor(i / 3) - 1.5) * 0.6, y: 1.3 - 0.17 - (i % 3) * 0.38 });
function laOfficeProps(oi, ow) {
      const P = LA_OFFICE_PROPS, U = LA_U, wallX = -ow / 2 + P.board.wall;
      const board = laRealThing(P.board.file, P.board.size, 0xb08968, 'la-casting-board');
      board.position.set(wallX, P.board.y, P.board.z); board.rotation.y = -Math.PI / 2;
      if (oi) oi.add(board);
      const notices = LA_ROLES.map((r, i) => {
        const pin = laNoticePin(i), h = new THREE.Group(), n = laSignPlane(r.title, P.notice.w * U, P.notice.h * U, { bg: '#fffbeb', fg: '#1f2937', font: 'bold 30px Georgia, serif' });
        // (its origin the bottom middle; it faces into the room, on the cork just under its pin)
        n.position.y = P.notice.h * U / 2; n.rotation.y = Math.PI; h.add(n);
        h.name = 'la-notice-' + r.id; h.rotation.y = -Math.PI / 2;
        h.position.set(wallX + 0.026 * U, P.board.y + (pin.y + 0.012 - P.notice.h) * U, P.board.z + pin.x * U);
        if (oi) oi.add(h);
        return { id: r.id, holder: h };
      });
      P.chair.at.forEach(z => { const c = laRealThing(P.chair.file, P.chair.size, 0x1f2937, 'la-waiting-chair'); c.position.set(-ow / 2 + 3.2, 0, z); c.rotation.y = -Math.PI / 2; if (oi) oi.add(c); });
      const table = laRealThing(P.table.file, P.table.size, 0x5b4636, 'la-casting-table'); table.position.set(P.table.x, 0, P.table.z); table.rotation.y = Math.PI; if (oi) oi.add(table);
      const cam = laRealThing(P.camera.file, P.camera.size, 0x111111, 'la-casting-camera'); cam.position.set(P.camera.x, 0, P.camera.z);
      cam.rotation.y = Math.atan2(-(9.0 - P.camera.x), -(-7.5 - P.camera.z)); if (oi) oi.add(cam);
      return { list: notices, left: null, oi };
    }
// a notice he handed in last time is back on the board (the office tidied up while he was away)
function laNoticesTidy(W) {
      const N = W.studio && W.studio.notices;
      if (!N || !N.left) return;
      if (N.left.paper.parent) N.left.paper.parent.remove(N.left.paper);
      N.left.notice.holder.visible = true;
      N.left = null;
    }
// the paper he set down tips over flat onto the table, about its bottom edge
function laPaperLayFlat(o) {
      const ran = keloClock(), go = () => { const k = Math.min(1, ran() / 350); o.rotation.x = -k * k * Math.PI / 2; if (k < 1) requestAnimationFrame(go); };
      requestAnimationFrame(go);
    }
// The casting board, the audition
async function laAudition(W) {
      const of = W.studio.offices, S = (x, z, y) => { const p = laShopToLocal(of, x, z); return { x: p.x, z: p.z, y: y !== undefined ? y : LA_CURB + 0.05 }; };
      laNoticesTidy(W);
      const northLot = typeof laLot === 'function' ? laLot('studioNorth') : null;
      const here = typeof laHere === 'function' ? laHere() : null;
      const inStudioNorth = Boolean(northLot && here && here.x >= northLot.x0 && here.x <= northLot.x1 && here.z >= northLot.z0 && here.z <= northLot.z1);
      if (!(await laGoTo('studioGate', W, inStudioNorth ? { walkOnly: true } : null))) return false;
      state.speechBubble = 'Hi! I\'m here about the casting call.';
      await laWait(1200);
      if (!(await laGoTo('casting', W, { walkOnly: true }))) return false;
      const tAud = Date.now();   // js/jobtimes.js la.audition: notices, waiting his turn, the reading
      laShowRoomOf(of, true);
      let focus = null, booked = null, sides = null;
      try {
        await laWalkLocal([S(0, 1.8, LA_CURB), S(0, -2.0), S(-of.Wd / 2 + 1.6, -4.2)]);
        laFace(laShopYaw(of, -Math.PI / 2));
        const board = S(-of.Wd / 2 + 0.5, -4.0, LA_CURB + 0.05 + 1.9), bv = new THREE.Vector3(board.x + LA_ORIGIN.x, board.y, board.z + LA_ORIGIN.z);
        focus = () => bv;
        if (typeof setKeloFocus === 'function') setKeloFocus(focus);
        indoorTrip.pose = () => keloAction('inspect');
        const career = laCareerState();
        const role = laNextRole(career);
        state.moodTitle = role.isCallback ? `Callback audition: "${role.title}"` : 'Reading the casting notices';
        await laCaption(`Casting board: ${role.notice}`, 3200);
        indoorTrip.pose = null;
        if (typeof clearKeloFocus === 'function') clearKeloFocus(focus);
        focus = null;
        // his role's notice (his sides): he steps up to it and unpins it, and keeps it to read while he waits
        const N = W.studio.notices, note = N && N.list.find(n => n.id === role.id && n.holder.visible);
        if (note) {
          note.holder.updateMatrixWorld(true);
          const nz = note.holder.position.z;
          await laWalkLocal([S(-of.Wd / 2 + 1.25, nz)]);
          laFace(laShopYaw(of, -Math.PI / 2));
          sides = note.holder.clone(true); sides.visible = true; sides.scale.set(1.0001, 1, 1);
          const nb = new THREE.Box3().setFromObject(note.holder), pin = nb.getCenter(new THREE.Vector3()); pin.y = nb.min.y;
          await laTake(sides, pin, { back: true, put: () => { note.holder.visible = false; } });   // (up to the board: from where he read it, it hung 26 cm off his hands)
          await laWait(400);
          await laWalkLocal([S(-of.Wd / 2 + 1.6, -4.2)]);
        }
        state.speechBubble = role.isCallback
          ? `It's my callback for "${role.title}" — I know every line of it!`
          : `"${role.title}"… I could do that!`;
        // wait his turn on a lobby chair (smooth sit/stand, no teleport)
        const ch = S(-of.Wd / 2 + 3.2, -7.7);
        const up = S(-of.Wd / 2 + 4.2, -7.7);
        await laWalkLocal([S(-of.Wd / 2 + 4.6, -4.2), up]);
        laFace(laShopYaw(of, Math.PI / 2));
        await laTakeSeat({ x: ch.x + LA_ORIGIN.x, y: LA_CURB + 0.05 + 0.69 - (KELO_LEG_Y - KELO_THIGH_R), z: ch.z + LA_ORIGIN.z });
        state.moodTitle = 'Waiting his turn at the casting office';
        // waiting his turn on the chair, reading his sides over (the reading itself takes about a minute after)
        for (let k = 0; k < 60 && (typeof laJobLeft === 'function' ? laJobLeft('la.audition', tAud) : 0) > 60000 * LA_TIME_SCALE; k++) {
          state.speechBubble = ['(reading his sides under his breath)', 'Another actor goes in…', 'Deep breath. I know these lines.'][k % 3];
          await laWait(6000 + Math.random() * 4000);
        }
        await laCaption('Casting assistant: "Kelo-1? They\'re ready for you."', 2600);
        state.moodTitle = `Auditioning for "${role.title}"`;
        await laLeaveSeat({ x: up.x + LA_ORIGIN.x, y: up.y, z: up.z + LA_ORIGIN.z });
        await laWait(600);
        // into the audition room, onto the mark facing the casting table
        await laWalkLocal([S(1.0, -7.7), S(3.2, -7.5)]);
        // his sides go on the casting table, in front of the casting director, then he goes to the mark
        if (sides && carriedObject === sides) {
          const T = LA_OFFICE_PROPS.table;
          await laWalkLocal([S(T.x - 0.4, T.z + T.size[2] * LA_U / 2 + 0.55)]);
          laFace(laShopYaw(of, Math.PI));
          const oi = W.studio.notices.oi; oi.updateMatrixWorld(true);
          const to = oi.localToWorld(new THREE.Vector3(T.x - 0.4, T.size[1] * LA_U, T.z + T.size[2] * LA_U / 2 - 0.12));
          await laCostumeWait(fin => setCarriedObject(null, 0, { to, parent: oi, placed: o => { laPaperLayFlat(o); W.studio.notices.left = { paper: o, notice: note }; fin(); } }), 3000);
          await laWait(500);
        }
        await laWalkLocal([S(9.0, -7.5)]);
        laFace(laShopYaw(of, Math.PI));
        await laCaption('Casting director: "Whenever you\'re ready."', 2200);
        for (const b of role.beats.slice(0, 2)) {
          indoorTrip.pose = () => keloAction(b.act);
          state.speechBubble = b.line;
          await laWait(2600);
          indoorTrip.pose = null;
          await laWait(400);
        }
        state.speechBubble = '';
        const passed = laAuditionPass(role, career);
        if (!passed) {
          laCareerRecordCallback(role);
          await laCaption('Casting director: "Good instincts, Kelo-1 — tighten that second beat and come back for a callback."', 3400);
          indoorTrip.pose = () => keloAction('think');
          state.speechBubble = `They asked me back for a callback on "${role.title}"! Next time it's mine.`;
          await laWait(2000);
          indoorTrip.pose = null;
          state.speechBubble = '';
          if (Array.isArray(state.diaryEntries)) state.diaryEntries.unshift({
            time: 'In LA', location: 'Casting & Production Offices, Los Angeles', mood: '🎭 Auditioning',
            vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
            text: `Dear Diary, I auditioned for "${role.title}" (${role.genre.toLowerCase()}) at the studio casting office. It was a stretch role above my current rank (${laCareerRank(career).title}), and the casting director gave me notes and invited me back for a callback. No part today, no pay yet, but my craft grew to ${career.craft}%.`
          });
          laLeaving(W, 'casting');
          await laWalkLocal([S(3.2, -7.5), S(1.0, -7.7), S(0, -2.0), S(0, 1.8, LA_CURB)]);
        } else {
          const venueLabel = role.location === 'backlot' ? 'Backlot Street Sets' : 'Stage 2';
          await laCaption(`Casting director: "Lovely. You've got the part! ${venueLabel} — costume first."`, 3000);
          indoorTrip.pose = () => keloAction('celebrate');
          await laWait(1600);
          indoorTrip.pose = null;
          laLeaving(W, 'casting');
          await laWalkLocal([S(3.2, -7.5), S(1.0, -7.7), S(0, -2.0), S(0, 1.8, LA_CURB)]);
          booked = role;
        }
      } finally {
        indoorTrip.pose = null;
        // (called off before he handed his sides in: he pockets them)
        if (sides && carriedObject === sides) setCarriedObject(null, 0, { pack: true });
        if (focus && typeof clearKeloFocus === 'function') clearKeloFocus(focus);
        if (typeof laWorld !== 'undefined' && laWorld) laShowRoomOf(of, false);
      }
      if (!booked && !laTrip.abort) await laGoTo('studioGate', W, { walkOnly: true });
      return booked;
    }

// Costume and make-up: in the chair at the mirror, fitted with the role's look
// Costume pieces (not the make-up) live on the costume shelves in Costume & Make-up: he takes each one off them and puts
// it on (it goes from his hands to where it sits on his head), and after the shoot he takes them off and lays them
// back. Shop frame, game units; shelves 0.5 m deep at 0.5, 0.9 and 1.3 m (in his reach), one piece every 0.62 m.
const LA_COSTUME_TABLE = { x: -6.0, d: 0.8, z0: -3.0, z1: -17.0, levels: [0.5 * LA_U, 0.9 * LA_U, 1.3 * LA_U], step: 1.0 };
const LA_COSTUME_WORN = ['cap', 'hat', 'fedora', 'tophat', 'scarf', 'bandana', 'bowtie', 'sunglasses', 'headphones'];
const laCostumeKey = w => [w.kind, w.color || 0, w.band || 0].join(':');
function laCostumePieces(ci) {
      const T = LA_COSTUME_TABLE, seen = new Map();
      LA_ROLES.forEach(r => (r.costumes || []).forEach(c => (c.wear || []).forEach(w => { if (LA_COSTUME_WORN.includes(w.kind) && !seen.has(laCostumeKey(w))) seen.set(laCostumeKey(w), w); })));
      const out = [];
      [...seen.values()].forEach((w, i) => {
        const n = T.levels.length, z = T.z0 - 0.5 - Math.floor(i / n) * T.step, y = T.levels[i % n];
        const p = { w, key: laCostumeKey(w), x: T.x, y, z, holder: null };
        if (z < T.z1 + 0.3) return;
        const m = typeof laWearableMesh === 'function' ? laWearableMesh(w) : null;
        if (m) {
          // (laKeep: never merged into the room's static mesh. It was: he took an empty holder off the shelf, lifted bare hands to his head, and the hat lay there still)
          // (laid with its bottom on the table, its front to the aisle where he stands)
          const b = new THREE.Box3().setFromObject(m), c = b.getCenter(new THREE.Vector3());
          p.local = { x: c.x, y: b.min.y, z: c.z };
          m.position.set(-c.x, -b.min.y, -c.z);
          const h = new THREE.Group(); h.name = 'la-costume-' + w.kind; h.userData.laKeep = true; h.add(m); h.position.set(p.x, y, z); h.rotation.y = Math.PI / 2; ci.add(h); p.holder = h;
        }
        out.push(p);
      });
      return out;
    }
// He walks along the table to a piece (shop frame -> LA local)
async function laCostumeStepTo(cs, p) {
      const T = LA_COSTUME_TABLE, at = laShopToLocal(cs, T.x + T.d / 2 + 0.9, p.z);
      await laWalkLocal([{ x: at.x, z: at.z, y: LA_CURB + 0.05 }]);
      laFace(laShopYaw(cs, -Math.PI / 2));
    }
// where a worn piece sits on his head: the bottom middle of it, world
function laCostumeHeadPoint(p) {
      keloHead.updateMatrixWorld(true);
      return keloHead.localToWorld(new THREE.Vector3(p.local.x, p.local.y, p.local.z));
    }
const laCostumeWait = (fn, ms) => new Promise(done => { let over = false; const fin = () => { if (!over) { over = true; done(); } }; fn(fin); setTimeout(fin, ms); });
async function laCostumeOn(W, wear) {
      const cs = W.studio.costume, pieces = cs.pieces || [], worn = [];
      for (const w of wear.filter(x => LA_COSTUME_WORN.includes(x.kind))) {
        const p = pieces.find(q => q.key === laCostumeKey(w) && q.holder && q.holder.visible);
        if (!p || typeof keloHead === 'undefined' || !keloHead) continue;
        await laCostumeStepTo(cs, p);
        const copy = p.holder.clone(true); copy.scale.set(1.0001, 1, 1);
        setCarriedObject(copy, 0, { from: p.holder });
        await laWait(1300);
        // on: from his hands to where it sits on his head, then it is part of what he wears
        await laCostumeWait(fin => setCarriedObject(null, 0, { to: laCostumeHeadPoint(p), placed: o => { if (o.parent) o.parent.remove(o); worn.push(w); laSetStageCostume(worn.slice()); fin(); } }), 3000);
        p.on = true;
        await laWait(300);
      }
      return worn;
    }
// The make-up (blush, a star sticker) and the small props (badges, visors) are on the make-up counter under the mirror,
// for him to take and use himself: the brush dipped in the blush palette and brushed on each cheek, then put back; a
// star sticker taken off the sticker sheet and pressed on his cheek; a badge pinned on, a visor put on. After the
// shoot he wipes the blush off with a wipe from the pack, peels the star back onto its sheet and lays the props back.
// Real-size Blender models (tools/blender/items/models/makeup-brush.py, blush-palette.py, star-sticker-sheet.py,
// makeup-wipes.py, makeup-wipe.py); shop frame, game units; the counter top is 1.2 (0.75 m), its front at z -18.1.
const LA_MAKEUP_KINDS = ['blush', 'star', 'badge', 'visor'];
const LA_MAKEUP_COUNTER = { x0: -5.7, x1: -2.3, z0: -18.7, z1: -18.1, top: 1.2, standZ: -17.55, right: -2.95, left: -5.05 };
const LA_MAKEUP_FILES = { brush: 'makeup-brush.glb', palette: 'blush-palette.glb', sheet: 'star-sticker-sheet.glb', wipes: 'makeup-wipes.glb', wipe: 'makeup-wipe.glb' };
// metres, as exported (x y z): the stand-ins while the models load (or if they never do) are the same size
const LA_MAKEUP_SIZE = { brush: [0.17, 0.03, 0.03], palette: [0.11, 0.013, 0.045], sheet: [0.105, 0.001, 0.074], wipes: [0.191, 0.038, 0.12], wipe: [0.1, 0.003, 0.1] };
// where each thing lies on the counter (its bottom middle), shop frame
const LA_MAKEUP_SPOTS = { palette: { x: -3.38, z: -18.3 }, brush: { x: -3.0, z: -18.28 }, sheet: { x: -2.6, z: -18.3 }, wipes: { x: -3.25, z: -18.55 } };
const laItemGlbs = new Map();
function laItemGlb(file) { const p = laFetchItemGlb(file); return typeof laAfterBuild === 'function' ? laAfterBuild(p) : p; }
function laFetchItemGlb(file) {
      if (laItemGlbs.has(file)) return laItemGlbs.get(file);
      const pr = new Promise(resolve => {
        if (typeof window === 'undefined' || typeof THREE.GLTFLoader !== 'function') return resolve(null);
        let ld = null; try { ld = new THREE.GLTFLoader(); } catch (e) { return resolve(null); }
        if (!ld || typeof ld.load !== 'function') return resolve(null);
        ld.load('assets/models/items/' + file, gltf => resolve(gltf.scene), undefined, () => resolve(null));
      });
      laItemGlbs.set(file, pr);
      return pr;
    }
// a real thing: a holder (scale 1, its origin the thing's bottom middle) with its model (a same-size box, the size in
// metres x y z as exported, until it loads or if it never does)
function laRealThing(file, s, color, name) {
      const U = LA_U, h = new THREE.Group();
      h.name = name || file.replace(/\.glb$/, '');
      // (never merged into the room's static mesh: the model takes the stand-in's place when it loads)
      h.userData.laKeep = true;
      const box = new THREE.Mesh(new THREE.BoxGeometry(s[0] * U, s[1] * U, s[2] * U), new THREE.MeshStandardMaterial({ color: color || 0xf1f5f9, roughness: 0.6 }));
      box.position.y = s[1] * U / 2; h.add(box);
      laItemGlb(file).then(root => {
        if (!root || !box.parent) return;
        const m = root.clone(true); m.scale.setScalar(U);
        m.traverse(o => { if (o.isMesh) { o.castShadow = true; if (typeof LA_LAYER !== 'undefined') o.layers.enable(LA_LAYER); } });
        h.remove(box); box.geometry.dispose(); h.add(m);
        h.userData.blenderModel = file;
      });
      return h;
    }
const laMakeupThing = kind => laRealThing(LA_MAKEUP_FILES[kind], LA_MAKEUP_SIZE[kind], kind === 'palette' ? 0x111114 : kind === 'brush' ? 0x2a2024 : 0xf1f5f9, 'la-makeup-' + kind);
// a wearable laid on the counter: its bottom middle on the spot; flat ones (badge, star) face up. local: the point on
// his head (head frame) where it sits when worn
function laMakeupLay(parent, w, x, y, z, flat) {
      const m = typeof laWearableMesh === 'function' ? laWearableMesh(w) : null;
      const p = { w, key: laCostumeKey(w), x, y, z, holder: null, on: false };
      if (!m) return p;
      const b = new THREE.Box3().setFromObject(m), c = b.getCenter(new THREE.Vector3());
      p.local = { x: c.x, y: b.min.y, z: c.z };
      const inner = new THREE.Group(); inner.add(m); m.position.set(-c.x, -c.y, -c.z);
      if (flat) { inner.rotation.x = -Math.PI / 2; inner.position.y = (b.max.z - b.min.z) / 2; } else inner.position.y = (b.max.y - b.min.y) / 2;
      const h = new THREE.Group(); h.name = 'la-makeup-' + w.kind; h.add(inner); h.position.set(x, y, z); h.userData.laKeep = true;
      if (parent) parent.add(h);
      p.holder = h;
      return p;
    }
function laMakeupKit(ci) {
      const C = LA_MAKEUP_COUNTER, seen = new Map();
      LA_ROLES.forEach(r => (r.costumes || []).forEach(c => (c.wear || []).forEach(w => { if (LA_MAKEUP_KINDS.includes(w.kind) && !seen.has(laCostumeKey(w))) seen.set(laCostumeKey(w), w); })));
      const all = [...seen.values()], kit = { tools: {}, stars: [], props: [], blush: null };
      const top = C.top, U = LA_U;
      Object.entries(LA_MAKEUP_SPOTS).forEach(([k, s]) => { const h = laMakeupThing(k); h.position.set(s.x, top, s.z); if (ci) ci.add(h); kit.tools[k] = { holder: h, x: s.x, y: top, z: s.z }; });
      // the star stickers on the sheet, one per shade, side by side
      const stars = all.filter(w => w.kind === 'star'), sheetTop = top + LA_MAKEUP_SIZE.sheet[1] * U;
      stars.forEach((w, i) => kit.stars.push(laMakeupLay(ci, w, LA_MAKEUP_SPOTS.sheet.x + (i - (stars.length - 1) / 2) * 0.055, sheetTop, LA_MAKEUP_SPOTS.sheet.z, true)));
      // badges in a row on the left of the counter, flat; visors standing at the back
      all.filter(w => w.kind === 'badge').forEach((w, i) => kit.props.push(laMakeupLay(ci, w, -5.55 + i * 0.15, top, -18.3, true)));
      all.filter(w => w.kind === 'visor').forEach((w, i) => kit.props.push(laMakeupLay(ci, w, i === 0 ? -2.82 : -4.78, top, -18.55, false)));
      return kit;
    }
// where a kit thing on the counter is, world
function laMakeupWorld(cs, x, y, z) {
      cs.g.updateMatrixWorld(true);
      const ci = (cs.kit && cs.kit.tools.brush && cs.kit.tools.brush.holder.parent) || cs.g;
      return ci.localToWorld(new THREE.Vector3(x, y, z));
    }
// a point on his head (head frame), world
function laMakeupHeadPoint(local) {
      keloHead.updateMatrixWorld(true);
      return keloHead.localToWorld(new THREE.Vector3(local.x, local.y, local.z));
    }
// he steps up to the counter, to its left or right part, facing the mirror
async function laMakeupStep(cs, x) {
      const C = LA_MAKEUP_COUNTER, at = laShopToLocal(cs, x, C.standZ), here = typeof laHere === 'function' ? laHere() : null;
      const pts = [];
      // (round the chair, not through it)
      if (x > -4 && here) { const sp = laShopToLocal(cs, -2.8, -16.6); if (Math.hypot(here.x - at.x, here.z - at.z) > 0.3) pts.push({ x: sp.x, z: sp.z, y: LA_CURB + 0.05 }); }
      pts.push({ x: at.x, z: at.z, y: LA_CURB + 0.05 });
      await laWalkLocal(pts);
      laFace(laShopYaw(cs, Math.PI));
    }
// (he is standing still with his hands free to do it: not mid-step)
async function laHandsReady() {
      for (let i = 0; i < 40 && typeof keloHandoffCan === 'function' && !keloHandoffCan(); i++) await laWait(100);
    }
// The brush and the wipe stay in his fist from the counter to his face and back, and it is his arm that dips, dabs and wipes (BUG-689: at every touch
// they were laid on his cheek and picked up off it again, and between two touches his hand was empty). end: the length axis from his fist to its tip
function laMakeupFist(kind) {
      const U = LA_U, to = new THREE.Vector3(-0.66, 0.42, -0.62).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), to);
      return kind === 'brush' ? { at: [-0.03 * U, 0.008 * U, 0], thick: 0.006 * U, q } : { at: [-0.032 * U, 0, 0], thick: 0.004 * U, q };
    }
async function laMakeupPose(act, ms, at = 0, onAt = null) {
      await laHandsReady();
      const pose = () => keloAction(act);
      indoorTrip.pose = pose;
      try { await laWait(at); if (onAt) onAt(); await laWait(ms - at); } finally { if (indoorTrip.pose === pose) indoorTrip.pose = null; }
      await laWait(450);
    }
// he takes a thing off the counter (a copy goes into his hands from where it lies)
async function laMakeupTake(holder, fromPoint, fist = null) {
      await laHandsReady();
      const copy = holder.clone(true); copy.visible = true;
      if (fist) copy.userData.fist = fist;
      if (copy.scale.x === 1) copy.scale.x = 1.0001;
      setCarriedObject(copy, 0, fromPoint ? { from: fromPoint } : { from: holder });
      await laWait(1300);
    }
// ...and puts what he holds down at a point; done(o) at the moment it is there
async function laMakeupPut(to, done) {
      await laHandsReady();
      return laCostumeWait(fin => setCarriedObject(null, 0, { to, placed: o => { if (done) done(o); else if (o.parent) o.parent.remove(o); fin(); } }), 3000);
    }
async function laMakeupOn(W, wear, worn) {
      const cs = W.studio.costume, kit = cs.kit, C = LA_MAKEUP_COUNTER;
      if (!kit || typeof keloHead === 'undefined' || !keloHead) return worn;
      const wearIt = w => { worn.push(w); laSetStageCostume(worn.slice()); };
      for (const w of wear.filter(x => LA_MAKEUP_KINDS.includes(x.kind))) {
        if (w.kind === 'blush') {
          const B = kit.tools.brush, P = kit.tools.palette;
          if (!B || !P || !B.holder.visible) continue;
          await laMakeupStep(cs, C.right);
          state.moodTitle = 'Brushing on blush';
          await laMakeupTake(B.holder, null, laMakeupFist('brush'));
          // dipped in the palette, then on each cheek
          await laMakeupPose('brushDip', 1500);
          await laMakeupPose('brushCheeks', 5600, 1000, () => { wearIt(w); kit.blush = w; });
          // the brush back where it was
          await laMakeupPut(laMakeupWorld(cs, B.x, B.y, B.z), o => { if (o.parent) o.parent.remove(o); B.holder.visible = true; });
        } else {
          const list = w.kind === 'star' ? kit.stars : kit.props, p = list.find(q => q.key === laCostumeKey(w) && q.holder && q.holder.visible && !q.on);
          if (!p) continue;
          await laMakeupStep(cs, w.kind === 'star' || p.x > -4 ? C.right : C.left);
          state.moodTitle = w.kind === 'star' ? 'Sticking on a star' : w.kind === 'badge' ? 'Pinning on a badge' : 'Putting on a visor';
          await laMakeupTake(p.holder);
          await laMakeupPut(laMakeupHeadPoint(p.local), o => { if (o.parent) o.parent.remove(o); wearIt(w); });
          p.on = true;
        }
        await laWait(300);
      }
      return worn;
    }
// after the shoot: the blush wiped off, the star back on its sheet, the props laid back
async function laMakeupOff(W) {
      const cs = W.studio && W.studio.costume, kit = cs && cs.kit, C = LA_MAKEUP_COUNTER;
      if (!kit) return;
      const drop = key => laSetStageCostume((laStageCostume || []).filter(w => laCostumeKey(w) !== key));
      if (kit.blush) {
        const blush = kit.blush, Wp = kit.tools.wipes;
        await laMakeupStep(cs, C.right);
        state.moodTitle = 'Wiping off the make-up';
        // a wipe out of the pack (from its top), over each cheek, then left by the pack
        const wipe = laMakeupThing('wipe');
        wipe.userData.popOk = 'drawn out of its pack';
        await laMakeupTake(wipe, laMakeupWorld(cs, Wp.x, Wp.y + LA_MAKEUP_SIZE.wipes[1] * LA_U, Wp.z), laMakeupFist('wipe'));
        wipe.traverse(o => { if (o.geometry) o.geometry.dispose(); });
        await laMakeupPose('brushCheeks', 5600, 1400, () => drop(laCostumeKey(blush)));
        await laMakeupPut(laMakeupWorld(cs, Wp.x + 0.3, Wp.y, Wp.z + 0.05), () => {});
        kit.blush = null;
      }
      for (const p of kit.stars.concat(kit.props).filter(q => q.on)) {
        await laMakeupStep(cs, kit.stars.includes(p) || p.x > -4 ? C.right : C.left);
        state.moodTitle = kit.stars.includes(p) ? 'Peeling off the star' : p.w.kind === 'badge' ? 'Unpinning the badge' : 'Taking off the visor';
        await laHandsReady();
        const copy = p.holder.clone(true); copy.visible = true; copy.scale.set(1.0001, 1, 1);
        const at = laMakeupHeadPoint(p.local);
        drop(p.key);
        copy.userData.popOk = 'off his face, the very one';
        setCarriedObject(copy, 0, { from: at });
        await laWait(1300);
        await laMakeupPut(laMakeupWorld(cs, p.x, p.y, p.z), o => { if (o.parent) o.parent.remove(o); p.holder.visible = true; });
        p.on = false;
      }
    }
// (a day called off: the props are back on the counter, the brush in its place, the make-up off)
function laMakeupReset(W) {
      const kit = W && W.studio && W.studio.costume && W.studio.costume.kit;
      if (!kit) return;
      kit.stars.concat(kit.props).forEach(p => { p.on = false; if (p.holder) p.holder.visible = true; });
      Object.values(kit.tools).forEach(t => { t.holder.visible = true; });
      kit.blush = null;
    }
async function laCostumeReturn(W) {
      const cs = W.studio && W.studio.costume, pieces = (cs && cs.pieces) || [], on = pieces.filter(p => p.on), kit = cs && cs.kit;
      const made = Boolean(kit && (kit.blush || kit.stars.concat(kit.props).some(p => p.on)));
      if ((!on.length && !made) || typeof laStageCostume === 'undefined' || !laStageCostume) return;
      await laGoTo('costume', W, { walkOnly: true });
      laShowRoomOf(cs, true);
      try {
        const S = (x, z, y) => { const p = laShopToLocal(cs, x, z); return { x: p.x, z: p.z, y: y !== undefined ? y : LA_CURB + 0.05 }; };
        await laWalkLocal([S(0, 1.8, LA_CURB), S(0, -2.0)]);
        if (made) await laMakeupOff(W);
        state.moodTitle = 'Giving the costume back';
        for (const p of on) {
          await laCostumeStepTo(cs, p);
          // off: lifted from his head into his hands, and laid back where it was
          const copy = p.holder.clone(true); copy.visible = true; copy.scale.set(1.0001, 1, 1);
          const at = laCostumeHeadPoint(p);
          laSetStageCostume((laStageCostume || []).filter(w => laCostumeKey(w) !== p.key));
          setCarriedObject(copy, 0, { from: at });
          await laWait(1300);
          cs.g.updateMatrixWorld(true);
          const spot = p.holder.parent.localToWorld(new THREE.Vector3(p.x, p.y, p.z));
          await laCostumeWait(fin => setCarriedObject(null, 0, { to: spot, placed: o => { if (o.parent) o.parent.remove(o); p.holder.visible = true; fin(); } }), 3000);
          p.on = false;
        }
        laLeaving(W, 'costume');
        await laWalkLocal([S(0, -2.0), S(0, 1.8, LA_CURB)]);
      } finally {
        if (typeof laWorld !== 'undefined' && laWorld) laShowRoomOf(cs, false);
      }
    }
async function laMakeup(W, role) {
      const cs = W.studio.costume, S = (x, z, y) => { const p = laShopToLocal(cs, x, z); return { x: p.x, z: p.z, y: y !== undefined ? y : LA_CURB + 0.05 }; };
      const costume = role.costume || { label: 'studio wardrobe', makeup: 'visor polish', wear: [] };
      if (!(await laGoTo('costume', W, { walkOnly: true }))) return false;
      laShowRoomOf(cs, true);
      try {
        const up = S(-2.8, -16.6);
        await laWalkLocal([S(0, 1.8, LA_CURB), S(0, -2.0)]);
        // the costume first: he takes each piece off the costume table and puts it on
        const worn = await laCostumeOn(W, costume.wear);
        if (worn.length) await laCaption(`Costume: "The ${costume.label}. Fits!"`, 1600);
        // then the make-up at the mirror: he does it himself with what is on the counter
        const makeupOnly = costume.wear.filter(w => LA_MAKEUP_KINDS.includes(w.kind));
        if (makeupOnly.length) {
          state.speechBubble = `Make-up: ${costume.makeup}… steady now.`;
          await laMakeupOn(W, makeupOnly, worn);
          state.speechBubble = '';
        }
        await laWalkLocal([up]);
        laFace(laShopYaw(cs, Math.PI));
        indoorTrip.pose = () => keloAction('celebrate');
        state.speechBubble = `Whoa — this ${costume.label} looks ready for the cameras!`;
        await laWait(1600);
        indoorTrip.pose = null;
        state.speechBubble = '';
        laLeaving(W, 'costume');
        await laWalkLocal([S(0, -2.0), S(0, 1.8, LA_CURB)]);
        return true;
      } finally {
        indoorTrip.pose = null;
        if (typeof laWorld !== 'undefined' && laWorld) laShowRoomOf(cs, false);
      }
    }

// Record a wrapped shoot: single wallet ledger entry, career progression, Museum poster, Walk of Fame update, honest diary
function laRecordWrappedShoot(W, role, takes, still, venueName) {
      const L = laState();
      const career = laCareerState();
      const fee = laRoleFee(role, career.rank);
      L.roles = L.roles || [];
      const rec = {
        id: role.id, title: role.title, genre: role.genre, location: role.location || 'stage2',
        at: Date.now(), fee, takes, still,
        clip: {
          v: 2, role: role.id, takes, scriptIdx: role.scriptIdx || 0, costumeIdx: role.costumeIdx || 0,
          beats: role.beats, costume: role.costume || null,
          skin: typeof keloEquippedSkinId === 'function' ? keloEquippedSkinId() : 'classic'
        }
      };
      L.roles.unshift(rec);
      if (L.roles.length > 36) L.roles.length = 36;
      const prog = laCareerRecordRole(rec, role);
      walletEarn(fee, 'acting', `Acting fee: ${role.title}`);
      laAddPoster(rec, role);
      if (prog.earnedStar) laUpdateWalkOfFameStar(W);
      const promoText = prog.promoted ? ` Promoted to ${prog.rankInfo.title}!` : '';
      const starText = prog.earnedStar ? ' I earned a star on the Hollywood Walk of Fame!' : '';
      state.speechBubble = `I got paid ${walletMoney(fee)} for acting!${promoText}${starText} I'm putting the poster in my Museum.`;
      if (Array.isArray(state.diaryEntries)) state.diaryEntries.unshift({
        time: 'In LA', location: `${venueName}, Los Angeles`, mood: '🎬 On set',
        vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
        text: `Dear Diary, I acted today! I read the casting notices, auditioned, and got a part in "${role.title}" (${role.genre.toLowerCase()}). In costume (${(role.costume && role.costume.label) || 'studio wardrobe'}), I hit my marks at ${venueName} under the lights while the cameras rolled: ${takes} takes, then "That's a wrap!" They paid me ${walletMoney(fee)} (${prog.rankInfo.title}, credit #${career.credits}).${promoText}${starText} The poster is going up in my Museum.`
      });
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      laCareerRefreshUI();
      return { rec, fee, prog };
    }

// Shoot dispatcher: routes backlot roles to the Backlot Street Sets and indoor roles to Sound Stage 2
// R (what of the set he works on): at(i) mark i, yaw to the camera, beats, floor. He runs his lines on the marks, from one to the next, to the empty
// cameras, and the picture is from between the two: he stood where he had come in, his back to it, for two and a half minutes, and between takes
// behind the film camera's stand
async function laPrepareTake(take, R = null) {
      const title = state.moodTitle, lines = R && R.beats.length;
      state.moodTitle = take === 1 ? 'Rehearsing the scene' : 'Resetting for the next take';
      const go = () => typeof laLifeNow === 'undefined' || !laLifeNow.stop;
      try {
        if (lines) laRehearseView(R);
        // (each line once before the first take, two between takes while the crew sets up again: what a take needs, nothing to fill the time)
        for (let k = 0, n = take === 1 ? Math.max(1, lines) : 2; k < n; k++) {
          if (!go()) return false;
          const says = take > 1 ? laCaption(['Crew: resetting the lights', 'Make-up: a quick touch-up', 'Script supervisor: notes on the last take', 'Crew: back to first marks'][(take - 2) * 2 + k], 5500).catch(() => {}) : null;
          if (lines) await laRunLine(R, k + (take > 1 ? take : 0), 9000); else await laWait(6000);
          await says;
        }
        return go();
      } finally { state.moodTitle = title; indoorTrip.pose = null; }
    }
// One of his lines on its mark, said and acted, ms in all (the walk to it counted)
async function laRunLine(R, k, ms) {
      const b = R.beats[k % R.beats.length], t0 = performance.now(), m = R.at(b.mark || 0), h = laHere();
      if (Math.hypot(m.x - h.x, m.z - h.z) > 0.3) await laWalkLocal([...(R.via ? R.via(b.mark || 0) : []), m], 1.4);
      laFace(R.yaw + [0, 0.3, -0.3][k % 3]);
      state.speechBubble = `(running the line) ${String(b.line || b).slice(0, 80)}`;
      const put = R.take && await R.take(b.act, b.mark || 0);
      if (b.act) indoorTrip.pose = put && put.pose || (() => keloAction(b.act));
      await laWait(Math.max(300, ms * 0.7 - (performance.now() - t0)));
      indoorTrip.pose = null;
      if (put) await put();
      await laWait(Math.max(200, ms - (performance.now() - t0)));
    }
function laRehearseView(R) {
      const P = R.beats.map(b => R.at(b.mark || 0)), n = P.length, x = P.reduce((t, p) => t + p.x, 0) / n + LA_ORIGIN.x, z = P.reduce((t, p) => t + p.z, 0) / n + LA_ORIGIN.z, f = { x: Math.sin(R.yaw), z: Math.cos(R.yaw) };
      laTrip.shot = { pos: new THREE.Vector3(x + f.x * 8.2 + f.z * 1.2, R.floor + 3, z + f.z * 8.2 - f.x * 1.2), look: new THREE.Vector3(x, R.floor + 1.5, z) };
    }
// The view of a shoot is from behind the film camera, over its top. Straight behind it the camera itself hid him, 14 seconds in one take (BUG-687): as far round
// him to one side as it takes to see his head, chest and hips past the camera, the boom, the lamps and the crew. root: what may stand between
const LA_SHOT_ROUND = [0, 0.16, -0.16, 0.28, -0.28, 0.42, -0.42, 0.58, -0.58];
const laShotTmp = { ray: new THREE.Raycaster(), a: new THREE.Vector3(), b: new THREE.Vector3(), d: new THREE.Vector3(), box: new THREE.Box3() };
// (a film set and its hall have ten thousands of triangles: they are asked by the boxes named for them, LA_SETS and LA_HALL)
const laShotHits = (root, ray) => (root.children.some(o => o.userData.shotBlock) ? root.children.flatMap(o => (o.userData.shotBlock ? [] : ray.intersectObject(o, true))) : ray.intersectObject(root, true));
function laShotBlocked(root, ray, far) {
      for (const o of root.userData.shotAlso ? [...root.children, root.userData.shotAlso] : root.children) for (const b of o.userData.shotBlock || []) { const p = ray.intersectBox(laShotTmp.box.copy(b).applyMatrix4(o.matrixWorld), laShotTmp.b); if (p && p.distanceTo(ray.origin) < far) return true; }
      return false;
    }
const laShotBoxes = (list, y = 0) => list.map(([x0, x1, y0, y1, z0, z1]) => new THREE.Box3(new THREE.Vector3(x0, y0 + y, z0), new THREE.Vector3(x1, y1 + y, z1)).applyMatrix4(new THREE.Matrix4().makeScale(LA_U, LA_U, LA_U)));
function laShotHidden(root, from, look) {
      const T = laShotTmp; let n = 0;
      root.updateWorldMatrix(true, true); if (typeof camera !== 'undefined') { T.ray.camera = camera; T.ray.layers.enableAll(); }
      for (const [up, w] of [[0.55, 3], [0, 2], [-0.6, 1]]) {
        T.a.set(look.x, look.y + up, look.z); const L = T.d.copy(T.a).sub(from).length();
        T.ray.set(from, T.d.multiplyScalar(1 / L)); T.ray.near = 0; T.ray.far = L - 0.7;
        // (thick enough that he does not peep out at its edge)
        if (laShotBlocked(root, T.ray.ray, T.ray.far) || laShotHits(root, T.ray).some(h => { const m = [].concat(h.object.material)[0]; if (!m || m.visible === false || (m.transparent && m.opacity < 0.5)) return false; for (let o = h.object; o; o = o.parent) if (!o.visible) return false; return true; })) n += w;
      }
      return n;
    }
function laShotPast(root, shot) {
      const x = shot.pos.x - shot.look.x, z = shot.pos.z - shot.look.z, p = new THREE.Vector3(), side = new THREE.Vector3(); let best = null, least = Infinity;
      for (const r of LA_SHOT_ROUND) {
        const c = Math.cos(r), s = Math.sin(r); p.set(shot.look.x + x * c + z * s, shot.pos.y, shot.look.z - x * s + z * c);
        // (and from a hand's breadth to either side: he moves about on his mark)
        let n = laShotHidden(root, p, shot.look); if (!n) for (const q of [0.35, -0.35]) n += 0.5 * laShotHidden(root, side.set(p.x + z / Math.hypot(x, z) * q, p.y, p.z - x / Math.hypot(x, z) * q), shot.look);
        if (n < least) { least = n; best = p.clone(); }
        if (!n) break;
      }
      shot.pos.copy(best);
      return shot;
    }
async function laShoot(W, role) {
      if (role && role.location === 'backlot' && W && W.studio && W.studio.backlot && W.places && W.places.backlot) {
        return laShootBacklot(W, role);
      }
      return laShootStage(W, role);
    }

// The shoot on Sound Stage 2
async function laShootStage(W, role) {
      const asked = Promise.all([laSetAsk(role.set), laLoadStudioGlb(LA_HALL.file)]).catch(() => null);
      const st = W.studio.stage, S = (x, z, y) => { const p = laShopToLocal(st, x, z); return { x: p.x, z: p.z, y: y !== undefined ? y : LA_CURB + 0.05 }; };
      const northLot = typeof laLot === 'function' ? laLot('studioNorth') : null;
      const here = typeof laHere === 'function' ? laHere() : null;
      const inStudioNorth = Boolean(northLot && here && here.x >= northLot.x0 && here.x <= northLot.x1 && here.z >= northLot.z0 && here.z <= northLot.z1);
      if (inStudioNorth && !(await laGoTo('studioGate', W, { walkOnly: true }))) return null;
      if (!(await laGoTo('stage2', W, inStudioNorth ? { walkOnly: true } : null))) return null;
      // (the set stands, its shaders and pictures ready, before the door opens)
      await Promise.race([asked, laWait(6000)]);
      const set = st.film = laStageSet(st, role.set), hall = laHallMade(W, st);
      if (set.userData.hand && typeof shaderWarmModel === 'function') { const all = hall ? [set, hall.g, ...hall.extra] : [set]; all.forEach(o => { o.visible = false; }); await Promise.race([(async () => { for (const o of all) await shaderWarmModel(o); })().catch(() => null), laWait(5000)]); all.forEach(o => { o.visible = true; }); }
      laShowRoomOf(st, true);
      const camW = new THREE.Vector3(), lookAt = new THREE.Vector3(), backVec = new THREE.Vector3();
      const markW = i => S(st.marks[i].x, st.marks[i].z);
      const shot = (i, close) => {
        const c = st.cams[close ? 1 : 0];
        // (counted from where camera and boom are going; they glide there)
        const A0 = st.cams[0], arm0 = st.boom && st.boom.userData.arm, wasZ = A0.position.z, wasY = arm0 ? arm0.rotation.y : 0, glide = Boolean(st.hall && laTrip.shot && laTrip.stillShot);
        if (!close && A0.userData.baseZ !== undefined) A0.position.z = st.camGoal = A0.userData.baseZ - i * 0.9; else if (st.camGoal !== undefined) A0.position.z = st.camGoal;
        if (arm0) arm0.rotation.y = st.boomGoal = (st.marks[i].x + 5.2) * -0.07;
        c.getWorldPosition(camW);
        const m = markW(i);
        lookAt.set(m.x + LA_ORIGIN.x, LA_CURB + 1.6, m.z + LA_ORIGIN.z);
        backVec.copy(camW).sub(lookAt).setY(0).normalize();
        laTrip.shot = { pos: camW.clone().addScaledVector(backVec, close ? 2.4 : 5.0).setY(LA_CURB + (close ? 3.0 : 4.6)), look: lookAt.clone() };
        // Unobstructed lens POV just ahead of the camera's matte box for Museum poster stills
        laTrip.stillShot = { pos: camW.clone().addScaledVector(backVec, -1.55).setY(LA_CURB + 2.22), look: new THREE.Vector3(lookAt.x, LA_CURB + 1.65, lookAt.z), fov: st.hall ? 27 : 42 };
        if (close) laFace(Math.atan2(camW.x - (m.x + LA_ORIGIN.x), camW.z - (m.z + LA_ORIGIN.z)));
        c.userData.body.lookAt(lookAt);
        c.userData.body.rotateY(Math.PI);
        laShotPast(st.cams[0].parent || c, laTrip.shot);
        if (glide) { A0.position.z = wasZ; if (arm0) arm0.rotation.y = wasY; }
      };
      const setLights = on => {
        st.lightMat.emissiveIntensity = on ? 2.6 : 0;
        // (the working lamps go down for a take, not out: the set's own light spills over the floor round it, BUG-141)
        if (st.spotLights) st.spotLights.forEach(sp => { sp.intensity = on ? LA_FILM_LIGHT.spot : 0; });
        if (st.workMat) st.workMat.emissiveIntensity = on ? 0.5 : 2.4;
        if (W && W.roomLight) W.roomLight.intensity = on ? LA_FILM_LIGHT.room : (st.lightPower !== undefined ? st.lightPower : 55);
      };
      const setRolling = on => {
        st.redLamp.emissiveIntensity = on ? 1.1 : 0.2;   // (brighter it was orange)
        if (st.film) st.film.userData.rolling = on;
        st.cams.forEach(c => { c.userData.tally.material.emissiveIntensity = on ? 1.1 : 0; });
      };
      let takes = 0, still = null, result = null;
      const notes = ['"Cut! Good. Let\'s go again, a little bigger this time."', '"Cut! Lovely. One more for safety."', '"Cut! That\'s a wrap on Kelo-1!"'];
      const heroBeat = Math.min(1, Math.max(0, role.beats.length - 1));
      try {
        await laWalkLocal([S(7.0, 1.8, LA_CURB), S(7.0, -2.0), S(3.0, -6.5)]);
        state.moodTitle = `Shooting "${role.title}"`;
        for (let take = 1; take <= 3; take++) {
          const lines = { at: markW, yaw: laShopYaw(st, 0), beats: role.beats, floor: LA_CURB + 0.05, via: i => laSetVia(st, set, i), take: (act, mark) => laSetTake(set, act, mark) };
          if (!await laPrepareTake(take, lines)) return null;
          takes = take;
          await laCaption('Director: "Places, everyone!"', 2000);
          await laWalkLocal([...laSetVia(st, set, 0), markW(0)], 1.5);
          laFace(laShopYaw(st, 0));
          shot(0, false);
          await laCaption('Director: "Lights!"', 1400);
          setLights(true);
          await laCaption('Director: "Camera rolling… sound speeding."', 1800);
          setRolling(true);
          if (st.slate) { st.slate.userData.arm.rotation.z = 0.52; await laSlateGo(st.slate.userData.bearer, 'clap'); }
          await laCaption(`Slate: "${role.title}", scene 1, take ${take}.`, 950);
          if (st.slate) st.slate.userData.arm.rotation.z = 0;
          await laCaption(`Slate: "${role.title}", scene 1, take ${take}.  *clap*`, 900);
          if (st.slate) laSlateGo(st.slate.userData.bearer, 'home');
          await laCaption('Director: "…and ACTION!"', 1300);
          for (let i = 0; i < role.beats.length; i++) {
            const b = role.beats[i];
            if (i > 0) { await laWalkLocal([...laSetVia(st, set, b.mark), markW(b.mark)], 1.6); laFace(laShopYaw(st, 0) + (i === 1 ? (set.userData.via ? 0 : 0.35) : -0.3)); }
            const put = await laSetTake(set, b.act, b.mark);
            const closeShot = (take === 3 && i === heroBeat) || (i === role.beats.length - 1 && take > 1);
            shot(b.mark, closeShot);
            if (put && put.face) put.face();
            indoorTrip.pose = put && put.pose || (() => keloAction(b.act));
            state.speechBubble = b.line;
            // Capture the poster still live during Take 3 while Fresnel lights are ON and Kelo is in costume on mark
            if (take === 3 && i === heroBeat && !still) {
              const till = put && put.pose ? 1900 : 260;   // (while it runs, not as he takes the jug up)
              await laWait(till);
              try { still = laFilmStill(st, laTrip.stillShot); } catch (e) { still = null; }
              await laCaption(`Kelo-1: "${b.line}"`, Math.max(800, 2800 + take * 200 - till));
            } else {
              await laCaption(`Kelo-1: "${b.line}"`, 2800 + take * 200);
            }
            indoorTrip.pose = null;
            if (put) await put();
            await laWait(300);
          }
          state.speechBubble = '';
          setRolling(false);
          await laCaption(`Director: ${notes[take - 1]}`, 2400);
          if (take === 3) {
            setLights(false);
            st.crew.director.userData.body.rotation.z = 0;
            indoorTrip.pose = () => keloAction('celebrate');
            await laCaption('The crew applauds. 👏', 2000);
            indoorTrip.pose = null;
          }
        }
        laTrip.shot = null;
        laTrip.stillShot = null;
        result = laRecordWrappedShoot(W, role, takes, still, 'Sound Stage 2');
      } finally {
        laTrip.shot = null;
        laTrip.stillShot = null;
        setLights(false);
        setRolling(false);
        // (worn back to Costume & Make-up and taken off there; called off, it comes off with the trip)
        if (typeof laSetStageCostume === 'function' && laTrip.abort) laSetStageCostume(null);
        if (st.slate) laSlateGo(st.slate.userData.bearer, 'home');
        if (st.hall) { st.camGoal = st.cams[0].userData.baseZ; st.boomGoal = 0; }
        else { if (st.cams[0] && st.cams[0].userData.baseZ !== undefined) st.cams[0].position.z = st.cams[0].userData.baseZ; if (st.boom && st.boom.userData.arm) st.boom.userData.arm.rotation.y = 0; }
        indoorTrip.pose = null;
        if (!laTrip.abort) {
          try { await laWalkLocal([S(3.0, -6.5), S(7.0, -2.0), S(7.0, 1.8, LA_CURB)]); } catch (e) {}
        }
        laHallGone(st); st.film = null; st.camGoal = st.boomGoal = undefined;
        if (set.parent) set.parent.remove(set);
        laDisposeObject(set);
        if (typeof laWorld !== 'undefined' && laWorld) laShowRoomOf(st, false);
      }
      return result;
    }

// A front of the backlot in the numbers of Sound Stage 2 (its frame 17.5 u before the wall, the same three marks): what a set names stands and is walked alike
const LA_STAGE_MARKS = [{ x: -3.5, z: -11.5 }, { x: 0.5, z: -14.5 }, { x: 4.0, z: -12.5 }];
function laStreetStage(W, name) {
      const bk = W.studio.backlot, F = bk.fronts[name] || bk.fronts.DINER || { x: -41.08, z: -83.62, dir: 1 };
      if (F.stage) return F.stage;
      const g = new THREE.Group(); g.name = 'la-street-' + name; g.userData.laKeep = true;
      g.position.set(F.x, 0, F.z + 17.5 * (F.dir || 1)); g.rotation.y = (F.dir || 1) > 0 ? 0 : Math.PI;
      return (F.stage = { id: 'backlot', g, F: 0.1, walkY: 0.1, marks: LA_STAGE_MARKS, front: F });
    }

// Exterior shoot on the Backlot Street Sets square (real walk through studio avenue, portable cinema rig, full disposal)
async function laShootBacklot(W, role) {
      const M = laMaterials(), bk = W.studio.backlot;
      const front = (bk && bk.fronts && bk.fronts[role.backdrop || 'DINER']) || (bk && bk.fronts && bk.fronts.DINER) || { x: -41.08, z: -83.62, dir: 1 };
      const fx = front.x, fz = front.z, dir = front.dir || 1, fy = 0.1;
      const baseYaw = dir > 0 ? 0 : Math.PI;
      const st = laStreetStage(W, role.backdrop || 'DINER'), asked = Promise.resolve(laSetAsk(role.set)).catch(() => null);
      if (!(await laGoTo('backlot', W, { walkOnly: true }))) return null;
      await Promise.race([asked, laWait(6000)]);
      const set = typeof laStreetFront === 'function' ? laStreetFront(W, role.backdrop || 'DINER') : null;
      state.moodTitle = `Shooting "${role.title}" (Backlot)`;
      const shootGroup = new THREE.Group();
      shootGroup.name = 'la-backlot-shoot';
      shootGroup.userData.laKeep = true;
      // (three crosses of tape before the front)
      const marks = st.marks.map(m => ({ ...laShopToLocal(st, m.x, m.z), y: fy }));
      marks.forEach(m => {
        laBox(shootGroup, 0.7, 0.02, 0.08, M.yellow, m.x, fy + 0.034, m.z, { shadow: false });
        laBox(shootGroup, 0.08, 0.02, 0.7, M.yellow, m.x, fy + 0.034, m.z, { shadow: false });
      });
      if (set) shootGroup.userData.shotAlso = set;
      // Portable Fresnel light stands (no new GPU SpotLights — reuses W.roomLight so zero shader rebuilds)
      const lightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4d6, emissiveIntensity: 0 });
      lightMat.userData.laNoShare = true;
      const focusTarget = new THREE.Vector3(fx, fy + 1.6, fz + 5.8 * dir);
      [-7.5, 7.5].forEach(dx => {
        const s = new THREE.Group(); s.position.set(fx + dx * dir, fy, fz + 10.5 * dir);
        const standParts = [
          laCyl(s, 0.045, 0.055, 3.6, M.steel, 0, 1.8, 0, 8),
          ...[0, 2.1, 4.2].map(a => laBox(s, 0.06, 0.05, 1.05, M.steel, Math.cos(a) * 0.42, 0.14, Math.sin(a) * 0.42, { ry: a }))
        ];
        const hd = new THREE.Group(); hd.position.y = 3.75;
        const headParts = [laCyl(hd, 0.34, 0.38, 0.68, M.dark, 0, 0.05, 0, 10, { rx: Math.PI / 2 })];
        laCyl(hd, 0.3, 0.3, 0.04, lightMat, 0, 0.05, 0.37, 10, { rx: Math.PI / 2, shadow: false });
        s.add(hd);
        hd.lookAt(focusTarget);
        shootGroup.add(s);
        laSwapStudioProp(s, standParts, 'fresnel-light.glb', 'Stand', null);
        laSwapStudioProp(hd, headParts, 'fresnel-light.glb', 'Head', null);
      });
      // Portable Camera A (wide) & Camera B (close-up) with tally lights
      const tallyMats = [];
      const cams = [
        [fx - 2.2 * dir, fz + 13.5 * dir],
        [fx + 4.8 * dir, fz + 12.0 * dir]
      ].map(([cx, cz]) => {
        const c = new THREE.Group(); c.position.set(cx, fy, cz);
        [0, 2.1, 4.2].forEach(a => laBox(c, 0.07, 2.0, 0.07, M.steel, Math.cos(a) * 0.45, 0.95, Math.sin(a) * 0.45, { rz: Math.cos(a) * 0.3, rx: -Math.sin(a) * 0.3 }));
        const body = new THREE.Group(); body.position.y = 2.2;
        const camParts = [
          laBox(body, 0.48, 0.46, 0.86, M.dark, 0, 0, 0),
          laCyl(body, 0.14, 0.17, 0.46, M.dark, 0, 0.02, -0.64, 12, { rx: Math.PI / 2 }),
          laBox(body, 0.46, 0.36, 0.18, M.dark, 0, 0.02, -0.94)
        ];
        const tm = new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff2020, emissiveIntensity: 0 });
        tm.userData.laNoShare = true;
        tallyMats.push(tm);
        const tally = laCyl(body, 0.055, 0.055, 0.06, tm, 0, 0.38, -0.25, 8);
        c.add(body); c.userData.body = body; c.userData.tally = tally;
        shootGroup.add(c);
        laSwapStudioProp(body, camParts, 'cinema-camera.glb', 'Body', null);
        return c;
      });
      // Portable clapperboard oriented toward Camera A on both north (dir=1) and south (dir=-1) backlot facades
      const slate = new THREE.Group(); slate.position.set(fx - 1.0 * dir, fy + 1.55, fz + 10.6 * dir); slate.rotation.y = baseYaw; slate.visible = false;
      const boardParts = [
        laBox(slate, 0.56, 0.42, 0.04, M.dark, 0, 0, 0),
        laBox(slate, 0.48, 0.26, 0.01, M.white, 0, -0.05, 0.025, { shadow: false })
      ];
      const clapArm = new THREE.Group(); clapArm.position.set(-0.28, 0.22, 0);
      const clapParts = [laBox(clapArm, 0.56, 0.09, 0.045, M.white, 0.28, 0.045, 0)];
      slate.add(clapArm); slate.userData.arm = clapArm;
      shootGroup.add(slate);
      laSwapStudioProp(slate, boardParts, 'clapperboard.glb', 'Board', null);
      laSwapStudioProp(clapArm, clapParts, 'clapperboard.glb', 'ClapArm', null);
      // Grounded director's chair (4 crossed legs + backrest + sign) & 3 crew members clear of chair and Camera B lens
      const canvasM = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.9 }); canvasM.userData.laNoShare = true;
      const dc = new THREE.Group(); dc.position.set(fx - 6.8 * dir, fy, fz + 13.8 * dir); dc.rotation.y = baseYaw;
      const dcParts = [
        laBox(dc, 0.9, 0.08, 0.8, canvasM, 0, 1.15, 0),
        laBox(dc, 0.9, 0.6, 0.06, canvasM, 0, 1.6, 0.4),
        ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => laBox(dc, 0.06, 1.2, 0.06, M.boardwalk, a * 0.4, 0.6, b * 0.35, { rx: b * 0.2 }))
      ];
      const dn = laSignPlane('DIRECTOR', 0.8, 0.22, { bg: '#1f2937', fg: '#f8fafc' }); dn.position.set(0, 1.62, 0.44); dc.add(dn);
      shootGroup.add(dc);
      laSwapStudioProp(dc, dcParts, 'directors-chair.glb', 'Body', null, m => { m.rotation.y = Math.PI; });
      const hasKenney = typeof laMakePerson === 'function' && typeof laCrowdSrc !== 'undefined' && laCrowdSrc && Array.isArray(laCrowdSrc.gltfs) && laCrowdSrc.gltfs.length > 0;
      // (who: the one with the slate, the operator behind camera A, the man at the boom, the director by the chair)
      const at = (x, z) => laShopToLocal(st, x, z), people = {}, boomAt = at(-5.2, -8.6);
      const crewSpecs = [
        ['slate', 1, 0x111827, fx - 5.4 * dir, fz + 13.8 * dir],
        ['camera', 3, 0x2563eb, fx - 2.2 * dir, fz + 14.6 * dir],
        ['boom', 10, 0x16a34a, boomAt.x - 0.33 * dir, boomAt.z],
        ['director', 5, 0x7c3aed, fx - 5.5 * dir, fz + 14.0 * dir]
      ];
      // (the slate's bearer: a spot before the lens, and one beside the set)
      const bearer = { slate, turn: 0, home: { ...at(-5.4, -6.2), yaw: baseYaw }, clap: { ...at(-1.0, -7.4), yaw: baseYaw }, at: (x, z) => ({ x, z }), who: () => ({ root: bearer.fig, person: bearer.person }) };
      const him = v => { const k = keloGroup.position; return v.set(k.x, k.y + 1.9, k.z); };
      crewSpecs.forEach(([who, charIdx, shirt, cx, cz]) => {
        let fig = null, crewP = null;
        if (hasKenney) {
          const p = crewP = laMakePerson(charIdx, 0.95);
          if (p && p.root) {
            if (p.walk) p.walk.weight = 0;
            if (p.idle) p.idle.weight = 1;
            if (p.mixer) p.mixer.update(0.1);
            fig = p.root;
          }
        }
        if (!fig) {
          fig = laCrewFigure(shirt);
          fig.traverse(o => { if (o.isMesh && o.material) o.material.userData.laNoShare = true; });
        }
        people[who] = { fig, person: crewP };
        if (who === 'slate') { bearer.fig = fig; bearer.person = crewP; }
        fig.position.set(cx, fy, cz);
        fig.rotation.y = who === 'boom' ? baseYaw + Math.PI : Math.atan2(fx - cx, (fz + 5.8 * dir) - cz);
        shootGroup.add(fig);
        // (they live while they are here, as the people of the streets do, and look at him)
        if (crewP && crewP.mixer) { Object.assign(crewP, { w: 0, idleOnly: true, fixed: true, out: true }); if (W.crowd && W.crowd.people) W.crowd.people.push(crewP); if (typeof keloGroup !== 'undefined' && keloGroup) laPersonLooks(crewP, him); }
      });
      // the boom: its pole in both his hands, the microphone over the picture
      const boom = new THREE.Group(), boomArm = new THREE.Group(); boom.position.set(boomAt.x, fy, boomAt.z); boom.rotation.y = baseYaw;
      boomArm.position.set(0, 2.45, 0); boomArm.rotation.set(-0.2, 0, 0, 'YXZ'); boom.add(boomArm); shootGroup.add(boom);
      laSwapStudioProp(boomArm, [laCyl(boomArm, 0.03, 0.035, 5.4, M.steel, 0, 1.0, -1.8, 8, { rx: 1.12 })], 'boom-mic.glb', 'Body', null);
      boomArm.userData.grips = { L: [0, 0.5, -0.34], R: [0, 0.285, 0.1] };
      if (people.boom.person) laPersonHolds(people.boom.person, boomArm);
      // (the operator goes with the back of camera A, both hands on it)
      const operator = () => {
        const c = cams[0], body = c.userData.body, b = backVec, q = people.camera;   // (its back is turned to where he stands)
        q.fig.position.x = c.position.x + b.x * LA_CREW_SPOT.camera; q.fig.position.z = c.position.z + b.z * LA_CREW_SPOT.camera; q.fig.rotation.y = Math.atan2(b.x, b.z) + Math.PI;
        body.userData.grips = { L: [-0.2, -0.12, 0.42], R: [0.2, -0.12, 0.42] };
        if (q.person && !q.person.holds) laPersonHolds(q.person, body);
      };
      const tick = (t, dt) => { if (set) laSetTick(set, dt); };
      if (set && W.ticks) W.ticks.push(tick);
      laSlateHold(bearer, bearer.home.x, bearer.home.z, baseYaw);
      W.group.add(shootGroup);
      laOnLayers(shootGroup);

      const camW = new THREE.Vector3(), lookAt = new THREE.Vector3(), backVec = new THREE.Vector3();
      const shot = (i, close) => {
        const c = cams[close ? 1 : 0];
        c.getWorldPosition(camW);
        const m = marks[i];
        lookAt.set(m.x + LA_ORIGIN.x, fy + 1.6, m.z + LA_ORIGIN.z);
        backVec.copy(camW).sub(lookAt).setY(0).normalize();
        laTrip.shot = { pos: camW.clone().addScaledVector(backVec, close ? 2.2 : 4.6).setY(fy + (close ? 2.8 : 4.2)), look: lookAt.clone() };
        // Unobstructed lens POV just ahead of the camera's matte box for Museum poster stills
        laTrip.stillShot = { pos: camW.clone().addScaledVector(backVec, -1.55).setY(fy + 2.22), look: new THREE.Vector3(lookAt.x, fy + 1.65, lookAt.z) };
        if (close) laFace(Math.atan2(camW.x - (m.x + LA_ORIGIN.x), camW.z - (m.z + LA_ORIGIN.z)));
        c.userData.body.lookAt(lookAt);
        c.userData.body.rotateY(Math.PI);
        if (!close) operator();
        boomArm.rotation.y = (st.marks[i].x + 5.2) * -0.07;
        laShotPast(shootGroup, laTrip.shot);
      };
      const setLights = on => {
        lightMat.emissiveIntensity = on ? 2.6 : 0;
        if (W && W.roomLight) {
          W.roomLight.position.set(fx, 7.5, fz + 9.5 * dir);
          W.roomLight.intensity = on ? (set && LA_SETS[role.set].fill || 70) : 0;
        }
      };
      const setRolling = on => {
        tallyMats.forEach(tm => { tm.emissiveIntensity = on ? 2.5 : 0; });
      };
      let takes = 0, still = null, result = null;
      const notes = ['"Cut! Great street energy. Let\'s go again!"', '"Cut! Natural timing. One more for safety."', '"Cut! That\'s a wrap on the backlot!"'];
      const heroBeat = Math.min(1, Math.max(0, role.beats.length - 1));
      const midZ = (bk.bl.z0 + bk.bl.z1) / 2;
      try {
        await laWalkLocal([{ x: fx, z: midZ, y: fy }, { x: fx, z: fz + 10.5 * dir, y: fy }]);
        for (let take = 1; take <= 3; take++) {
          const lines = { at: i => marks[i], yaw: baseYaw, beats: role.beats, floor: fy, via: i => laSetVia(st, set, i), take: (act, mark) => laSetTake(set, act, mark) };
          if (!await laPrepareTake(take, lines)) return null;
          takes = take;
          await laCaption('Director: "Quiet on the backlot — places!"', 2000);
          await laWalkLocal([...laSetVia(st, set, 0), marks[0]], 1.5);
          laFace(baseYaw);
          shot(0, false);
          await laCaption('Director: "Fill lights up!"', 1300);
          setLights(true);
          await laCaption('Director: "Camera rolling… sound speeding."', 1600);
          setRolling(true);
          slate.userData.arm.rotation.z = 0.52; await laSlateGo(bearer, 'clap');
          await laCaption(`Slate: "${role.title}" (Backlot), take ${take}.`, 900);
          slate.userData.arm.rotation.z = 0;
          await laCaption(`Slate: "${role.title}" (Backlot), take ${take}.  *clap*`, 850);
          laSlateGo(bearer, 'home');
          await laCaption('Director: "…and ACTION!"', 1200);
          for (let i = 0; i < role.beats.length; i++) {
            const b = role.beats[i];
            if (i > 0) { await laWalkLocal([...laSetVia(st, set, b.mark), marks[b.mark]], 1.6); laFace(baseYaw + (i === 1 ? (set ? 0 : 0.3) : -0.3)); }
            const put = await laSetTake(set, b.act, b.mark);
            const closeShot = (take === 3 && i === heroBeat) || (i === role.beats.length - 1 && take > 1);
            shot(b.mark, closeShot);
            if (put && put.face) put.face();
            indoorTrip.pose = put && put.pose || (() => keloAction(b.act));
            state.speechBubble = b.line;
            if (take === 3 && i === heroBeat && !still) {
              const till = put && put.pose ? 1900 : 260;   // (while it runs, not as he takes the thing up)
              await laWait(till);
              try { still = laFilmStill(null, laTrip.stillShot); } catch (e) { still = null; }
              await laCaption(`Kelo-1: "${b.line}"`, Math.max(800, 2800 + take * 200 - till));
            } else {
              await laCaption(`Kelo-1: "${b.line}"`, 2800 + take * 200);
            }
            indoorTrip.pose = null;
            if (put) await put();
            await laWait(300);
          }
          state.speechBubble = '';
          setRolling(false);
          await laCaption(`Director: ${notes[take - 1]}`, 2400);
          if (take === 3) {
            setLights(false);
            indoorTrip.pose = () => keloAction('celebrate');
            await laCaption('The backlot crew applauds. 👏', 2000);
            indoorTrip.pose = null;
          }
        }
        laTrip.shot = null;
        laTrip.stillShot = null;
        result = laRecordWrappedShoot(W, role, takes, still, 'Backlot Street Sets');
      } finally {
        laTrip.shot = null;
        laTrip.stillShot = null;
        setLights(false);
        setRolling(false);
        // (worn back to Costume & Make-up and taken off there; called off, it comes off with the trip)
        if (typeof laSetStageCostume === 'function' && laTrip.abort) laSetStageCostume(null);
        indoorTrip.pose = null;
        if (!laTrip.abort) {
          const backDoor = W && W.places && W.places.backlot ? W.places.backlot.door : null;
          const exitPts = [{ x: fx, z: midZ, y: fy }];
          if (backDoor && Math.hypot(backDoor.x - fx, backDoor.z - midZ) > 0.5) exitPts.push({ x: backDoor.x, z: backDoor.z, y: fy });
          try { await laWalkLocal(exitPts); } catch (e) {}
        }
        for (const q of Object.values(people)) { const i = q.person && W.crowd && W.crowd.people ? W.crowd.people.indexOf(q.person) : -1; if (i >= 0) W.crowd.people.splice(i, 1); }
        { const i = W.ticks ? W.ticks.indexOf(tick) : -1; if (i >= 0) W.ticks.splice(i, 1); }
        if (set) for (const n in set.userData.move) { set.userData.move[n].goal = set.userData.move[n].k = 0; set.userData.move[n].o.visible = true; }
        if (shootGroup.parent) shootGroup.parent.remove(shootGroup);
        laDisposeObject(shootGroup);
      }
      if (!laTrip.abort) await laGoTo('studioGate', W, { walkOnly: true });
      return result;
    }

// A small picture from the scene's camera (JPEG data URL, about 10 KB) for the poster
function laFilmStill(st, overrideShot) {
      const s = overrideShot || laTrip.stillShot || laTrip.shot;
      if (typeof renderer === 'undefined' || !renderer || !s) return null;
      if (typeof indoorTrip !== 'undefined' && indoorTrip && indoorTrip.active && typeof keloGroup !== 'undefined' && keloGroup) {
        keloGroup.position.set(indoorTrip.pos.x, indoorTrip.pos.y - (indoorTrip.crouch || 0), indoorTrip.pos.z);
        keloGroup.rotation.set(0, indoorTrip.rotY, 0);
        if (typeof indoorTrip.pose === 'function') {
          try { indoorTrip.pose((typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001); } catch (e) {}
        }
      }
      if (typeof scene !== 'undefined' && scene && typeof scene.updateMatrixWorld === 'function') scene.updateMatrixWorld(true);
      const W2 = 256, H2 = 144, cam = new THREE.PerspectiveCamera(s.fov || 42, W2 / H2, 0.1, 400);
      cam.layers.set(LA_LAYER);
      cam.position.copy(s.pos);
      cam.lookAt(s.look);
      const rt = new THREE.WebGLRenderTarget(W2, H2);
      const prev = renderer.getRenderTarget();
      renderer.setRenderTarget(rt);
      renderer.render(scene, cam);
      const px = new Uint8Array(W2 * H2 * 4);
      renderer.readRenderTargetPixels(rt, 0, 0, W2, H2, px);
      renderer.setRenderTarget(prev);
      rt.dispose();
      const c = document.createElement('canvas'); c.width = W2; c.height = H2;
      const ctx = c.getContext('2d'), img = ctx.createImageData(W2, H2);
      for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
        const s = ((H2 - 1 - y) * W2 + x) * 4, d = (y * W2 + x) * 4;
        // (linear to sRGB-ish, so it isn't dark)
        for (let k = 0; k < 3; k++) img.data[d + k] = Math.min(255, Math.pow(px[s + k] / 255, 1 / 2.2) * 255);
        img.data[d + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      return c.toDataURL('image/jpeg', 0.72);
    }

// --- The poster in his Museum ----------------------------------------------------------------------------------
function laAddPoster(rec, role) {
      const m = { wallId: 'la-poster-' + rec.id + '-' + rec.at, id: 'la-poster-' + rec.at, roleAt: rec.at, kind: 'laPoster', title: rec.title, text: rec.title, genre: rec.genre, at: rec.at, still: rec.still || null, colors: role.poster, seed: 'la-' + rec.at };
      state.murals = [m, ...(state.murals || [])];
      try { if (typeof renderMuseum3D === 'function') renderMuseum3D(); } catch (e) {}
    }
function laPosterCanvas(m, cb) {
      const c = document.createElement('canvas'); c.width = 384; c.height = 256;
      const x = c.getContext('2d'), [bg, fg] = m.colors || ['#111827', '#f59e0b'];
      const draw = img => {
        x.fillStyle = bg; x.fillRect(0, 0, 384, 256);
        if (img) { x.drawImage(img, 16, 16, 352, 198); x.strokeStyle = fg; x.lineWidth = 3; x.strokeRect(16, 16, 352, 198); }
        else { x.fillStyle = fg; x.globalAlpha = 0.25; x.beginPath(); x.arc(192, 110, 70, 0, Math.PI * 2); x.fill(); x.globalAlpha = 1; }
        // the play button (press the poster to play the scene)
        x.fillStyle = 'rgba(0,0,0,0.55)'; x.beginPath(); x.arc(192, 115, 28, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(182, 99); x.lineTo(208, 115); x.lineTo(182, 131); x.closePath(); x.fill();
        x.fillStyle = fg; x.font = 'bold 26px Georgia, serif'; x.textAlign = 'center'; x.fillText(m.title, 192, 240, 360);
        x.font = '600 12px Inter, Arial, sans-serif'; x.fillStyle = '#f8fafc'; x.fillText(`${(m.genre || '').toUpperCase()} · STARRING KELO-1`, 192, 30, 340);
        if (cb) cb(c);
      };
      if (m.still) { const im = new Image(); im.onload = () => draw(im); im.onerror = () => draw(null); im.src = m.still; draw(null); }
      else draw(null);
      return c;
    }
// The Museum hangs a poster in a gold frame; with the expansion off the posters are not shown
if (typeof buildMuseumFrame === 'function') {
  const laOrigFrame = buildMuseumFrame;
  buildMuseumFrame = function (m) {
      if (!m || m.kind !== 'laPoster') return laOrigFrame.apply(this, arguments);
      const frame = new THREE.Group();
      const border = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.2, 0.06), new THREE.MeshStandardMaterial({ color: 0xb8860b, metalness: 0.6, roughness: 0.35 }));
      // (laPosterCanvas calls back at once for the first draw: tex is not made yet then)
      let tex = null;
      tex = new THREE.CanvasTexture(laPosterCanvas(m, () => { if (tex) tex.needsUpdate = true; }));
      const canvas = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.0), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
      canvas.position.z = 0.035;
      frame.add(border, canvas);
      frame.userData.muralSeed = m.seed;
      frame.userData.laPosterAt = border.userData.laPosterAt = canvas.userData.laPosterAt = m.roleAt || m.at;
      return frame;
    };
}
if (typeof allMuseumPaintings === 'function') {
  const laOrigPaintings = allMuseumPaintings;
  allMuseumPaintings = function () {
      const list = laOrigPaintings.apply(this, arguments);
      return laUnlocked() ? list : list.filter(m => !(m && m.kind === 'laPoster'));
    };
}

// --- Kelo-1's earned Hollywood Walk of Fame Star (Rank 4: Award-Nominated Star) ---------------------------
// Real size: 0.9 m x 0.9 m (laM(0.9) = 1.44 u), matching the real Hollywood Walk of Fame stars in lacity.js.
// Recessed on row 0.48 of W.walkOfFame in front of Star Lane Souvenirs (clear of generic rows 0.66/0.84).
function laKeloStarTexture() {
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      const g = c.getContext('2d');
      // Charcoal terrazzo tile with brass perimeter trim
      g.fillStyle = '#2d262b'; g.fillRect(0, 0, 256, 256);
      g.strokeStyle = '#d4af37'; g.lineWidth = 10; g.strokeRect(8, 8, 240, 240);
      g.strokeStyle = '#f3d778'; g.lineWidth = 2; g.strokeRect(18, 18, 220, 220);
      // Coral-pink five-pointed star outlined in brass
      g.fillStyle = '#e58e9b';
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 44 : 104, a = -Math.PI / 2 + i * Math.PI / 5;
        g.lineTo(128 + Math.cos(a) * r, 124 + Math.sin(a) * r);
      }
      g.closePath(); g.fill();
      g.strokeStyle = '#d4af37'; g.lineWidth = 6; g.stroke();
      // Engraved brass name + classic motion-picture camera emblem
      g.fillStyle = '#fef3c7';
      g.font = 'bold 28px Georgia, serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('KELO-1', 128, 122);
      g.fillStyle = '#d4af37';
      g.fillRect(114, 146, 22, 14);
      g.beginPath(); g.moveTo(136, 153); g.lineTo(146, 147); g.lineTo(146, 159); g.closePath(); g.fill();
      g.beginPath(); g.arc(120, 142, 5, 0, Math.PI * 2); g.arc(130, 142, 5, 0, Math.PI * 2); g.fill();
      const t = new THREE.CanvasTexture(c);
      t.anisotropy = 4;
      return t;
    }

function laBuildWalkOfFameStar(W) {
      if (!W || !W.walkOfFame || !W.group) return null;
      const hb = W.walkOfFame;
      const U = typeof LA_U === 'number' ? LA_U : 1.6;
      const size = 0.9 * U;
      const starX = typeof laSheet === 'function' ? laSheet(1460, 0).x : (hb.x0 + hb.x1) * 0.72;
      const starZ = hb.z0 + (hb.z1 - hb.z0) * 0.48;
      const grp = new THREE.Group();
      grp.name = 'la-kelo-walk-of-fame-star';
      grp.position.set(starX, LA_CURB + 0.008, starZ);
      grp.userData.laKeep = true;
      const frameMat = new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.28, metalness: 0.78 });
      frameMat.userData.laNoShare = true;
      const border = new THREE.Mesh(new THREE.BoxGeometry(size + 0.08, 0.014, size + 0.08), frameMat);
      border.position.y = -0.004;
      border.receiveShadow = true;
      const tex = laKeloStarTexture();
      const topMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.32, metalness: 0.25, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      topMat.userData.laNoShare = true;
      const plaque = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), topMat);
      plaque.position.y = 0.005;
      plaque.receiveShadow = true;
      grp.add(border, plaque);
      const earned = Boolean(laCareerState().walkOfFameAt);
      grp.visible = earned;
      laOnLayers(grp);
      W.group.add(grp);
      W.studio = W.studio || {};
      W.studio.walkOfFameStar = grp;
      const starDoor = { x: starX, z: starZ + 1.4 * U, y: LA_CURB };
      W.studio.walkOfFameSpot = { x: starX, z: starZ, door: starDoor };
      if (earned) laPlace(W, 'keloStar', "Kelo-1's Walk of Fame Star", starDoor);
      return grp;
    }

function laUpdateWalkOfFameStar(W = typeof laWorld !== 'undefined' ? laWorld : null) {
      if (!W || !W.studio || !W.studio.walkOfFameStar) return false;
      const earned = Boolean(laCareerState().walkOfFameAt);
      W.studio.walkOfFameStar.visible = earned;
      if (earned && (!W.places || !W.places.keloStar) && W.studio.walkOfFameSpot && W.studio.walkOfFameSpot.door && typeof laPlace === 'function') {
        laPlace(W, 'keloStar', "Kelo-1's Walk of Fame Star", W.studio.walkOfFameSpot.door);
      }
      return earned;
    }

async function laVisitWalkOfFame(W, isUnveiling = false) {
      if (!W) return false;
      laUpdateWalkOfFameStar(W);
      if (!laCareerState().walkOfFameAt || !W.places || !W.places.keloStar) return false;
      if (!(await laGoTo('keloStar', W))) return false;
      laFace(Math.PI);
      state.moodTitle = isUnveiling ? 'Unveiling my Hollywood Walk of Fame star!' : 'Visiting my Walk of Fame star';
      try {
        indoorTrip.pose = () => keloAction('inspect');
        await laCaption(isUnveiling
          ? 'Hollywood Boulevard: Kelo-1\'s brass star is unveiled on the Walk of Fame! ★'
          : 'Hollywood Boulevard: Kelo-1 checks on his brass star on the Walk of Fame.', 3200);
        indoorTrip.pose = () => keloAction('celebrate');
        state.speechBubble = isUnveiling
          ? 'My name on the Hollywood Walk of Fame! From a lakeside workshop to Hollywood Boulevard!'
          : 'Still shining bright on Hollywood Boulevard!';
        await laWait(2400);
      } finally {
        indoorTrip.pose = null;
        state.speechBubble = '';
      }
      if (isUnveiling && Array.isArray(state.diaryEntries)) {
        state.diaryEntries.unshift({
          time: 'In LA', location: 'Hollywood Walk of Fame, Los Angeles', mood: '★ Star unveiled',
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, I earned my own star on the Hollywood Walk of Fame! After ${laCareerState().credits} film credits across ${laCareerState().distinctIds.length} roles, I walked down Hollywood Boulevard to see "KELO-1" set in terrazzo and brass in front of Star Lane.`
        });
        if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      }
      return true;
    }

LA_BUILDERS.push(function* laStudio(W) {
      yield* laBuildStudioNorth(W);
      yield true;
      yield* laBuildStudioSouth(W);
      yield;
      laBuildWalkOfFameStar(W);
      if (!LA_ACTIVITIES.some(a => a.key === 'studio:act')) LA_ACTIVITIES.push({
        key: 'studio:act', place: 'casting',
        // more likely while Kelo is still climbing the acting career ranks or has unplayed roles
        weight: () => {
          const C = laCareerState();
          return (C.rank < LA_ACTING_RANKS.length - 1 || C.distinctIds.length < LA_ROLES.length) ? 1.6 : 0.6;
        },
        async run(W2) {
          // False means travel failed. A callback (null) is a real audition visit.
          const role = await laAudition(W2);
          if (!role) return role !== false;
          // (the costume and make-up come off however the day ends: shot, or the trip called off on the way)
          let result = null;
          try {
            // (called home before the shoot: the part waits for another day)
            const called = () => typeof laCalledHome === 'function' && laCalledHome();
            if (called() || !(await laMakeup(W2, role)) || called()) return false;
            result = await laShoot(W2, role);
            if (!laTrip.abort) await laCostumeReturn(W2);
          } finally {
            // (a day called off: what he had on is left at Costume & Make-up, back on its table)
            ((W2.studio && W2.studio.costume && W2.studio.costume.pieces) || []).forEach(p => { if (p.on) { p.on = false; if (p.holder) p.holder.visible = true; } });
            laMakeupReset(W2);
            if (typeof laSetStageCostume === 'function') laSetStageCostume(null);
          }
          if (!laTrip.abort && result && result.prog && result.prog.earnedStar) {
            await laVisitWalkOfFame(W2, true);
          }
          return Boolean(result);
        }
      });
      if (!LA_ACTIVITIES.some(a => a.key === 'studio:star')) LA_ACTIVITIES.push({
        key: 'studio:star', place: 'keloStar',
        weight: W2 => (laCareerState().walkOfFameAt > 0 && W2 && W2.places && W2.places.keloStar ? 0.45 : 0),
        async run(W2) { await laVisitWalkOfFame(W2, false); }
      });
    });
