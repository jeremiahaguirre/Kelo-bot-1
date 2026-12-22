# shot.sh ids views w out [real]
curl -s --max-time 110 "localhost:${P:-9112}/shot?ids=$1&views=$2&w=$3&out=/tmp/claude-0/s/096143892404/scratchpad/$4&real=${5:-0}"
