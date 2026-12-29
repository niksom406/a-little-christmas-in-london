#!/bin/bash
# Re-cut the Veo clips for the site: the walk clips sped up at one steady speed. The room is made by room.sh, track.mjs and live.mjs.
set -e
SRC="$(dirname "$0")/scenes-source"
OUT="$(dirname "$0")/../public/scenes"
GRADE="null" # no colour grade: clips keep their original look
ENC="-an -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -movflags +faststart"
D=8.04
walk() { # in out speed skip: one steady speed (no jerks); skip = frames to drop at the start
  # every frame kept, played faster (24 x speed fps), so motion stays even
  ffmpeg -v error -y -i "$SRC/$1" -vf "trim=start_frame=$4,$GRADE,setpts=(PTS-STARTPTS)/$3" -r $(echo "24*$3" | bc) $ENC "$OUT/$2"
}
walk Camera_moving_down_London_street_46241e8a.mp4 1_street.mp4 1.5 0
walk "Camera_approaching_snow_covered_…_74729572.mp4" 2_side_street.mp4 1.5 0
walk Camera_approaching_red_door_268988eb.mp4 3_to_door.mp4 1.3 0
ffmpeg -v error -y -i "$SRC/Red_door_opening_to_interior_a5e43183.mp4" -vf "$GRADE" $ENC "$OUT/4_door_opens.mp4"
# stills under each scene, taken from the graded clips so joins never flash
ffmpeg -v error -y -i "$OUT/1_street.mp4" -frames:v 1 -q:v 2 "$OUT/1_street.jpg"
for f in "$OUT"/*.mp4; do printf "%s %ss %s\n" "$(basename "$f")" "$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")" "$(du -h "$f" | cut -f1)"; done
