#!/usr/bin/env bash
# Build and run one generator: bash build.sh <my_piece.blood> [its arguments]. Its folder may hold more .blood files it uses. The file begins with `namespace place.<its name>`.
# With no file it builds the tool itself: place.exe, and place.ptx beside it, which is what an Nvidia card runs of it. Blood and clang must be on PATH.
# Not Blood: it only copies files together and calls the compilers.
set -e; H="$(cd "$(dirname "$0")" && pwd)"
if [ $# = 0 ]; then
  cd "$H/engine"; C="$H/.build/card"; rm -rf "$C"; mkdir -p "$C"
  blood build place.tool.main --release -o "$H/place.exe" & P=$!
  # the same light for the card: Blood to LLVM's text, card_link.blood makes that fit, clang does the rest. Without it the processor draws
  (
    set -e; blood build place.card.main --release --emit ir -o "$C/ir" > "$C/log" 2>&1
    blood build place.card_link.main --release -o "$C/link.exe" >> "$C/log" 2>&1; cd "$C"; ./link.exe ir nv "$H/engine/card_wrap.ll"
    N="clang -cc1 -triple nvptx64-nvidia-cuda"; W=()
    for f in nv/*shard_*.ll; do $N -emit-llvm-bc -disable-llvm-passes -x ir "$f" -o "${f%.ll}.bc" & W+=($!); done
    for w in "${W[@]}"; do wait "$w"; done
    # each file is asked for what those before it lack, so they go round a few times
    L=(); for i in 1 2 3 4 5 6; do for f in nv/*shard_*.bc; do L+=(-mlink-builtin-bitcode "$f"); done; done
    # unrolled loops make the card's own compiler take minutes. Its quick division and roots are as good as a picture needs
    $N -target-cpu sm_60 -target-feature +ptx70 -O3 -mllvm -unroll-threshold=0 -mllvm -unroll-runtime=false -mllvm -nvptx-prec-divf32=0 -mllvm -nvptx-prec-sqrtf32=0 -fdenormal-fp-math-f32=preserve-sign -S -x ir nv/wrap.ll -o new.ptx "${L[@]}"
    ! grep -q '^\.extern \.func' new.ptx
    # the driver (610.88) makes one too many of `max(n, 1) - 1` in the unsigned kind, and a list is read past its end. No number here is near 2^63
    sed -i 's/max\.u64/max.s64/' new.ptx
    mv new.ptx "$H/place.ptx"; rm -rf "$C"
  ) & K=$!
  wait $K || { rm -f "$H/place.ptx"; echo "no place.ptx: graphics cards are left out, the processor draws. See $C/log"; }
  wait $P; exit
fi
F="$1"; N="$(basename "$F" .blood)"; shift; D="$(cd "$(dirname "$F")" && pwd)/.build"
[ ! -e "$H/engine/$N.blood" ] || { echo "the engine has a $N.blood: take another file name"; exit 1; }
mkdir -p "$D/place"; rm -f "$D"/place/*.blood; cp "$H"/engine/*.blood "$(dirname "$F")"/*.blood "$D/place/"; rm -f "$D"/place/*tests.blood
(cd "$D/place" && blood build "place.$N.main" --release -o "$D/$N.exe"); "$D/$N.exe" "$@"
