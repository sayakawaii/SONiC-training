#!/bin/bash
# usage: ./render-lock.sh <File.pptx> <OutDir>
# PowerPoint COM is a single instance; render.ps1 calls Quit(), so renders must be serialized.
cd "$(dirname "$0")"
until mkdir .render.lock 2>/dev/null; do sleep 3; done
trap 'rmdir .render.lock' EXIT
powershell -ExecutionPolicy Bypass -File render.ps1 -File "$1" -OutDir "$2"
