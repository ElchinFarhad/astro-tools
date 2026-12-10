#!/usr/bin/env bash
# Builds public/fonts/cormorant-{latin,ext}.woff2 from Cormorant Garamond (SIL OFL 1.1,
# @fontsource-variable/cormorant-garamond), subset to what en/it/tr/az need, weight axis 500–700.
# The small "ext" file (Turkish/Azerbaijani letters) only downloads on pages that use them,
# thanks to unicode-range in src/styles/global.css.
# Requires: pip install fonttools brotli ; npm pack @fontsource-variable/cormorant-garamond
# Usage: scripts/subset-font.sh <cormorant-garamond-latin-wght-normal.woff2> <cormorant-garamond-latin-ext-wght-normal.woff2>
set -euo pipefail
LATIN="U+0020-007E,U+00A0-00FF,U+0131,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2026,U+2032"
EXT="U+011E,U+011F,U+0130,U+015E,U+015F,U+018F,U+0259"
sub() { # in out ranges
  local tmp; tmp=$(mktemp --suffix=.woff2)
  pyftsubset "$1" --unicodes="$3" --layout-features='kern,liga,calt,lnum' --flavor=woff2 --output-file="$tmp"
  python3 -m fontTools.varLib.instancer -q "$tmp" wght=500:700 -o "$2"
}
sub "$1" public/fonts/cormorant-latin.woff2 "$LATIN"
sub "$2" public/fonts/cormorant-ext.woff2 "$EXT"
ls -l public/fonts/
