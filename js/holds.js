// Kelo-bot-1 — js/holds.js
// Loaded last in the main bundle, after every wrapper of these is in place. Every activity that sets a busy flag (isBusy,
// isPracticing, isBuilding, isCollectingMail), by its file: each is held while it runs (js/agent.js keloHeldRun), so the busy
// watchdog never takes its flags for stale while he stands at it, however long that is. tests/busy-holds.test.js fails for one
// that sets a flag and is not here. (Los Angeles has a hold of its own: laTrip)
const KELO_ACTIVITIES = {
  'additive.js': 'printerErrandInWorkshop setUpPrinter',
  'agent.js': 'decideNextAction synthesizeUnboundedExperience visitLookSpot',
  'assembly.js': 'buildNextSubAssembly clearAirfield flyBuiltAirplane learnToFly researchBuild runBuildTests',
  'chores.js': 'choreBringHome mowTheLawn',
  'companions.js': 'chatWithCompanion dropPetTreat petCompanion playFetch',
  'conversation.js': 'walkToNetNodeAndLookUp',
  'cratepad.js': 'poCrateCarryByHand',
  'disposal.js': 'disposeItem',
  'emptypallets.js': 'flEmptyBack',
  'electronicscrate.js': 'lineBringIn',
  'escooter.js': 'scooterPushHome',
  'farm.js': 'farmHaulSale farmRunPlan farmRunSeason',
  'farm2.js': 'farm2Locked farm2RunPlan',
  'farm2year.js': 'farm2Learn',
  'farmhaul.js': 'farmHaulSupplies farmHaulSuppliesTick',
  'forklift.js': 'forkliftBringHome forkliftFetchPoCrate forkliftMovePallet forkliftNorthSetUp',
  'fueldepot.js': 'fuelDepotRefuel',
  'goaltemplates.js': 'goalWalkAndNote',
  'groundwork.js': 'researchJob',
  'heavygoods.js': 'heavyHome',
  'hobbies.js': 'practiceHobby',
  'itemuse.js': 'eatStoredFood useItemFor warmUpByFire',
  'jobtools.js': 'jobKeptDown handsLeftGo',
  'knowhow.js': 'learnToUse refuelWith stargaze',
  'lawallet.js': 'tradeCounterVisit',
  'liftpallets.js': 'liftPalletTrip liftPartsTrip',
  'loadingbays.js': 'loadingBayRun trolleyBringHome trolleyUnpack',
  'lowloader.js': 'llCarryRun',
  'machines.js': 'researchMachine runMachineJob wsCollectCycle',
  'maintenance.js': 'runMachineJob',
  'materials.js': 'straightenAtBench',
  'mining.js': 'digAt',
  'needs.js': 'drinkFromLake eatSomething goToSleep',
  'netnode.js': 'browseInternet',
  'orders.js': 'vorderDeliverAndFulfil',
  'paintstudio.js': 'paintPicture researchMedium',
  'pastimes.js': 'cookAMeal goFishing goSwimming learnConstellation playSomeMusic sitByCampfire',
  'photobrowse.js': 'photoBrowse',
  'planehaul.js': 'planeHaul planeMove',
  'planetrip.js': 'planeWingFit planeWingOff',
  'plantcare.js': 'feedPlants noticeWiltingPlant waterPlants',
  'plants.js': 'noticeNewPlaces paveWithOwnAsphalt runAsphaltPlant runBatchPlant servicePlant',
  'postoffice.js': 'pickUpMail',
  'printer.js': 'collectPrint printSomething setUpPrinter',
  'projects.js': 'buildMegaStage buildProject startProject',
  'pushtools.js': 'pushToolsHome',
  'quarry.js': 'quarryRunPlan quarryRunShift',
  'reading.js': 'readABook',
  'readydeeds.js': 'doReadyDeed takeItEasy',
  'roadworks.js': 'rwRunTask',
  'seasons.js': 'researchSnowTravel',
  'shopkeeping.js': 'listForSale',
  'coderequests.js': 'wishWriteAt',
  'shopmaker.js': 'arrangeFlowersIn cookFoodOrder makerCastRun makerIdeaFromInternet makerWeldRun sitOnMadeSeat storeThingsInMade',
  'skills.js': 'practiseSkill',
  'snowgear.js': 'gearBringHome',
  'snowwork.js': 'clearTheSnow',
  'solarwork.js': 'cleanTheSolarPanels solarBegin',
  'storehouse.js': 'putAwayItems',
  'takeout.js': 'takeOutOfMuseum takeOutToUse',
  'trips.js': 'researchTransport takeTrip planTripSlow tripBogDown',
  'upgrades.js': 'buildPlannedUpgrade codeAnUpgrade runRoutineStep runUpgradeRoutine',
  'vehicles.js': 'boatRowAshore goBoating returnVehicleHome wadeIntoLake',
  'weather.js': 'buildSnowmanActivity firstLookAtIce reactToRain researchIce summerCampfireStory testTheIce walkOnIce',
  'wildlife.js': 'studyWildlife',
  'wind.js': 'flyBalloon repairBalloon',
  'woodshop.js': 'buildProject',
  'workshop.js': 'runWeldJob'
};
// Seeing to something on his way (his snowshoes, js/snowgear.js; the farm's gate, js/farmland.js): he walks to and fro on his
// own account and goes on afterwards. Whoever waits for him to arrive waits for that too, and sets no target meanwhile: the
// trip to the train and the gate each set theirs, and he went to and fro at the gate for 90 s
function keloSeeingTo() {
      return Boolean((typeof snowGearBusy === 'function' && snowGearBusy()) || (typeof farmGateRt !== 'undefined' && farmGateRt.busy) || (typeof wayWaiting === 'function' && (wayWaiting() || (typeof wayMover !== 'undefined' && Boolean(wayMover)))));
    }
// A drive or flight is under way from its first step, the round before a flight and the walk to the door included, not only
// once the drive itself runs (vehDriveRunning): a fill-up or a look-up began in that round and took his target (BUG-306)
var keloDrivesUnderWay = 0;
function keloDriveHeld(fn) {
      return async function (...a) {
        keloDrivesUnderWay++;
        try { return await fn.apply(this, a); } finally { keloDrivesUnderWay--; }
      };
    }
if (typeof driveVehicle === 'function') driveVehicle = keloDriveHeld(driveVehicle);
if (typeof flyPlaneCircuit === 'function') flyPlaneCircuit = keloDriveHeld(flyPlaneCircuit);
(function keloHoldActivities() {
      const G = globalThis;
      new Set(Object.values(KELO_ACTIVITIES).join(' ').split(' ')).forEach(n => { if (typeof G[n] === 'function') G[n] = keloHeldRun(n, G[n]); });
    })();
