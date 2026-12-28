# 窑窑领先 · 数字陶瓷工坊

[进入陶坊](https://rosaliewangfff.github.io/yaoyaolingxain/) · [顾客委托](https://rosaliewangfff.github.io/yaoyaolingxain/#orders) · [自由创作](https://rosaliewangfff.github.io/yaoyaolingxain/wheel.html) · [纹样图鉴](https://rosaliewangfff.github.io/yaoyaolingxain/#book) · [展位体验](https://rosaliewangfff.github.io/yaoyaolingxain/booth.html) · [我的窑藏](https://rosaliewangfff.github.io/yaoyaolingxain/archive.html)

从一团泥开始，捏出器形，为不同部位搭配釉色和纹样，最后揭窑看成品。电脑和手机竖屏都可以玩，请使用支持 WebGL 2 的浏览器。

## 第一次进陶坊

- **顾客委托**　拖动样品查看细节，点开侧边样图查看细节。保留顾客想要的器型与主纹，配色、位置和辅纹由你决定。交付后获得铜钱，逐步解锁纹样。自由创作共享解锁进度。
- **自由创作**　选择器型，横拖推拉泥坯，在空白处拖动旋转视角。手机竖屏上釉时，把左侧纹样拖到器身，高亮后松手。轻点器身部位，再点色卡即可设置该部位的底色。釉色图鉴共 60 款，含艺术拟色与窑变色。拖动器物可旋转查看。电脑端先选部位，再选纹样与底色。开窑前可调整窑炉、气氛、保温和冷却。
- **纹样图鉴**　按朝代浏览 96 款重绘纹样，查看介绍与馆藏参考。网页端可打开馆藏原链接。
- **展位体验**　每轮约 8 分钟，不倒计时。器形、纹样和配色综合达到 70 分即可达标，所有成绩都可以登记。可换人重开，在同一浏览器另开[今日匠人榜](https://rosaliewangfff.github.io/yaoyaolingxain/booth.html?board=1)查看成绩。

作品、解锁进度和榜单保存在当前浏览器中。切换设备、浏览器或站点域名不会自动同步。清除站点数据前请留意存档。

[English guide](JUDGE_GUIDE.md)

## 本地运行

使用 Node.js 22.12+ 和 pnpm，在仓库根目录执行以下命令。

```sh
pnpm install
pnpm run validate
pnpm run build:web
pnpm exec vite preview --host 127.0.0.1 --port 4173
```

打开 http://127.0.0.1:4173/ 。网页构建输出到 `dist/`，可部署到根目录或子目录。GitHub Pages 从 `gh-pages` 分支根目录发布。

百度离线版使用 `pnpm run build:baidu` 构建到 `dist-baidu/`，保留馆藏出处文字，关闭外部跳转和自定义输入。
