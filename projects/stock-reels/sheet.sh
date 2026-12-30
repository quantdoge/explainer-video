#!/bin/bash
# Contact sheets: sheet.sh <outDir>, using /tmp/times lines "<reel> <duration> <t,t,...>"
mkdir -p $1; rm -f $1/*.png $1/*.jpg
while read r d t; do timeout 150 node shots.mjs $r $1 $t & done </tmp/times; wait
for r in asml sny tpr; do ffmpeg -loglevel error -y -i <(for f in $(ls -v $1/${r}_*.png); do cat $f; done) -vf "scale=420:-1,tile=5x1" -frames:v 1 $1/sheet_$r.jpg 2>/dev/null || { ffmpeg -loglevel error -y -f image2pipe -i <(cat $(ls -v $1/${r}_*.png)) -vf "scale=420:-1,tile=5x1" -frames:v 1 $1/sheet_$r.jpg; }; done
