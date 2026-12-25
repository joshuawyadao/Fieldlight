#!/bin/sh
# Only successful device builds may occupy the paths used for USB copies.
set -eu

retire() {
    case "$1" in 47|51) ;; *) exit 2 ;; esac
    file="build/${1}mm/FLight.prg"
    if [ -d "$file" ] || [ -d "$file.debug.xml" ]; then
        echo "Unexpected directory at a ${1} mm output path. Check $file before rebuilding." >&2
        exit 1
    fi
    if [ -e "$file" ] || [ -L "$file" ] || [ -e "$file.debug.xml" ] || [ -L "$file.debug.xml" ]; then
        mkdir -p build/recovery
        backup=$(mktemp -d "build/recovery/${1}mm.XXXXXXXX")
        if [ -e "$file" ] || [ -L "$file" ]; then
            mv "$file" "$backup/FLight.prg.previous"
        fi
        if [ -e "$file.debug.xml" ] || [ -L "$file.debug.xml" ]; then
            mv "$file.debug.xml" "$backup/FLight.prg.debug.xml"
        fi
        echo "Previous ${1} mm output moved to $backup for recovery only."
    fi
}

case "$1" in
    retire)
        shift
        for size do
            retire "$size"
        done
        ;;
    build)
        size=$2
        shift 2
        case "$size" in 47|51) ;; *) exit 2 ;; esac
        dir="build/${size}mm"
        mkdir -p "$dir"
        stage=$(mktemp -d "$dir/.compile.XXXXXXXX")
        trap 'rm -rf "$stage"' EXIT
        output="$stage/FLight.prg"
        "$@" -d "fenix8solar${size}mm" -r -o "$output"
        if [ ! -f "$output" ] || [ ! -s "$output" ] || [ -L "$output" ]; then
            echo "No usable release produced for the ${size} mm Solar." >&2
            exit 1
        fi
        if [ -f "$output.debug.xml" ] && [ ! -L "$output.debug.xml" ]; then
            mv "$output.debug.xml" "$dir/"
        fi
        mv "$output" "$dir/"
        echo "Published $dir/FLight.prg"
        ;;
    *) exit 2 ;;
esac
