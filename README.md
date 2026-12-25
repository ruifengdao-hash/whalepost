# 云鲸来信 · Whalepost

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/ruifengdao-hash/whalepost/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/ruifengdao-hash/whalepost/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

背着邮局的云鲸每年都会经过云镜湖。它落下了七封信，最后一封上写着你的名字。带上相机和小狐狸小柚，沿湖边的花径出发吧。

A whale carries a post office over Mirror Lake. Seven letters have slipped from the mailbag, including one addressed to you. Follow the red railway, glide between alpine meadows and send photographs back to the people who wrote them.

![云铃花坡上的旅行者和小柚望向云鲸与环湖列车](screenshots/1-cover.jpg)

## 开始游玩

双击 [game/index.html](game/index.html) 可以离线打开游戏，推荐使用开启硬件加速且支持 WebGL 2 的桌面浏览器。也可以在这个目录使用 Node.js 22.18 或更高版本启动本地服务。

```sh
node serve.ts --port 8436
```

打开 [中文版](http://127.0.0.1:8436/?lang=zh) 或 [English](http://127.0.0.1:8436/?lang=en)。按 L 切换语言。无需安装游戏依赖。

## 第一张照片

在云铃花坡按 **C** 举起相机。等幼鲸游到大鲸旁边，按 **P** 定格时间，再按 **空格** 拍摄。按 **Enter** 把照片放进相册。按 **J** 打开下一封信，可以自己前往，也可以跟随推荐路线。在红邮筒旁按 **E** 寄信。七封都寄出后，可以和小柚登上云鲸参加灯会。

## 操作手册

| 探索时 | 用法 |
| --- | --- |
| W / S | 按住 W 前进，单独按住 S 掉头并继续前进。Shift 加速。 |
| A / D 或 ← / → | 按住持续向左或向右转，同时前进。松开停止转向。仍按着 W 会沿最后的朝向直行。 |
| 空格 | 展开滑翔翼。按住上升，松开缓降。飞行中不按方向键也会向前滑行，按住 W 加快，E 切换快速下降。 |
| 鼠标 | 拖动环视，滚轮调整跟随距离。点地面自动行走，右键或方向键接管。 |
| E | 对话、寄出明信片、上车或下车。列车离站后可从车上展开滑翔翼。 |
| M / J / B | 地图、旅行来信、相册。在地图点地名或任意地点可预览和选择步行路线。 |
| T / N / H | 选择光线、开关声音、隐藏或恢复界面。 |
| Esc | 打开旅行手册或返回上一页。可切换自由视角、画质、语言或回到花坡。 |
| 触屏 | 左侧摇杆选方向，按住右下方滑翔按钮升高，松开缓降。两根手指可同时操作。 |

只按空格就能向前起飞。松开所有键，滑翔翼会沿最后的航向缓慢前进并下降。松开 W 后会逐渐减速到约 4.35 米每秒。在湖上降得很低时会贴水前行，转向岸边即可落地。遇到桥梁或高处障碍，可以按住空格越过。移动中左下角会显示已按住的方向键。

| 取景时 | 用法 |
| --- | --- |
| C / Esc | 收起相机。空中取景时会暂时稳住机位，收起相机后继续飞行。 |
| 拖动或方向键 / 滚轮 | 选择构图、改变焦距。WASD 可以微调位置。 |
| R / F | 寻找委托主体、呼唤小柚。在列车任务的推荐位置按 R 可以等车。 |
| V / Q | 自拍、切换四种滤镜。 |
| P / G | 定格时间、开关九宫格。 |
| 空格或 Enter | 拍照。审片时按 Enter 收进相册，按 R 重拍。 |

![夕阳下展开滑翔翼，越过小镇钟楼和湖面](screenshots/2-flight.jpg)

## 旅途中的收藏

地图有十处目的地和三个可乘车的车站。七封信各有一种特别构图。红水塔、橘子摊和白帆还藏着三枚旅行邮票。相册会记录 18 种拍摄主体与 12 枚邮票的收集进度。明信片可以写上一句话、挑选邮票并下载为 JPEG。

进度和相册会保存在当前浏览器的本地存储中。直接打开文件、使用不同网址和更换浏览器可能会使用不同的存档。原尺寸照片在下一次按快门或关闭页面前可直接下载，相册长期保留压缩副本。存储空间不足时可以继续玩并将照片下载到本机。寄信只发生在游戏里。

![岛屿旅行地图和从花坡前往神社的推荐步行路线](screenshots/3-map.jpg)

## English quick start

Open [game/index.html](game/index.html) in a WebGL 2 browser or run the local server above. Press **L** for English. Press **C** at the first overlook, **R** to find the whale, **P** to freeze a moment, **Space** to shoot and **Enter** to keep the print. Open **J** to read the next letter. Post any number of replies at a red box with **E**.

Hold **W** to move and **A / D** to keep turning as you travel. **S** turns you around. Hold **Space** to climb, release it to descend. Glide forward hands-free or hold **W** for speed. Press **C** in flight to stabilize the viewfinder. Explore the map with **M**, wait for a different light with **T**, and try **V** for a portrait with Pip. **B** opens the album. Save a full-size photograph before your next exposure or reload. The journal keeps smaller local copies.

![飞过神社月亮的白鹤，取景框已识别绯灯神社](screenshots/4-finder.jpg)

## 运行测试与构建

在项目目录用 Node.js 22.18 或以上版本运行。以下为 PowerShell 示例。

```powershell
$env:MAKEFUN_OUTPUT_DIR = "out"
node main.ts
node --test tests/game.test.cjs tests/entry.test.ts tests/review.test.ts
```

构建目录包含可直接打开的 `game/`、四张截图和 `dossier.json`。评审工具按规则截取源码摘要，完整游戏文件独立保留。截图可以通过 [shots.json](shots.json) 中的查询参数在 1280 × 720、像素比 1 下复现。等待 `window.__shotReady` 后截图，预览模式不会读写个人存档。

如需把游戏带到另一台电脑，构建完成后运行 `node review/portable.ts "../Whalepost.html"`。它把绘图代码、插画、样式和音乐装入一个文件。选择新文件名即可保留前一次导出。存档保存在浏览器本机，导出不包含个人照片。

The [verification guide](REVIEW.md) covers the offline Chrome replay, the full seven-letter journey, the portable export and local validation of a previously recorded session. Building and playing use no third-party runtime packages.

- [game/src/travel.js](game/src/travel.js) 和 [game/src/controls.js](game/src/controls.js) 管理按键计时、转向、滑翔、列车及追随镜头。
- [game/src/island.js](game/src/island.js) 和 [game/src/atlas.js](game/src/atlas.js) 让地形、地图和步行路线共用地势与障碍数据。
- [game/src/renderer.js](game/src/renderer.js) 使用 WebGL 2 绘制场景和检测实际入镜的主体。软件渲染时简化移动预览，拍照时使用完整光照。
- [game/src/letters.js](game/src/letters.js)、[game/src/darkroom.js](game/src/darkroom.js) 和 [game/src/postcards.js](game/src/postcards.js) 管理委托、构图、存档与本地明信片。
- [ART.md](ART.md) 记录图像和音乐资产的来源与创作提示。

[MIT License](LICENSE) · [make.fun](https://make.fun/bounty/best-open-world-game-20261224-0000)
