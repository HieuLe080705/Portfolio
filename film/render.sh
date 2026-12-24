# usage: bash film/render.sh NAME...   (score, intro, tall, mux, loops, loopmux). FRESH=1 rebuilds the bundle first. Writes into public/. Needs ffmpeg and Python with numpy and scipy.
set -e
# Remotion writes full-range colour, which browsers read too dark. These flags convert it to the web's standard (bt709)
C="in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p"
A="-c:a aac -b:a 192k -t 20"; L="fpt-company-valuation olam-agri-acquisition government-bond-trading equity-portfolio-management us-equity-risk-management xau-usd-forecasting quantvn"
enc() { ffmpeg -v error -y "${@:1:$#-1}" -c:v libx264 -preset slow -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart "${@: -1}"; }
G="--gl=angle --log=error"; mkdir -p out
[ -f out/bundle/index.html ] && [ -z "$FRESH" ] || npx remotion bundle film/index.jsx --out-dir=out/bundle --log=error
for n in "$@"; do case $n in
  score) python film/score.py out/score.wav ;;
  intro) npx remotion render out/bundle Intro out/intro.mp4 $G --concurrency=${J:-6} --crf=17 --muted ;;
  tall) npx remotion render out/bundle IntroTall out/tall.mp4 $G --concurrency=${J:-6} --crf=17 --muted ;;
  mux) enc -i out/score.wav -i out/intro.mp4 -vf "scale=$C" -crf 26 $A public/film.mp4 & a=$!
    enc -i out/score.wav -i out/tall.mp4 -vf "scale=864:1536:$C" -crf 26 $A public/film-tall.mp4 & b=$!; wait $a; wait $b
    ffmpeg -v error -y -ss 5.2 -i out/intro.mp4 -frames:v 1 -vf scale=1600:-1 -quality 80 public/film.webp ;;
  loops) for id in $L; do npx remotion render out/bundle loop-$id out/$id.mp4 $G --concurrency=3 --crf=16 --muted; done; bash film/render.sh loopmux ;;
  loopmux) for id in $L; do enc -i out/$id.mp4 -vf "scale=$C" -crf 25 -an public/loop/$id.mp4
      ffmpeg -v error -y -ss 4.6 -i out/$id.mp4 -frames:v 1 -vf scale=900:-1 -quality 82 public/loop/$id.webp; done ;;
esac; done
