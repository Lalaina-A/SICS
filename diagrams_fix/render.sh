#!/bin/bash
# SICS Diagrams — Render PlantUML to PNG and SVG
# Usage: ./render.sh [format] [diagram_type]
#   format: png (default) or svg
#   diagram_type: all (default), usecase, class, sequence, state, activity, merise

set -e

FORMAT="${1:-png}"
TYPE="${2:-all}"
DIAGRAMS_DIR="$(cd "$(dirname "$0")" && pwd)"
OUTPUT_DIR="${DIAGRAMS_DIR}/output"

# Check PlantUML is available
if ! command -v plantuml &> /dev/null; then
    echo "ERROR: PlantUML not found."
    echo "Install options:"
    echo "  - Ubuntu/Debian: sudo apt install plantuml"
    echo "  - macOS: brew install plantuml"
    echo "  - Manual: download plantuml.jar from https://plantuml.com/download"
    echo ""
    echo "Alternative: Use https://www.plantuml.com/plantuml/uml/ online editor"
    exit 1
fi

# Create output directory
mkdir -p "${OUTPUT_DIR}"/{usecase,class,sequence,state,activity,merise}

# Determine file extension
if [ "$FORMAT" = "svg" ]; then
    EXT="svg"
    PLANTUML_FLAGS="-tsvg"
else
    EXT="png"
    PLANTUML_FLAGS="-tpng"
fi

# Map type to directory
case "$TYPE" in
    all)       DIRS=(usecase class sequence state activity merise) ;;
    usecase)   DIRS=(usecase) ;;
    class)     DIRS=(class) ;;
    sequence)  DIRS=(sequence) ;;
    state)     DIRS=(state) ;;
    activity)  DIRS=(activity) ;;
    merise)    DIRS=(merise) ;;
    *)         echo "Unknown type: $TYPE"; exit 1 ;;
esac

echo "Rendering SICS diagrams..."
echo "  Format: ${FORMAT}"
echo "  Types:  ${DIRS[*]}"
echo ""

TOTAL=0
SUCCESS=0
FAILED=0

for DIR in "${DIRS[@]}"; do
    echo "--- ${DIR} ---"
    for FILE in "${DIAGRAMS_DIR}/${DIR}"/*.puml; do
        [ -f "$FILE" ] || continue
        TOTAL=$((TOTAL + 1))
        BASENAME=$(basename "$FILE" .puml)
        OUTPUT="${OUTPUT_DIR}/${DIR}/${BASENAME}.${EXT}"

        echo -n "  ${BASENAME}... "
        if plantuml ${PLANTUML_FLAGS} -o "${OUTPUT_DIR}/${DIR}" "$FILE" 2>/dev/null; then
            echo "OK → ${OUTPUT}"
            SUCCESS=$((SUCCESS + 1))
        else
            echo "FAILED"
            FAILED=$((FAILED + 1))
        fi
    done
    echo ""
done

echo "========================================="
echo "Total: ${TOTAL} | Success: ${SUCCESS} | Failed: ${FAILED}"
echo "Output: ${OUTPUT_DIR}/"
