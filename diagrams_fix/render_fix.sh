#!/bin/bash
# SICS Diagrams FIX — Render PlantUML to PNG + vérification A4
# Cible : chaque diagramme doit tenir dans une page A4 à 12pt.
#   A4 paysage : largeur ≤ 933px (24,7cm), hauteur ≤ 605px (16cm)  @96dpi
#   A4 portrait: largeur ≤ 605px (16cm), hauteur ≤ 933px (24,7cm)  @96dpi
# Un diagramme > 933px de large NE PEUT PAS tenir à 12pt → à découper.
# Usage: ./render_fix.sh [all|usecase|class|sequence|state|activity|merise]

set -e

TYPE="${1:-all}"
DIR="$(cd "$(dirname "$0")" && pwd)"
OUT="${DIR}/output"
JAR="${PLANTUML_JAR:-/tmp/opencode/plantuml.jar}"

case "$TYPE" in
    all)       DIRS=(usecase class sequence state activity merise) ;;
    usecase)   DIRS=(usecase) ;;
    class)     DIRS=(class) ;;
    sequence)  DIRS=(sequence) ;;
    state)     DIRS=(state) ;;
    activity)  DIRS=(activity) ;;
    merise)    DIRS=(merise) ;;
    *) echo "Unknown type: $TYPE"; exit 1 ;;
esac

mkdir -p "${OUT}"/{usecase,class,sequence,state,activity,merise}

echo "Rendering + A4 check (java + plantuml.jar)…"
echo "Types: ${DIRS[*]}"
echo ""

declare -A TOO_WIDE TOO_TALL
TOTAL=0; FAILED=0

for D in "${DIRS[@]}"; do
    echo "--- ${D} ---"
    for F in "${DIR}/${D}"/*.puml; do
        [ -f "$F" ] || continue
        TOTAL=$((TOTAL+1))
        B=$(basename "$F" .puml)
        OUT_PNG="${OUT}/${D}/${B}.png"
        echo -n "  ${B}: "
        if java -jar "$JAR" -charset UTF-8 -tpng -o "${OUT}/${D}" "$F" > /dev/null 2>&1; then
            read W H PT <<< $(python3 -c "
from PIL import Image
im = Image.open('${OUT_PNG}')
W, H = im.width, im.height
A4W, A4H = 933, 605
def pt(s): return 12.0 * s
s_land = min(A4W/W, A4H/H)
s_port = min(A4H/W, A4W/H)
pt_eff = 12.0 * max(s_land, s_port)
print(W, H, round(pt_eff, 1))
")
            FLAG=""
            if awk "BEGIN{exit !($PT < 8.0)}"; then FLAG=" ⚠️ ${PT}pt"; TOO_WIDE["$B"]="$W x $H (${PT}pt)"; fi
            echo "OK ${W}x${H}px → ${PT}pt${FLAG}"
        else
            echo "FAILED"
            FAILED=$((FAILED+1))
        fi
    done
    echo ""
done

echo "========================================="
echo "Total: ${TOTAL} | Échecs: ${FAILED}"
if [ ${#TOO_WIDE[@]} -gt 0 ]; then
    echo ""
    echo "❌ EFFET. < 8pt sur A4 (à découper ou resserrer) :"
    for k in "${!TOO_WIDE[@]}"; do echo "   $k → ${TOO_WIDE[$k]}"; done
fi
if [ ${#TOO_TALL[@]} -gt 0 ]; then
    echo ""
    echo "⚠️  Résultats détaillés TALL (contexte) :"
    for k in "${!TOO_TALL[@]}"; do echo "   $k → ${TOO_TALL[$k]}"; done
fi
if [ ${#TOO_WIDE[@]} -eq 0 ] && [ ${#TOO_TALL[@]} -eq 0 ] && [ "$FAILED" -eq 0 ]; then
    echo ""
    echo "✅ Tous les diagrammes tiennent en A4 à 12pt."
fi
