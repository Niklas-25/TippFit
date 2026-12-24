#!/bin/sh
# Usage: run.sh /path/to/blender [group ...]   Runs the groups in parallel.
blender=$1; shift
here=$(cd "$(dirname "$0")" && pwd)
out=$(mktemp -d)
[ $# -eq 0 ] && set -- reference energy shapes aberrations flares addon
for group in "$@"; do
    "$blender" -b --factory-startup -t 1 -P "$here/suite.py" -- "$group" >"$out/$group" 2>&1 &
done
wait
status=0
for group in "$@"; do
    grep -E "^(PASS|FAIL|RESULT)" "$out/$group" || { echo "CRASH $group"; tail -20 "$out/$group"; }
    # Errors that Blender only prints.
    grep -iE "dependency cycle|Traceback|ERROR.*osl|Error in PyDriver" "$out/$group" && status=1
    grep -q "failed=0" "$out/$group" || status=1
done
rm -r "$out"
exit $status
