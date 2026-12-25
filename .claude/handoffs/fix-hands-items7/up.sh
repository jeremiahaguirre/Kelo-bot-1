#!/bin/bash
# up.sh label [level] (env HOUR DAY LA SITE)
L=$1; touch /tmp/q/$L.stop; sleep 1; rm -f /tmp/q/$L.[0-9]* /tmp/q/$L.stop /tmp/q/$L.ready; nohup node $(dirname $0)/live.cjs ${SITE:-/home/user/Kelo-bot-1/_site} $L ${2:-high} >/tmp/q/$L.log 2>&1 &
