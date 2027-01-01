# Re-run from skills/place: poses and renders. $1 is a folder with 02_01.bvh.
B=../../blood_render/blood_render.exe; O=example/out/act; M="M_Skin=176,116,86 M_Hair=63,39,28 M_Eye=45,35,27 M_Shirt=52,107,115 M_Trousers=59,63,78 M_Shoes=80,51,40"
$B export example/out/human.json --out $O/steps --size 160 --bvh "$1/02_01.bvh" --ground steps:0.15,0.45,4 | grep capture &
$B export example/out/human.json --out $O/flat --size 160 --bvh "$1/02_01.bvh,$1/02_01.bvh" | grep capture & wait
pose(){ $B motion $O/$1/human.gltf Capture $3 $O/$1-$2.obj >/dev/null; ./place.exe stage $O/$1-$2.obj $O/$1-$2.pm m keep $M >/dev/null; echo "$1 $3 $(./place.exe info $O/$1-$2.pm | head -1 | sed 's/.*from//')"; }
for k in 0 1 2 3 4; do pose steps $k $(python -c "print(0.1+$k*0.65)") & done; wait
for k in 0 1 2 3 4 5 6; do pose flat $k $(python -c "print(0.1+$k*0.8)") & done; wait
for s in steps flat; do ./place.exe shot $O/$s.txt side $O/$s.png w=1000 looks=64 clean=1 | tail -1 & done; wait
