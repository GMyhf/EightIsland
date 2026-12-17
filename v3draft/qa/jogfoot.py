# 逐帧核对：渲染出来的靴底接触点，是否落在图集实测的支撑点上。
from PIL import Image
import numpy as np

H, W = 941, 1672
u = min(W / 2170, H / 1190)
s = u * .95
g = H * .725
hx = 0.358 * W
# 图集里实测的支撑脚接触中心（相对 origin 294 的偏移）
ART = [0, -47, -93.5, -137.5, 0, -47, -93.5, -137.5]
for i in range(8):
    im = np.array(Image.open('jog-%03d.png' % (i * 85)).convert('RGBA')).astype(int)
    top = int(g - 60 * u)
    reg = im[top:int(g + 3), 380:780]
    r, gg, b, al = reg[:, :, 0], reg[:, :, 1], reg[:, :, 2], reg[:, :, 3]
    dark = (al > 200) & (r < 120) & (gg < 85) & (b < 75) & (r > gg)
    ys, xs = np.where(dark)
    bot = ys.max()
    row = xs[ys == bot]
    cx = 380 + (row.min() + row.max()) / 2
    exp = hx + ART[i] * s
    print('f%d 最低深色行 y=%d  x=[%d,%d]  中心 %.1f  期望 %.1f  差 %+.1f'
          % (i, top + bot, 380 + row.min(), 380 + row.max(), cx, exp, cx - exp))
