# Toast Local CN · Steam 成就通知汉化 1.0.0 测试版

在 Steam 显示成就通知时，用本地词库替换英文标题和描述。插件不请求网络，不写入成就进度，也不改游戏文件。只处理 Steam 通知，游戏自己绘制的弹窗不在范围内。

**[下载 v1.0.0 测试版](https://github.com/kuqiwwwwyzcol-bit/toast-local-cn/releases/tag/v1.0.0)** · [反馈问题](https://github.com/kuqiwwwwyzcol-bit/toast-local-cn/issues)

只需下载 `toast-local-cn.star`，无需编译。ZIP 另含安装说明、示例和源码。

> 社区版已在 Windows 上验证自动加载本地词库。实际模拟跳杯使用的是内置词库的个人版，社区版仍需更多实机反馈。插件不附带整库译文，也不会在线翻译缺失条目。

## 安装
1. 适用于 Windows 版 Steam，测试环境为 Millennium 3.10.0。需自行安装第三方框架 Millennium（https://github.com/SteamClientHomebrew/Millennium）。本插件为未签名社区插件。
2. 完全退出 Steam，将 toast-local-cn.star 复制到 Steam 安装目录下的 millennium\plugins 文件夹。无需复制源码。若装过 toast-zh，请先停用，避免重复替换。
3. 启动 Steam，在 Millennium 插件设置中启用“成就通知汉化”，按提示重启。保持 Steam 成就通知开启。
4. 词库启动时加载一次。更新游戏、缓存或译文后请重启 Steam。卸载时停用插件，退出 Steam 后移走其 .star 文件即可。

## 词库
自动读取 Steam 的 appcache/stats/UserGameStatsSchema_*.bin 中的英文和简体中文对照，也会补充已安装的 Achievement Translator 在 millennium/plugins/achievement-translator-cache 中生成的简中缓存。没有缓存也能运行。只有英文、没有对应译文时保留英文。

要为英文游戏补充译文，将 example.json 复制到 millennium/plugins，重命名为 toast-local-cn.json。以 UTF-8 无 BOM 保存。已有词库时请合并条目，不要覆盖。左侧为英文原文，右侧为中文。标题与描述各占一条，大小写与标点须匹配。自定义译文优先。词库按文本匹配，不同游戏的同名成就共用译文。仅分享自己有权分发的译文，勿上传个人缓存。

## 验证和反馈
可在现有通知中心查看保留的成就通知。缺少中文时先检查原文与词库、是否启用插件及重启。Steam 更新后页面类名可能改变。反馈时附 Steam 和 Millennium 版本、游戏 AppID、原文与预期译文，请遮挡账户信息。实机验证了词库加载，未覆盖所有游戏及大屏模式。

## 开发
使用 Node.js 和 npm，在源码目录运行 npx --yes @steambrew/starlight@1.1.3 pack --release -o . 生成插件。backend/main.lua 负责本地词库，frontend/index.tsx 负责通知文字替换。修改后可用已有成就通知检查，避免调用解锁接口。

