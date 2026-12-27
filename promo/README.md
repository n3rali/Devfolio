# Devfolio promo (kk, 32 s, 1920×1080)

`devfolio-promo-kk.mp4` is the finished video. Text and timing live in `promo.html`; the track is synthesised by `music.py`. The developer shown (`aigerim-demo`) is fictional.

To rebuild, start the app on port 3123, then from this folder:

```bash
npm i --no-save --prefix . playwright-core@1
node capture.mjs
magick ../logos/Devfolio-black.png -crop 440x430+320+125 +repage -fuzz 10% -transparent white -trim +repage shots/mark-big.png
python3 music.py && node render.mjs
ffmpeg -y -framerate 30 -i frames/%04d.jpg -i music.wav -vf "scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -crf 17 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -movflags +faststart -shortest devfolio-promo-kk.mp4
```
