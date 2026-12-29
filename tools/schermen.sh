#!/bin/bash
# Zet nieuwe schermfoto's op de website.
# Gebruik: tools/schermen.sh <map met month-1206x2622.png, planned-1206x2622.png enzovoort>
# Nodig: cwebp (brew install webp)
set -euo pipefail
from="${1:?Geef de map met de schermfoto\'s}"
to="$(cd "$(dirname "$0")/.." && pwd)/assets/schermen"
for pair in month:maand planned:alles-op-een-rij reminders:meldingen savings:sparen widgets:widgets; do
  cwebp -quiet -q 86 -metadata none -resize 780 0 "$from/${pair%%:*}-1206x2622.png" -o "$to/${pair##*:}.webp"
  echo "${pair##*:}.webp"
done
