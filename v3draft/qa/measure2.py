# 更细一层的测量：用头顶 30 行的头发宽度做"头部尺寸"基准，
# 用每帧最低不透明像素相对 origin 的高度判断是否着地。
from PIL import Image
import numpy as np
import json, re

src = open('../frames.js', encoding='utf-8').read()
clips = json.loads(src[src.index('{'):src.rindex('}') + 1])['clips']
SHEETS = {'jog': '../art/jog-sheet.webp', 'idle': '../art/idle-sheet.webp', 'attack': '../art/attack-sheet.webp'}

for name, path in SHEETS.items():
    im = Image.open(path).convert('RGBA')
    clip = clips[name]
    print('===', name)
    for i, (rx, ry, w, h) in enumerate(clip['rect']):
        a = np.array(im.crop((rx, ry, rx + w, ry + h)))[:, :, 3]
        ys, xs = np.where(a > 24)
        top, bot = int(ys.min()), int(ys.max())
        rows = []
        for r in range(top, min(top + 30, bot + 1)):
            sel = xs[ys == r]
            if len(sel):
                rows.append((r, int(sel.min()), int(sel.max())))
        if rows:
            lo = min(r[1] for r in rows)
            hi = max(r[2] for r in rows)
            hair = hi - lo + 1
            hairc = (lo + hi) / 2
        else:
            hair, hairc = 0, 0
        ox, oy = clip['origin'][i]
        # 最低一行的像素位置（脚底）
        botrow = xs[ys == bot]
        print(f'  f{i} hairw={hair} haircx={hairc:.0f} headtop_rel={top-oy} '
              f'footrel={bot-oy} footspan=({int(botrow.min())},{int(botrow.max())}) origin=({ox},{oy})')
