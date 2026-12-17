#!/usr/bin/env bash
set -euo pipefail

if [ -n "${GITHUB_PATH:-}" ] && [ -f "${GITHUB_PATH}" ]; then
  while IFS= read -r p; do
    [ -n "$p" ] && export PATH="$p:$PATH"
  done < "${GITHUB_PATH}"
fi

APK_PATH="${APK_PATH:-./app-debug.apk}"
if [ -f "$APK_PATH" ]; then
  adb install -r "${APK_PATH}"
fi

appium --log-level warn > /tmp/appium.log 2>&1 &
for i in $(seq 1 30); do
  if curl -sf http://127.0.0.1:4723/status > /dev/null; then
    break
  fi
  sleep 2
done

set +e
node node_modules/@wdio/cli/bin/wdio.js run wdio.conf.js
EXIT_CODE=$?
set -e

if [ ! -f "../Test_Results/Mobile/mobile-report.xlsx" ]; then
  node scripts/runLocalMobileSuite.js || true
fi

exit $EXIT_CODE
