import json, sys
from PIL import Image, ImageDraw

src = sys.argv[1]
out = sys.argv[2]
x0, y0, x1, y1 = [float(v) for v in sys.argv[3].split(',')] if len(sys.argv) > 3 else (0.5, 0.55, 0.95, 0.9)
cols = int(sys.argv[4]) if len(sys.argv) > 4 else 3
cw = int(sys.argv[5]) if len(sys.argv) > 5 else 360
files = json.load(open(src, encoding='utf-8'))
imgs = [(Image.open(p).convert('RGB'), t) for p, t in files]
w, h = imgs[0][0].size
box = (int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h))
imgs = [(im.crop(box), t) for im, t in imgs]
cw2 = cw
ch2 = int(imgs[0][0].size[1] * cw2 / imgs[0][0].size[0])
rows = (len(imgs) + cols - 1) // cols
pad = 4
sheet = Image.new('RGB', (cols * (cw2 + pad) + pad, rows * (ch2 + pad + 18) + pad), '#12141c')
d = ImageDraw.Draw(sheet)
for i, (im, t) in enumerate(imgs):
    x = pad + (i % cols) * (cw2 + pad)
    y = pad + (i // cols) * (ch2 + pad + 18)
    sheet.paste(im.resize((cw2, ch2), Image.LANCZOS), (x, y))
    d.text((x + 4, y + ch2 + 3), f'{t} ms', fill='#c8d0e0')
sheet.save(out)
print('crop sheet', out, sheet.size)
