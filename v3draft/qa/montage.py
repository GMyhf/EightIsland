# 把各套图集的帧拼成一张缩小图，方便肉眼确认姿势。
import json
from PIL import Image

src = open('../frames.js', encoding='utf-8').read()
clips = json.loads(src[src.index('{'):src.rindex('}') + 1])['clips']
SHEETS = ['jog', 'idle', 'attack']
CELL = 512
for name in SHEETS:
    im = Image.open(f'../art/{name}-sheet.webp').convert('RGBA')
    bg = Image.new('RGBA', im.size, (235, 235, 240, 255))
    bg.alpha_composite(im)
    rects = clips[name]['rect']
    out = Image.new('RGB', (CELL * len(rects), CELL), (235, 235, 240))
    for i, (rx, ry, w, h) in enumerate(rects):
        out.paste(bg.crop((rx, ry, rx + w, ry + h)).convert('RGB'), (i * CELL, 0))
    out = out.resize((CELL * len(rects) // 2, CELL // 2))
    out.save(f'm-{name}.png')
    print(name, out.size)
