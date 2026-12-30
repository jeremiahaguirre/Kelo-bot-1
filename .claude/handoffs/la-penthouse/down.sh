#!/bin/bash
S=${TMPDIR:-/tmp}; for p in $*; do kill -9 -- -$(cat $S/p$p) 2>/dev/null; done; true
