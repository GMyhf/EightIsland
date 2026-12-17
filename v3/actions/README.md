# 八时岛 · 角色动作资源

用浏览器打开 viewer.html，选动作、切换速度、逐帧查看或显示定位点。无需服务器。所有角色均朝右。

## 文件约定

- sheets 下有 6 张带透明通道的原始 PNG 图集。run、idle、attack、rest、fishing 每张为 1536 × 1024，3 列 2 行，单格 512 × 512，由左到右再换行，编号 0 至 5。jog 为 2048 × 1024，4 列 2 行，编号 0 至 7。
- frames 下每个动作有与帧数相同的透明独立帧（6 帧动作为 00.png 至 05.png，jog 为 00.png 至 07.png）。保留原格空白与锚点，勿自动裁边。nap.png 是三花猫、背包和围巾的独立道具。
- animations.json 提供裁切范围与时间。frames.js 是同一数据的浏览器版本，供本地预览使用。修改后应用同一份数据同步更新两个文件。
- 这是逐帧手绘风格的关键姿势，每个动作的每一帧都是不同画面。姿势间会有发梢、衣纹和肢体的细小差异。帧与帧直接切换即可，不需要自动补间。

## 读取方式

在 clips 中按动作名索引。sequence 是循环顺序，duration 按源帧编号查询，单位为毫秒。rest 有重复帧。cycleMs 是整段长度。rect 为图集裁切 [左,上,宽,高]。origin、tip、feet 均为相对于单格左上角的像素坐标。x 向右，y 向下。origin 为虚拟地面或座面锚点，不等于精灵不透明区域的最低像素。

|名称|建议循环方式|定位与事件|
|---|---|---|
|run|0.50 秒一次|origin 是地面。腾空帧留空隙。|
|jog|0.68 秒一次|origin 是地面，8 帧全部着地。支撑脚每帧后退 46 px，地面按同样的 46 px 推进就不会滑步。tip 为星杖中心。|
|idle|1.92 秒一次|固定双脚，第四帧闭眼。|
|attack|1.47 秒后回待机|760 ms 发射，1010 ms 命中。tip 为星杖中心。|
|rest|依 sequence 放慢，摆脚、哈欠、入睡|origin 为座面，feet 用于水波。|
|fishing|4.62 秒一次|2100 ms 咬钩，2530 ms 提竿，2800 ms 跃鱼。tip 为竿尖。|

例如将第 i 帧的人物锚点放在 (X,Y)，缩放为 s，直接按以下方式画出人物并计算杖尖或竿尖。鱼线末端需要由游戏自行定义。

```js
const [ax, ay] = clip.origin[i]
const left = X - ax * s
const top = Y - ay * s
ctx.drawImage(atlas, ...clip.rect[i], left, top, 512*s, 512*s)
if (clip.tip) {
  const [x,y] = clip.tip[i]
  const tip = [left + x*s, top + y*s]
}
```

动作刷新与计时逻辑分开。切换姿势不写计时数据。横屏、竖屏共用相同的动作帧，只改绘制尺寸与场景坐标。网页实现在 V3 工程的 motion.js。
