# 八时岛 V5

基于 gyd-07/EightIsland 的 V4.3（a1f0123）。独立目录 v5/ 可以单独运行。

## 使用

双击 `八时岛V5.html`，或在浏览器打开 `index.html`。选择工作、休息或自由，再点主按钮。计时中换场景会连续记录下一段。空格键在页面主体获得焦点时可暂停或继续。每天每种状态以 8 小时为目标，超过目标仍会记录。

存档由浏览器保存在当前来源。换浏览器、网址或离线文件路径前，先从旧页面的「设置 → 导出备份」取得 JSON。再在新页面「设置 → 导入存档」中检查预览，确认后覆盖该页面的本地记录。提醒设置按需恢复。若设备上已有记录，请先分别导出。

## 开发

- `index.html` 和 `style.css` 负责首页、场景背景、控件与弹窗。横屏和竖屏分别使用三幅 WebP。主标题和按钮使用 Ark Pixel 12px，正文使用系统字体。
- `motion.js` 在 Canvas 中绘制人物与特效。主角站定施法，脚底和影子共享地面坐标。普通攻击只展示命中，击败和钓获由结算事件触发。角色关闭时只显示风景，减少动态效果时保留角色。
- `art/` 含全部运行时美术和字体。`pixel-art.cjs` 为可选的精灵绘制源文件，安装 sharp 后可在此目录执行 `node pixel-art.cjs` 重绘 PNG。
- `ledger.js`、`growth.js` 沿用 V4.3 的规则和奖励。`app.js` 驱动状态、计时、提醒、存档与页面同步。`panels.js` 负责成长手册、时间记录和小岛设置。
- 运行 `python package.py` 重建离线文件。构建仅使用 Python 3 标准库，素材、字体和授权文本随文件内嵌。
- `node qa/ledger.test.cjs` 执行三个时区的测试。配有 Playwright 和 Chromium 时，执行 `node qa/check.cjs` 检查单文件，或 `node qa/check.cjs index.html` 检查源码入口。可用 CHROME 环境变量指定 Chromium 可执行文件。

## 素材与许可

六幅原创新场景由 OpenAI 图像生成工具绘制。人物、宠物、怪物、鱼与图标由本版的像素绘制脚本生成。字体为 [Ark Pixel Font](https://github.com/TakWolf/ark-pixel-font) 的简体中文 12px 比例版，按 SIL OFL 1.1 发布，见 `art/OFL.txt`。原项目采用根目录 LICENSE 中的许可。

本版保留 V4.3 的奖励名称，包括「温泉印记」。休息场景已改为星落营地。
