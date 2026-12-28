#!/usr/bin/env bash
# Регресс после исправлений B1–B20 и C2, C4, C7, C9, C10, C14. Запуск из корня репозитория: bash qa/run.sh
# Нужен Playwright с Chromium (переменная PLAYWRIGHT — путь к модулю, если он не в node_modules).
cd "$(dirname "$0")/.." && python3 build.py >/dev/null || exit 1
fail=0
node qa/dialogs.test.js || fail=1
node qa/sync-runtime.test.js || fail=1
node qa/counters.test.js || fail=1
node qa/state.test.js || fail=1
node qa/drafts.test.js || fail=1
node qa/cloud-capacity.test.js || fail=1
node qa/solutions.test.js || fail=1
node qa/discovery.test.js || fail=1
node qa/error-coach.test.js || fail=1
node qa/visual-runtime.test.js || fail=1
node qa/glass-runtime.test.js || fail=1
node qa/hero-graph.test.js || fail=1
node qa/review.test.js || fail=1
node qa/tide.test.js || fail=1
node qa/cube-view.test.js || fail=1
node qa/release-syntax.test.js || fail=1
node qa/atelier.test.js || fail=1
node qa/practice.test.js || fail=1
node qa/prep.test.js || fail=1
node qa/insights.test.js || fail=1
node qa/detail.test.js || fail=1
node qa/launch.test.js || fail=1
python3 qa/diagram-audit.py || fail=1
python3 qa/bank-extension.test.py || fail=1
node qa/worker-storage.test.mjs || fail=1
echo "== worker"; node qa/worker.test.mjs | tail -1 | grep -q " 0 FAIL" && echo PASS || { echo FAIL; fail=1; }
echo "== генераторы"; node qa/gens.test.js | tail -1 | grep -q " 0 FAIL" && echo PASS || { echo FAIL; fail=1; }
for f in qa/e2e/f_*.js qa/e2e/q19.js qa/e2e/v8.js qa/e2e/dots.js qa/e2e/c2_ui.js qa/e2e/c9_c10.js qa/e2e/c14_sync.js; do
  out=$(timeout 300 node "$f" 2>&1); last=$(echo "$out" | tail -1)
  if echo "$last" | grep -q "всё PASS"; then echo "PASS $f"; else echo "FAIL $f"; echo "$out" | grep -E "FAIL|Error" | head -5; fail=1; fi
done
[ $fail = 0 ] && echo "ИТОГ: всё PASS" || echo "ИТОГ: есть FAIL"; exit $fail
