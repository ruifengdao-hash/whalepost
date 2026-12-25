# 云鲸来信的复现与预检

想在新电脑上试玩，直接打开 `game/index.html`。以下步骤供维护者在发布前复核素材、交互和参赛资料。所有命令在本项目根目录运行。构建、试玩和预检彼此独立，均不会发起参赛。

## 1. 构建并核对输出

使用 Node.js 22.18 或更新的版本。在 PowerShell 中执行以下命令。

```powershell
$env:MAKEFUN_OUTPUT_DIR = "out"
node main.ts
node --test tests/game.test.cjs tests/entry.test.ts tests/review.test.ts
```

在 macOS 和 Linux 上用 `MAKEFUN_OUTPUT_DIR=out node main.ts` 构建。评审环境没有指定路径时，入口写入 `/output`。

构建前会检查四张照片的尺寸、文件名、重复内容和预览参数。HTML、样式表、脚本和音乐引用按文件位置解析，检查大小写和目标文件。运行时产生的请求由下一步的真实浏览器检查。

构建后用原版 `vendor/makefun-game.ts` 从复制出的文件再次生成评审材料。两次结果必须逐字节相同。如果目标目录有其他文件，程序会停下并列出冲突项。保留旧目录，改用新的空目录即可单独构建。正式预检读取根目录下的 `out/`。

## 2. 离线复现截图和游戏流程

浏览器测试使用额外的本地 Playwright 和桌面 Chrome，构建入口和游戏都不需要这两个测试依赖。测试在全新浏览器环境里打开本地文件，不连接已有浏览器。默认不会更新截图或覆盖相册。

如果 Playwright 已全局安装，PowerShell 可这样运行完整测试。

```powershell
$env:NODE_PATH = (npm root -g)
$env:WHALEPOST_JOURNEY = "1"
$env:WHALEPOST_EXACT = "1"
$env:WHALEPOST_PORTABLE = "../Whalepost-preview.html"
node review/portable.ts $env:WHALEPOST_PORTABLE
node --test tests/browser.cjs
```

导出路径已有文件时请另选名称。完整试玩会按正常速度走完七封信，耗时数分钟。查看各测试的名称可以定位失败的操作。

| 环境变量 | 作用 |
| --- | --- |
| `WHALEPOST_BUILD` | 指向另外一个已构建的目录。相对路径从项目根目录计算。 |
| `WHALEPOST_BROWSER` | 选择 Playwright 支持的本机浏览器通道，默认 `chrome`。 |
| `WHALEPOST_JOURNEY=1` | 依次步行到七处取景点，选择光线、拍照、寄信并从鲸背起飞。 |
| `WHALEPOST_PORTABLE` | 附加检查指定的单文件版，包括离线音乐、原图导出和保存。 |
| `WHALEPOST_EXACT=1` | 要求四个浏览器 JPEG 的哈希与仓库逐一相同。 |
| `WHALEPOST_SOFTWARE=1` | 用软件渲染检查低配置预览。画质策略会改变，不适合基准截图对比。 |

不同显卡、字体和 Chrome 版本可能改变渲染结果。不设严格比对时，测试会为字节不同的图片报告平均通道误差、变化像素比例与局部最大误差。需要确认原件时请使用严格模式。模拟触摸用于检查双指输入和旋转布局，不能代替实体手机的性能测试。

## 3. 对照开发记录

先确认 Git 工作区干净，且当前提交就是要检查的版本。用本场比赛官方 kit 的 `bundle` 命令从开发工具原生会话生成压缩包。保留参与制作的真实会话和必要上下文，不要编辑会话文件。将压缩包保存在仓库外的私人目录。原生会话可能包含私人信息，发送给任何人之前应检查 kit 的脱敏结果。

设置 `$kit` 为已解压的本场官方 kit 目录，`$bundle` 为会话包的完整文件名。先运行官方命令，保留它给出的具体原因和退出状态。

```powershell
$sha = git rev-parse HEAD
node "$kit/cli/makefun.mjs" check --kit $kit --repo . --commit $sha --transcripts $bundle
```

下面的复核工具还会对照 Git 文件、构建产物、四张图片和压缩包清单。需要系统能运行 `git` 和 `tar`。它只读会话包，逐项计算摘要，随后调用同一个官方检查命令。只使用从 make.fun 获取并确认来源的 kit。

```powershell
node review/verify.ts --kit $kit --bundle $bundle --json
```

默认在本地复核。如要验证 GitHub 的公开可见性、主页、主题、默认分支和文件树，在最后追加 `--github`。这会对公开仓库执行两次不带凭据的读取，不上传本机文件。

退出码 0 表示复核通过，1 表示有失败项或缺少必需的通过项，2 表示核验过程未能完成。检查会把 `pass`、`fail`、`skip`、`submission` 四类结果分别列出。平台的账户归属、签名和重复作品等最终判定仍在正式提交环节完成。
