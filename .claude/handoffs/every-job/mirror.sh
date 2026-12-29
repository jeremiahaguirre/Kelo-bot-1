# a build of the working tree in a folder of its own, so that a running check keeps its site: sh mirror.sh <dir>  ->  <dir>/_site
set -e; rm -rf "$1"; mkdir -p "$1"; tar cf - --exclude=./.git --exclude=./node_modules --exclude=./_site --exclude=./www . | tar xf - -C "$1"; ln -sfn "$PWD/node_modules" "$1/node_modules"; cd "$1" && node scripts/build-site.mjs 2>&1 | tail -1
