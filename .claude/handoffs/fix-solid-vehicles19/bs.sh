#!/bin/bash
# bs.sh name : build the site here and keep it as b/name
cd /home/user/Kelo-bot-1 && npm run build:site 2>&1 | tail -1 && rm -rf /tmp/claude-0/s/503790009883/scratchpad/b/$1 && cp -r _site /tmp/claude-0/s/503790009883/scratchpad/b/$1
