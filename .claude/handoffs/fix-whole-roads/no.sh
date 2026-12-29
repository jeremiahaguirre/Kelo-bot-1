#!/bin/bash
# no.sh run [from] [to]: its notes only (no T lines), short
awk -v a=${2:-0} -v b=${3:-9999} '$1+0>=a && $1+0<=b' $(dirname $0)/../o/$1.txt | grep -avE '^[0-9.]+ T |artic-route-none|manoeuvre-planning|^[0-9.]+ s ' | cut -c1-${W:-230}
