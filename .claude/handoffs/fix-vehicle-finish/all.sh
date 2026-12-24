S=/tmp/claude-0/s/219113854769/scratchpad; L=$1; O=$S/o/cabs-$L; SITE=${2:-$S/site1}
G1="A 180 hp row-crop tractor with 3-point hitch and PTO;A 450 hp four-wheel-drive articulated tractor;A 55 hp compact utility tractor with front loader and 3-point hitch;A combine harvester, class 7 (rotary);A tandem-axle grain truck with a 20 ft box and roll tarp"
G2="Dump Truck;Concrete Mixer Truck;Excavator;A crawler bulldozer with a six-way blade;Motor Grader;Forklift"
G3="Asphalt Paver;A single-drum vibratory soil compactor;A tandem vibratory asphalt roller;Helicopter;A heavy-haul tractor unit with a low-loader trailer;Snowmobile"
[ $L = fast ] && G1="$G1;Pickup Truck" && G3="$G3;A heavy wrecker tow truck"
for g in "$G1" "$G2" "$G3"; do node $S/cabs.cjs $SITE $O $L "$g" & done; wait; echo ALLDONE
