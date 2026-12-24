# film.sh name "vehicle" site skin
S=/tmp/claude-0/s/019887288051/scratchpad; cd $S/t; export NODE_PATH=$(npm root -g); node film.cjs ../b/$3 $S/f-$1 "$2" $4 2>&1 | tr '\n' ' ' | cut -c1-600; echo
python3 - <<P
from PIL import Image
import os
W=Image.new('RGB',(1600,240))
for i in range(5):
    f='$S/f-$1-f%d.jpg'%(i+1)
    if os.path.exists(f): W.paste(Image.open(f).resize((320,240)),(i*320,0))
W.save('$S/film-$1.jpg',quality=82)
P
