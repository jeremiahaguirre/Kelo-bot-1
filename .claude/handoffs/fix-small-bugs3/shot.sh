#!/bin/bash
curl -s -m 20 localhost:$1/run --data-binary 'window.__nodraw=false' >/dev/null
curl -s -m 60 "localhost:$1/shot?out=${S:-/tmp/kelo}/p/$2.jpg&eye=$3&at=$4&fov=${5:-50}&wait=${6:-1200}"
curl -s -m 20 localhost:$1/run --data-binary 'window.__nodraw=true' >/dev/null
