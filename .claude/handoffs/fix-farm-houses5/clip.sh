# S=<scratch with farm.json> clip.sh <scene> [every ms]: one scene of house.mp4 (clip.sh join puts them together); W, HH, LEVEL as film.sh
E=${2:-41.6667}; C="\"every\":$E,\"start\":[0,6.3],\"noboots\":1,\"fov\":44,\"jobS\":9"; D=$(dirname "$0"); O=$S/c_$1
case $1 in
1come) A="{\"act\":\"come\",$C,\"from\":\"Coming\",\"to\":\"Finished\",\"segs\":[[\"Coming\",0,4.6],[\"Taking the leather\",0.5,5],[\"Taking his muddy\",0.8,3.6],[\"Washing\",1.2,3.4]],\"cams\":[[\"Coming\",[-3.6,1.7,10.4],[-0.2,1.0,5.6]],[\"Taking the leather\",[-0.55,1.45,2.9],[1.05,0.9,4.35]],[\"Taking his muddy\",[-1.2,1.15,2.7],[0.9,0.5,2.85]],[\"Washing\",[-0.3,1.5,2.75],[1.1,0.95,3.8]]]}";;
2meal) A="{\"act\":\"meal\",$C,\"from\":\"Fetching\",\"to\":\"Pulling\",\"segs\":[[\"Cooking\",0,5.5],[\"Eating\",0,8]],\"cams\":[[\"\",[-3.9,1.45,1.5],[-5.55,0.95,0.1]],[\"Eating\",[-5.2,1.35,1.75],[-3.4,0.8,2.95]]]}";;
3desk) A="{\"act\":\"desk\",$C,\"from\":\"Writing\",\"to\":\"Pulling\",\"segs\":[[\"Writing\",1,4.5]],\"cams\":[[\"\",[0.45,1.5,-2.75],[-0.7,0.8,-4.05]]]}";;
4rest) A="{\"act\":\"rest\",$C,\"from\":\"Taking a\",\"to\":\"Pulling\",\"segs\":[[\"Taking a\",0,2],[\"Reading\",0,5.5]],\"cams\":[[\"\",[3.7,1.35,4.3],[2.1,0.95,3.3]],[\"Reading\",[2.9,1.3,3.4],[5.4,0.75,2.4]]]}";;
5shower) A="{\"act\":\"shower\",$C,\"from\":\"Closing\",\"to\":\"Pulling\",\"segs\":[[\"Closing\",0,4.7],[\"Having\",0.3,4.5],[\"Drying\",0.3,2.2]],\"cams\":[[\"\",[-3.75,1.45,-2.9],[-5.6,0.98,-3.85]],[\"Drying\",[-4.0,1.4,-3.0],[-5.9,0.95,-1.9]]]}";;
6bed) A="{\"act\":\"bed\",$C,\"hour\":22.5,\"from\":\"Staying\",\"tail\":7,\"lie\":7,\"cams\":[[\"\",[5.7,1.45,-1.9],[4.05,0.7,-3.7]]]}";;
join) ls $S/c_[1-6]*.mp4 | sed "s/^/file '/;s/$/'/" > $S/list; ffmpeg -v error -y -f concat -safe 0 -i $S/list -c copy $D/house.mp4; ffprobe -v error -show_entries format=duration,size -of csv $D/house.mp4; exit;;
esac
rm -f $O.mp4; bash $D/film.sh $O "$A" | grep -v "draw ms\|^\["; [ -n "$2" ] || ffmpeg -v error -y -framerate 24 -i "$O/%05d.jpg" -c:v libx264 -pix_fmt yuv420p -crf 20 -preset medium $O.mp4
