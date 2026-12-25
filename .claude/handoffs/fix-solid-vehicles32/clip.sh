# clip.sh picsdir out.mp4 : joins the scenes' pictures (doors.cjs, every 66: 15 a second, true speed), each cut from its first to its last useful picture
cd "$1"; rm -f list.txt; put() { for i in $(seq $2 $3); do f=$(printf %s/%04d.jpg $1 $i); [ -f $f ] && echo "file '$PWD/$f'" >> list.txt; done; }
for s in ${CUTS:-combine:8:120 dozer:8:135 grader:8:170 roller:8:115 excavator:0:75 lift:0:90}; do IFS=: read a b c <<< "$s"; put $a $b $c; done
ffmpeg -y -loglevel error -r 15 -f concat -safe 0 -i list.txt -c:v libx264 -crf 26 -pix_fmt yuv420p -movflags +faststart "$2"; wc -l < list.txt; ls -la "$2" | awk '{print $5}'
