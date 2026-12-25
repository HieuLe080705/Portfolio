"""Builds every picture of Hieu from one studio photo, on this machine (nothing is uploaded).
usage: python tools/portrait.py "Ảnh profile.png"
Writes public/img/hieu.webp (cut-out for the hero), public/img/portrait-crop.webp + src/assets copy (tear sheet, 3D arch, film)
and src/data/portrait.json (the mosaic the 3D pieces build). Needs the BiRefNet model that rembg downloads to ~/.u2net."""
import sys, json, shutil, pathlib
import numpy as np, onnxruntime as ort
from PIL import Image

root = pathlib.Path(__file__).resolve().parent.parent
photo = Image.open(sys.argv[1]).convert('RGB')

# ---- cut the person out
x = np.asarray(photo.resize((1024, 1024), Image.LANCZOS), np.float32) / 255
x = ((x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]).transpose(2, 0, 1)[None].astype(np.float32)
net = ort.InferenceSession(str(pathlib.Path.home() / '.u2net/birefnet-general-lite.onnx'), providers=['CPUExecutionProvider'])
y = 1 / (1 + np.exp(-net.run(None, {net.get_inputs()[0].name: x})[0][0, 0]))
a = Image.fromarray((np.clip((y - 0.04) / 0.92, 0, 1) * 255).astype(np.uint8)).resize(photo.size, Image.LANCZOS)

# the photo crops both shoulders: soften those two straight edges so they do not read as a box
w, h = photo.size
edge = np.minimum(np.arange(w), np.arange(w)[::-1]) / (w * 0.035)
a = Image.fromarray((np.asarray(a, np.float32) * np.clip(edge, 0, 1)[None, :]).astype(np.uint8))
cut = photo.convert('RGBA'); cut.putalpha(a)
top = max(0, a.point(lambda v: 255 if v > 128 else 0).getbbox()[1] - int(h * 0.024))
hero = cut.crop((0, top, w, h))
hero.save(root / 'public/img/hieu.webp', quality=92, method=6)

# ---- the arch portrait, on the slate blue the site has always used behind it
g = np.linspace(0, 1, h)[:, None, None]
back = Image.fromarray(np.broadcast_to(np.array([62, 76, 100]) * (1 - g) + np.array([108, 122, 145]) * g, (h, w, 3)).astype(np.uint8)).convert('RGBA')
back.alpha_composite(cut)
W, H = 43, 62
cw = int(w * 0.74); ch = int(cw * H / W); x0 = (w - cw) // 2; y0 = min(h - ch, top)
crop = back.convert('RGB').crop((x0, y0, x0 + cw, y0 + ch)).resize((760, round(760 * H / W)), Image.LANCZOS)
crop.save(root / 'public/img/portrait-crop.webp', quality=90, method=6)
shutil.copy(root / 'public/img/portrait-crop.webp', root / 'src/assets/portrait-crop.webp')
t = crop.resize((W, H), Image.LANCZOS)
(root / 'src/data/portrait.json').write_text(json.dumps({'w': W, 'h': H, 'rgb': [list(t.getpixel((i, j))) for j in range(H) for i in range(W)]}, separators=(',', ':')), 'utf-8')
print('hero', hero.size, 'arch', crop.size)
