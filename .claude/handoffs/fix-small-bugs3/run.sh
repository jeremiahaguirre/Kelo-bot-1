#!/bin/bash
# run.sh port code
curl -s -m ${3:-100} localhost:$1/run --data-binary "$2"
