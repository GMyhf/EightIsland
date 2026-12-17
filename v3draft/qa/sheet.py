import json, sys
from PIL import Image, ImageDraw

src = sys.argv[1]
out = sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 3
cell = int(sys.argv[4]) if len(sys.argv) > 4 else 420
files = json.load(open(src, encoding='utf-8'))
imgs = [(Image.open(p).convert('RGB'), t) for p, t in files]
w, h = imgs[0][0].size
cw = cell
ch = int(h * cw / w)
rows = (len(imgs) + cols - 1) // cols
pad = 4
sheet = Image.new('RGB', (cols * (cw + pad) + pad, rows * (ch + pad + 18) + pad), '#12141c')
d = ImageDraw.Draw(sheet)
for i, (im, t) in enumerate(imgs):
    x = pad + (i % cols) * (cw + pad)
    y = pad + (i // cols) * (ch + pad + 18)
    sheet.paste(im.resize((cw, ch), Image.LANCZOS), (x, y))
    d.text((x + 4, y + ch + 3), f'{t} ms', fill='#c8d0e0')
sheet.save(out)
print('sheet', out, sheet.size)
