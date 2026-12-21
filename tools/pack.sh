#!/bin/bash
# يجمع السورس على release zip مع ضبط شارة النسخة من رقم واحد (يمنع إن الشارة تختلف عن versionName)
# الاستخدام: bash tools/pack.sh 0.8.1
set -euo pipefail
# النسخة من VERSION في الجذر (قرار main 18/12) — مش من وسيط، عشان مفيش رقمين.
cd "$(dirname "$0")/.."
V="$(tr -d ' \n\r\t' < VERSION)"
[ -n "$V" ] || { echo "مفيش VERSION في الجذر"; exit 1; }
if [ "${1:-}" != "" ] && [ "${1#v}" != "$V" ]; then echo "VERSION MISMATCH: الوسيط '$1' مش '$V'"; exit 1; fi
IFS=. read -r A B C <<< "$V"
AR=(0 1 2 3 4 5 6 7 8 9)
toAr(){ local s="$1" o=""; for ((i=0;i<${#s};i++)); do o+="${AR[${s:$i:1}]}"; done; echo "$o"; }
NEW="<i>$A</i><i>.</i><i>$B</i><i>.</i><i>$C</i>"
python3 - "$NEW" <<'PY'
import re,sys
new=sys.argv[1]
for p in ['index.html','settings.html']:
    s=open(p,encoding='utf-8').read()
    s2=re.sub(r'<i>[0-9]+</i><i>\.</i><i>[0-9]+</i><i>\.</i><i>[0-9]+</i>', new, s)
    open(p,'w',encoding='utf-8').write(s2)
    print(p, 'version ->', new)
PY
rm -rf /tmp/pk && mkdir -p /tmp/pk/assets && cp -R . /tmp/pk/assets/www && rm -rf /tmp/pk/assets/www/.git /tmp/pk/assets/www/.github /tmp/pk/assets/www/node_modules /tmp/pk/assets/www/.DS_Store   # الريبو بقى فيه .git — مايدخلش جوه الـAPK
(cd /tmp/pk && rm -f "/downloads/occupy-world-src-$V.zip" && zip -qr "/downloads/occupy-world-src-$V.zip" assets)
echo "packed /downloads/occupy-world-src-$V.zip"
# تحقق: الشارة جوه الـzip = رقم النسخة
unzip -p "/downloads/occupy-world-src-$V.zip" assets/www/index.html | grep -q "$NEW" && echo "CHIP OK ($A.$B.$C)" || { echo "CHIP MISMATCH"; exit 1; }
bash "$(dirname "$0")/check-version.sh" "$V" || exit 1
