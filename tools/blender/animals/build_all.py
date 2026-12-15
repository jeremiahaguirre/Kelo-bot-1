# Kelo-1 — tools/blender/animals/build_all.py
# Generates all 11 sculpted CC0 animal GLBs into assets/models/animals/ (or custom argv dir).
# Run: blender -b --python tools/blender/animals/build_all.py
import os, sys
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.path.insert(0, os.path.join(here, 'models'))

import companions
import farm_livestock
import wildlife_deer
import wildlife_birds

if __name__ == '__main__':
    companions.build_dog()
    companions.build_cat()
    farm_livestock.build_all_farm()
    wildlife_deer.build_mule_deer()
    wildlife_birds.build_all_birds()
