# 蛙功（奶蛙神功）

[English](README.md)

一个 WebGL + Web Audio 做的互动练功小游戏：蛙师父教你接掌，另有一个 2.5D 新宿对决擂台。

![蛙功：在金色流体里蓄气，再接住蛙师父的掌](docs/demo.gif)

**在线试玩：**[fluid.tsibec.com](https://fluid.tsibec.com/)（线上只有接掌模式，擂台要本地打开）。记得开声音。

## 玩法

- **接掌模式（`index.html`）**：连点蓄内力，金色流体是实时 WebGL 模拟（`webgl-fluid.js`）；接住 6 种特殊掌法，收集 8 枚印章，还有每日武考。
- **2.5D 擂台（`shinjuku.html`）**：横版蛙蛙格斗（打电脑或本地双人），有领域展开、黑闪金环，音效全部用 Web Audio 现场合成。
- **零外部依赖**：纯 HTML/CSS/JS，加几张轻量 WebP 精灵图，声音全是程序生成，不用任何音频文件。

## 本地打开

```bash
python3 -m http.server 8080 --directory site
```

打开 `http://localhost:8080/`（加 `?preview=1` 有调试面板）。

## 许可

MIT（见 `LICENSE` 和 `site/webgl-fluid.LICENSE.txt`）。
