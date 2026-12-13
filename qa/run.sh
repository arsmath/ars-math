#!/usr/bin/env bash
# Регресс после исправлений B1–B20. Запуск из корня репозитория: bash qa/run.sh
# Нужен Playwright с Chromium (переменная PLAYWRIGHT — путь к модулю, если он не в node_modules).
cd "$(dirname "$0")/.." && python3 build.py >/dev/null || exit 1
fail=0
echo "== worker"; node qa/worker.test.mjs | tail -1 | grep -q " 0 FAIL" && echo PASS || { echo FAIL; fail=1; }
for f in qa/e2e/f_*.js qa/e2e/q19.js qa/e2e/v8.js qa/e2e/dots.js; do
  out=$(timeout 300 node "$f" 2>&1); last=$(echo "$out" | tail -1)
  if echo "$last" | grep -q "всё PASS"; then echo "PASS $f"; else echo "FAIL $f"; echo "$out" | grep -E "FAIL|Error" | head -5; fail=1; fi
done
[ $fail = 0 ] && echo "ИТОГ: всё PASS" || echo "ИТОГ: есть FAIL"; exit $fail
