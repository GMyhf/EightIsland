# 八时岛 · M1 接地慢跑

两套透明美术使用同一上身、星杖、围巾和原点。动画面向右。根目录保留委托表中的两脚横坐标，stride46 目录按每帧推进 46 px 制作。项目如果让路面按固定速度向左滚动，推荐整体使用 stride46 内的四项文件，保持相对路径。两套独立选择即可。

| 资源 | 原表版 | 匀速接地版 |
| --- | --- | --- |
| PNG 图集 | sheets/jog.png | stride46/sheets/jog.png |
| 单帧 | frames/jog/00.png 至 07.png | stride46/frames/jog/00.png 至 07.png |
| 无损 WebP | webp/jog-sheet.webp | stride46/webp/jog-sheet.webp |
| 动作数据 | jog.json | stride46/jog.json |

每套 2048 × 1024 px，4 列 2 行，左上角为第 0 帧。单格 512 × 512，保留空白。每帧 85 ms，整圈 680 ms。第 7 帧直接回到第 0 帧。A 为左脚、远侧，B 为右脚、近侧。所有坐标均相对单格左上角。唯一锚点为 (294,474)，前四帧为 A 支撑，后四帧为 B 支撑。

## 步幅取舍

原表的支撑点依次是 288、227、165、104，三段后移量分别为 61、62、61。若地面每帧推进 46，三段地面位移共 138，脚在一次支撑期间会相对地面后滑 46。原表第 0、4 帧落脚中心和锚点相差 6 px，靴底同时覆盖两点。表中的摆动腿横坐标也未严格互换，因此原表版逐帧遵照数表。

匀速接地版将支撑点设为 294、248、202、156。换脚前再推进 46 px，上一只脚原先踩中的地面位置到达 110，另一只脚在 294 处踩下，前后相差 184。每圈推进 368。摆动脚依次经过 136、168、225、272，后半圈对调左右脚。最后一次支撑按鞋尖接触，换脚后刚抬起的脚离地 60 px，下一次落地前收至 28 px。

## 接入

按所选版本根目录加载 jog.json 和对应图集。数据顶层提供逐帧的 origin、tip、duration、sequence、rect 和 cycleMs。frames 保存每帧支撑脚与细节。base 是鞋底最低行的横向范围，脚在滚动时记录的是接触点，鞋子翘起时取鞋尖附近。measurements.csv 提供两套图集的检查结果。

以下示例按动画帧推进地面。s 为 1 个图集像素在目标画布上占用的像素数。接地版在采样时刻锁脚。如果在两个静态姿势之间连续滚动路面，85 ms 内仍会有最多接近 46 × s 的相对移动。需要严格锁脚时用同一个 tick 驱动地面和动画。

```js
function drawJog(ctx, image, clip, elapsedMs, x, groundY, s) {
  const tick = Math.floor(elapsedMs / 85)
  const i = tick % 8
  const [ox, oy] = clip.origin[i]
  const [tx, ty] = clip.tip[i]
  ctx.drawImage(image, ...clip.rect[i],
    x - ox * s, groundY - oy * s, 512 * s, 512 * s)
  return {
    frame: i,
    tip: [x + (tx - ox) * s, groundY + (ty - oy) * s],
    roadOffsetX: -46 * tick * s
  }
}
```

暂停时冻结累计跑步时间。沿用待机动作的绘制比例即可。旧版 run 的 1.107 倍放大和 runDrop 偏移会破坏对齐，请勿用于 jog。视频里的场景、标签、脚下投影仅用于预览。素材自身为透明背景。

## 实测

16 格的非透明区域均从 y=32 到 y=474，含首尾共 443 px。头顶相对锚点为 −442 px，前 30 行发丝横向包围宽度均为 107 px。星芒中心的 x 在 441–451，y 在 242–255。单帧与 PNG 对应格逐像素一致，WebP 无损且保留相同 alpha 和可见色值。
