# Step (b): a forklift and charger of the big hangar's own (2026-12-08)

Live run on the repo checkout, `northrun.js`, log `log.txt`. There were two QA shortcuts, both written in the log:
- the wallet was topped up with a credit marked "QA test setup", because a fresh world has no $21,500;
- the 4 world-hour delivery wait was skipped (its time set to now).

Everything else ran by itself.

## Steps

1. **Order:** `forkliftNorthOrder()`.
   - The wallet went from $25,000 to $3,500, with a ledger row of −21,500: "A used electric forklift and charger for the big hangar (Okanagan Lift Truck Sales)".
   - Order recorded, delivery in 4 world hours.
   - He says what he bought and that it was paid from his earnings.
   - Without the money he places no order, and says he is saving up (unit test).
2. **Mail:** the seller's parcel "An electric forklift for the big hangar" (vehicle) reached the Post Office, marked "Paid in full from Kelo-1's wallet ($21,500)".
3. **Pickup:** he picked it up when he chose to (after about 15 minutes of his own day). It then counted among his things next to the shop's forklift.
4. **Set-up:**
   - He walked to the big hangar and put the charger up on the back wall by parking 3.
   - It is parked in its own charging box, facing east so he gets on from the open floor, and plugged in.
   - Diary line written. Picture: `big-hangar-forklift-2-at-its-charger.png`.
5. **Job (once he was free):** the engine-parts pallet from parking 4 to beside the plane build in bay 3, then back to the charger.
   - 7 legs.
   - 41 s of driving, 0.21% of the battery.
   - **753 drawn-frame poses**, checked against the world's obstacles and the big hangar's floor: **0 hits**; 235 of them with the pallet on the forks.
   - It ended in its box.
   - Picture: `big-hangar-forklift-2-carrying.png`, taken during a look-only hold.
6. **The shop's forklift stayed in the shop:** at (50.825, −17.85) before and after. 0 page errors.

## Rules (tests/forklift-hangar.test.js)

- One shop forklift and one big-hangar forklift, each at its own charger; a third is not registered.
- Paid once only: there is no second order.
- Mailed only when its time comes, and only once.

**Build loop:** for a part in bay 3 or 4 it uses the big hangar's forklift once that is set up. Before then, it buys one when it can afford it, and the shop's forklift takes the haul road (step a).
