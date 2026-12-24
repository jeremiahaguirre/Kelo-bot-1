#!/bin/bash
cd /tmp/claude-0/s/379164612281/scratchpad; for f in "$@"; do python3 t/res.py $f | grep -v "list |\|list [0-9]\|prepare" | sed 's/"While you were.*//; s/A low-loader: a heavy-haul tractor unit with a detachable-gooseneck lowboy trailer/LL/g' | cut -c1-${W:-420}; done
