To go on with the grown game: build live (dd79b23dd) and the trial (7a78394 or newer; then the entries after the change count for the newer), then for each, one game at a time, at most two hours a call:
mkdir -p OUT && cp .claude/handoffs/trial-update4c/join21/grown-live.json OUT/results.json     (ours: grown-new.json)
RE="^($(sed 's/[][().*+?^$|\\/{}]/\\&/g' .claude/handoffs/trial-update4c/final/grown.txt | paste -sd'|'))\$"
node scripts/all-jobs.cjs --site <build> --la 1 --grown 1 --touch 1 --jobs 1 --group 1 --cap2 4000 --known OUT/known.json --out OUT --only "$RE"
What is in results.json is passed over. A line that says PAGE is a broken browser: take it out and start again. Compare: cmp.py.
