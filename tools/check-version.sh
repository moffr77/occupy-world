#!/bin/bash
# حارس النسخة (قرار main 18/12): رقم واحد في VERSION، وكل مسار بناء بيقراه.
# بيفشل لو: VERSION مش موجود، أو الشارة المكتوبة في index.html/settings.html مختلفة عنه،
# أو اتعدّى tag على السطر وطلع مختلف (عشان الشاشة ما تقولش 1.12.0 على بناء 1.12.2).
set -uo pipefail
cd "$(dirname "$0")/.."
fail(){ echo "VERSION MISMATCH: $*"; exit 1; }
[ -f VERSION ] || fail "مفيش ملف VERSION في الجذر"
V=$(tr -d ' \n\r\t' < VERSION)
case "$V" in [0-9]*.[0-9]*.[0-9]*) ;; *) fail "VERSION مش بالشكل x.y.z: '$V'" ;; esac
IFS=. read -r A B C <<< "$V"
CHIP="<i>$A</i><i>.</i><i>$B</i><i>.</i><i>$C</i>"
for f in index.html settings.html; do
  [ -f "$f" ] || fail "مفيش $f"
  grep -q "$CHIP" "$f" || fail "$f شارته مش $V"
done
if [ "${1:-}" != "" ]; then
  T="${1#v}"
  [ "$T" = "$V" ] || fail "التاج '$1' مش مطابق لـVERSION '$V'"
fi
echo "VERSION OK ($V)"
