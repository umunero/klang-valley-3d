# suite.sh <project folder> <folder for the logs>: all tests in three parts at once, and the build. Prints only what is wrong and the numbers.
cd "$1" || exit 1
L="$2"; mkdir -p "$L"
for k in 0 1 2; do node --test $(ls tests/*.test.js | awk "NR%3==$k" | tr '\n' ' ') > "$L/suite-$k.log" 2>&1 & done
npm run build > "$L/build.log" 2>&1 &
wait
grep -h "^✖\|^not ok\|Error \[" "$L"/suite-?.log | sort | uniq -c | head -40
grep -hE "^(ℹ|#) (pass|fail) " "$L"/suite-?.log | awk '{n[$2]+=$3} END {for (k in n) printf "%s %d  ", k, n[k]; print ""}'
grep -i "built in\|error" "$L/build.log" | head -5
