# Toast Local CN · Steam 成就汉化 v1.2.2 社区测试版

[下载 v1.2.2 插件](https://github.com/kuqiwwwwyzcol-bit/toast-local-cn/releases/download/v1.2.2/toast-local-cn.star) · [发布页与完整 ZIP](https://github.com/kuqiwwwwyzcol-bit/toast-local-cn/releases/tag/v1.2.2)

Windows Steam 的 Millennium 插件。后台提前补译，跳杯时只查本地词库。游戏库的成就列表、游戏内 Shift + Tab 成就面板、玩后总结、成就侧栏和跳杯通知共用一份词库。只替换 Steam 显示的成就标题和描述，不修改游戏文件、进度或解锁状态。游戏自己绘制的通知不支持。

> **联网补译说明**
> 本版默认联网。插件把本机已安装游戏中缺少译文的英文成就文字分批发给 Google 翻译，可能包含隐藏成就的剧透。请求不附带 Steam ID、游戏 ID 或个人解锁记录。服务提供方仍可看到 IP 和请求时间。使用非官方接口，无需填 API Key，可能限流、失效或出现误译。
>
> **只想离线使用？** 首次启用前在 Steam 的 millennium/plugins 文件夹新建空文件 `toast-local-cn.offline`（不要带 .txt）。插件会跳过网络请求，已有词库仍可用。移走该文件并重启 Steam 可重新开启补译。

## 安装与升级

1. 安装第三方框架 [Millennium](https://github.com/SteamClientHomebrew/Millennium)。测试环境为 Windows + Millennium 3.10.0。本插件是未签名的社区插件。
2. 使用包内的 `toast-local-cn.star`，完全退出 Steam，复制到 Steam 安装目录下的 `millennium/plugins`。从旧版升级时可先将旧版备份到其他目录，再替换同名文件。请先停用旧个人版 toast-zh 和其他会同时改写列表的翻译插件。
3. 打开 Steam，进入 Millennium 插件设置，启用「Steam 成就汉化」，按提示重启。保持 Steam 成就通知开启。
4. 初次补译需要时间。每批最多 40 条，完成一批即写入缓存并更新词库。未完成前可能仍显示英文。可查看插件目录下 `toast-local-cn-cache.jsonl` 的大小变化。离线模式或没有缺失文本时可能不会生成文件。

## 查看进度与重新扫描

打开 Steam 游戏库，选择游戏并进入「我的成就」。列表右下角显示已处理条数、总数和百分比。当前任务结束后可点击「重新扫描」，立即检查新增或缺失的译文。插件目录下的 `toast-local-cn-progress.txt` 会记录最近更新时间、剩余条数和重试状态。

标题和描述分开计数，相同文本合并。统计包含本地已有译文及两条模拟通知文案。100% 表示本轮队列处理完毕，专名等内容仍可能保留英文。

## 清空自动翻译缓存

完全退出 Steam，移走 `millennium/plugins/toast-local-cn-cache.jsonl`。如需重置进度记录，可一并移走 `toast-local-cn-progress.txt`。保留插件本体和自定义词库，重启 Steam 后会按联网设置重新补译。

## 什么时候会自动翻译？

启动时扫描 Steam 本地成就数据和各游戏库安装清单。每轮结束约 10 分钟后再次扫描。Steam 还没有下载成就数据的游戏，可能需要先启动游戏、打开成就页面并等待缓存更新。没有本地数据时插件无法提前翻译。网络失败会退避重试，已有译文仍可使用。单条超过 1200 字节的英文不发往翻译服务。

词库优先顺序为自定义译文、Steam 已有简中对照、可选的 Achievement Translator 简中缓存、自动补译。只按文字匹配，不同游戏的同名成就共用译文。译文与原文相同的专名可能仍显示英文。Steam 更新界面后可能需要适配。

## 纠正机翻或补充缺失词条

参照 example.json，将英文原文和中文写到插件目录的 `toast-local-cn.json`，用 UTF-8 无 BOM 保存并重启。标题和描述各写一条，注意大小写和标点。已有文件请合并条目。请勿上传个人缓存。

## 卸载与开发

停用插件，退出 Steam，移走 .star 文件即可。缓存、手动词库和离线标记可单独保留或移走。要重新补译，可在退出 Steam 后将缓存移到其他目录，再启动。

源码使用 Node.js 和 npm。运行 `npx --yes @steambrew/starlight@1.1.3 pack --release -o .` 编译。backend/main.lua 负责扫描、翻译与缓存，frontend/index.tsx 负责批次调度和弹窗替换。

## 本地检查

使用 Node.js 24 或更新版本运行 node tests/frontend.cjs，检查后台队列、重试和离线渲染。测试不调用 Steam 接口。

本机验证了《缺氧》游戏库成就列表、库详情页和 Steam 模拟通知。Shift + Tab 已接入相同的行翻译逻辑，仍待游戏内实测。Steam 社区网页成就不在本版适配范围内。
