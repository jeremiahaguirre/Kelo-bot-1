#!/bin/bash
# bs.sh name: the working tree built as site <name>
cd /home/user/Kelo-bot-1 && npm run build:site 2>&1 | tail -1 && rm -rf /tmp/claude-0/s/762956306477/scratchpad/b/$1 && cp -r _site /tmp/claude-0/s/762956306477/scratchpad/b/$1
