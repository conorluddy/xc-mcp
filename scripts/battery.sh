#!/bin/bash
# Battery-only probe adapted from the system-stats marketplace plugin.
# https://github.com/conorluddy/marketplace/pull/14

if ! battery_status=$(/usr/bin/pmset -g batt); then
  exit 2
fi

if ! LC_ALL=C /usr/bin/awk '
  /^[[:space:]]*-InternalBattery-/ {
    if (match($0, /[[:space:]][0-9]+%;/)) {
      percent = substr($0, RSTART + 1, RLENGTH - 3) + 0
      if (percent >= 0 && percent <= 100) {
        printf "%.2f\n", percent / 100
        found = 1
        exit
      }
    }
  }
  END { if (!found) exit 2 }
' <<< "$battery_status"; then
  echo 'No readable internal battery charge' >&2
  exit 2
fi
