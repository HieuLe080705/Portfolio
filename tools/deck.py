"""Builds the public copy of the Supersports deck: student ID numbers painted out, pages rebuilt as pictures so no hidden text
or team-drive link survives, and small enough for Cloudflare (25 MB a file at most).
usage: python tools/deck.py "<original.pdf>" "<team photo.jpg>"
Writes public/Supersports-pitch.pdf, public/img/deck/NN.webp (the slides) and public/img/supersports-team.webp."""
import sys, pathlib
import numpy as np, cv2, pypdfium2 as pdfium
from PIL import Image, ImageDraw, ImageFont

root = pathlib.Path(__file__).resolve().parent.parent
doc = pdfium.PdfDocument(sys.argv[1])
S = 2000 / 1440  # picture pixels per page point
# footer "Presented by NAME - ID": page number -> who presented it
WHO = {3: 'PHAM CHI MAI', 4: 'PHAM CHI MAI', 5: 'PHAM CHI MAI', 6: 'DO MINH DIEU', 7: 'NGO QUOC AN', 8: 'NGO THI HOANG NGAN',
       9: 'NGO THI HOANG NGAN', 10: 'NGO THI HOANG NGAN', 11: 'CHU TUAN KHAI', 12: 'CHU TUAN KHAI', 13: 'DO MINH DIEU',
       14: 'LE MINH HIEU', 15: 'LE MINH HIEU'}
bold = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', round(12.5 * S))
px = lambda *v: [round(i * S) for i in v]
pages = []
for n in range(1, 24):  # page 24 is blank
    im = doc[n - 1].render(scale=S).to_pil().convert('RGB')
    if n == 1:  # the cover lists all six names with their IDs: take the ID columns out of the photograph
        a = np.array(im)
        for box in ((222, 696, 356, 772), (694, 696, 826, 772)):
            x0, y0, x1, y1 = px(*box); part = a[y0:y1, x0:x1]
            r, g, b = [part[..., i].astype(int) for i in range(3)]
            mask = (((g - b > 25) & (g > 90)) | (np.minimum(np.minimum(r, g), b) > 110)).astype(np.uint8) * 255  # white digits, anti-aliased edges too
            a[y0:y1, x0:x1] = cv2.inpaint(part, cv2.dilate(mask, np.ones((7, 7), np.uint8)), 7, cv2.INPAINT_TELEA)
        im = Image.fromarray(a)
    if n in WHO:
        d = ImageDraw.Draw(im); ground = im.getpixel((round(700 * S), round(797 * S)))
        x0, y0, x1, y1 = px(0, 784, 520, 810); d.rectangle([x0, y0, x1, y1], fill=ground)
        d.text(px(46, 797), 'Presented by  ' + WHO[n], font=bold, fill=(255, 255, 255), anchor='lm')
    pages.append(im)

pages[0].save(root / 'public/Supersports-pitch.pdf', save_all=True, append_images=pages[1:], resolution=2000 / 20, quality=78)
out = root / 'public/img/deck'; out.mkdir(exist_ok=True)
for i, im in enumerate(pages[:17], 1):
    im.resize((1600, 900), Image.LANCZOS).save(out / f'{i:02}.webp', quality=80, method=6)
photo = Image.open(sys.argv[2]).convert('RGB').crop((150, 330, 2048, 1460))
photo.resize((1500, round(1500 * photo.height / photo.width)), Image.LANCZOS).save(root / 'public/img/supersports-team.webp', quality=84, method=6)
print('pdf MB', round((root / 'public/Supersports-pitch.pdf').stat().st_size / 1e6, 1))
