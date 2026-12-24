#!/bin/bash
# bld.sh name : build the site to b/name
cd /home/user/Kelo-bot-1; KELO_SITE_DIR=/tmp/claude-0/s/270393804225/scratchpad/b/$1 npm run build:site 2>&1 | grep -iE "error|fail" | head -5
