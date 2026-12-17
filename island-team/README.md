# Codex CLI 调用 Qoder 内置 MiniMax

将压缩包中的 island-team 文件夹放在八时岛源码目录内，与 app.js 同级。无需覆盖已有的 AGENTS.md。使用 PowerShell 在这个目录启动 codex，粘贴下面一句话。

> 请读取 island-team/AGENTS.md，先执行首次检查，列出本机可用的 MiniMax 型号和版本。不要发送代码，不要调用付费模型，不要改文件。

首次检查不提交 Qoder 推理任务。Codex 本身的对话仍使用你的 Codex 额度。若想连通测试，在确定型号后告诉本地 Codex “用刚才确定的 MiniMax 型号，只做一次 probe，允许使用 Qoder 额度，不发送项目文件”。

## 环境与边界

- 需要本机 Codex CLI、已登录的官方 Qoder CLI 和 Python 3.9 或更高版本。当前 Qoder 官方命令为 qoder。Windows 用户可在终端用 py -3 --version 检查 Python。没有 Python 时，Codex 仍可直接执行两条 Qoder 查询命令。
- 检查模型列表以本地结果为准。若没有所需型号，请停在检查步骤。内置 MiniMax 无需将 API 密钥交给本工具。
- 脚本不常驻，不开放端口，不共享登录态。向 Qoder 提交请求会使用该账号的额度。只发明确指定的文本文件与任务，先自行检查文件内容，脚本的简单过滤不能识别全部敏感数据。
- 通过临时工作目录、禁用内置工具和禁用默认 MCP 加载来减少访问范围。脚本不负责隔离用户自己安装的本地插件、命令包装器或钩子。只在可信环境中运行。候选补丁输出给本地 Codex 审查，不会自动应用。
- 启动后在本机 Codex 里指挥。这个工具不会把聊天窗口接入本机，也不会将本地结果自动回传给当前对话。
- 如果 CLI 不识别参数，请核对 qoder --help 和官方版本。不要使用跳过权限检查的选项解决。
- 参考 https://docs.qoder.com/zh/cli/installation 、https://docs.qoder.com/zh/cli/model 、https://docs.qoder.com/zh/cli/run-in-scripts 。
