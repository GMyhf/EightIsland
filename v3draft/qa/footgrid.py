# 把抓到的帧按标签（clip:frame）放大拼图，用来看落脚扬尘。
import json, sys
from PIL import Image, ImageDraw

d = sys.argv[1] if len(sys.argv) > 1 else 'dust'
box = (int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (540, 630, 660, 700)
zoom = int(sys.argv[6]) if len(sys.argv) > 6 else 4

log = json.load(open(d + '.json'))
cols = 6
cw = (box[2] - box[0]) * zoom
ch = (box[3] - box[1]) * zoom
rows = (len(log) + cols - 1) // cols
out = Image.new('RGB', (cols * cw, rows * (ch + 14)), (24, 26, 22))
dr = ImageDraw.Draw(out)
for i, (lab, _) in enumerate(log):
    im = Image.open(f'{d}-{i}.png').convert('RGB').crop(box).resize((cw, ch), Image.NEAREST)
    x = (i % cols) * cw
    y = (i // cols) * (ch + 14)
    out.paste(im, (x, y + 14))
    dr.text((x + 3, y + 2), lab, fill=(255, 220, 130))
out.save(d + '-grid.png')
print('wrote', d + '-grid.png', out.size)
