# 量一遍三套图集：头宽、身高、脚底，用来定固定倍率与落地线。
import json
from PIL import Image
import numpy as np

frames = json.load(open('../frames.js', encoding='utf-8').read().join(['{', '}']) and open('../frames.js', encoding='utf-8')) if False else None
import re
src = open('../frames.js', encoding='utf-8').read()
data = json.loads(src[src.index('{'):src.rindex('}') + 1])
clips = data['clips']

SHEETS = {'jog': '../art/jog-sheet.webp', 'idle': '../art/idle-sheet.webp', 'attack': '../art/attack-sheet.webp'}

for name, path in SHEETS.items():
    im = Image.open(path).convert('RGBA')
    clip = clips[name]
    print('===', name, im.size)
    for i, (rx, ry, w, h) in enumerate(clip['rect']):
        cell = im.crop((rx, ry, rx + w, ry + h))
        a = np.array(cell)[:, :, 3]
        ys, xs = np.where(a > 24)
        if len(ys) == 0:
            print(i, 'empty')
            continue
        top, bot = int(ys.min()), int(ys.max())
        left, right = int(xs.min()), int(xs.max())
        # 头：取最上面 22% 的非透明像素带的水平范围
        band = ys <= top + max(6, (bot - top) * 0.22)
        bw = int(xs[band].max() - xs[band].min() + 1)
        # 脚：底部 12% 带的水平范围
        fband = ys >= bot - max(5, (bot - top) * 0.12)
        fw = int(xs[fband].max() - xs[fband].min() + 1)
        ox, oy = clip['origin'][i]
        print(f'  f{i} bbox=({left},{top})-({right},{bot}) h={bot-top+1} w={right-left+1} '
              f'headw={bw} footw={fw} origin=({ox},{oy}) footrel={bot-oy} headtop_rel={top-oy}')
