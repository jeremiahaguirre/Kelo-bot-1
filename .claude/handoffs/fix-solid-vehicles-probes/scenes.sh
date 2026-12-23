# the scenes of Jeremiah's remark, one after another: sh scenes.sh <site> <outdir>
cd /home/user/Kelo-bot-1; P=.claude/handoffs/fix-solid-vehicles-probes; mkdir -p $2
ARG='{"put":[["A dump truck",68.5,-20,1.57],["A motor grader with a 14 ft moldboard",66,-60,1.57]],"trips":[["A pickup truck",[72,-100]]]}' node $P/scene.cjs $1 $2/meet 2500 120 > $2/meet.txt 2>&1 &
ARG='{"put":[["A tandem vibratory asphalt roller",36,1,0]],"trips":[["A pickup truck",[60,-34],[21,0]]]}' node $P/scene.cjs $1 $2/mouth 3000 160 > $2/mouth.txt 2>&1 &
wait
ARG='{"trips":[["A pickup truck",[62,2],[72,-14],[62,2]]]}' node $P/scene.cjs $1 $2/shop 2500 140 > $2/shop.txt 2>&1 &
ARG='{"put":[["A concrete mixer truck",32,3.8,3.14159]],"trips":[["A pickup truck",[60,-20]],["A concrete mixer truck",[60,-20]]]}' node $P/scene.cjs $1 $2/lane 3000 200 > $2/lane.txt 2>&1 &
wait
