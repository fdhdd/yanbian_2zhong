# 雪落二中

吉林省延吉市延边第二中学的冬日 3D 漫游。站在操场上，可以沿着跑道看雪，走上旗台两侧的长阶，回头望向球场。

![从跑道望向教学楼和旗台](教学楼长阶.jpg)

## 冬日同游 · 多人版

[下载多人版 ZIP](https://github.com/fdhdd/yanbian_2zhong/raw/refs/heads/main/snow-online.zip) · [源码、测试和手动部署说明](online/README.md)

主机安装 Node.js 24 后完整解压，双击「本机体验.cmd」或「局域网同游.cmd」。首页显示在线人数和延吉当地时间。进入常驻校园可随时重逢，校园不限时，最多 100 人，留言和雪人会在重启后保留。也可另开 60 分钟的临时房。没有语音。本地游玩时需要保持主机和服务运行。

### 自由堆雪人

点「堆雪人」→「＋ 新建雪人」，给雪人取名、选装扮、写寄语，在操场上选块空地。可以独自完成，也能邀请同伴接力。每人最多 3 个，校园共 200 个。加入毕业班后可勾选「班级纪念」。

![冬日操场上的三位雪人](online/docs/snowfield.jpg)

### 毕业班级

在常驻校园入口勾选「加入毕业班」，填写毕业年份和班级代号。进入后点顶部「班级」，可以邀请同学、回教室选座、查看返校簿、写纪念册和拍班级毕业照。班级按自填代号匹配，没有身份认证，请使用昵称。

![毕业班教室](online/docs/classroom.jpg)

![百人同场模拟合影](online/docs/hundred.jpg)

## 从校门走到操场

底部导航可切换到[正门](正门.jpg)、[西门](西门.jpg)和[单杠旁](单杠.jpg)。从正门校名石旁的通道绕过红色雕塑，穿过篮球场就能到跑道。西门中央的通道也连接操场。两座校门和器械区参考了访客提供的三张照片，方位、尺寸和冬季植被为近似还原。

![西门雪景](西门.jpg)

## 打开单人场景

[下载整个项目](https://github.com/fdhdd/yanbian_2zhong/archive/refs/heads/main.zip) 后解压，用支持 WebGL 的浏览器打开 `index.html`。页面已内嵌渲染库和贴图，离线也能漫游。单独下载 [index.html](https://raw.githubusercontent.com/fdhdd/yanbian_2zhong/main/index.html) 并保存到本地也可以。

| 操作 | 效果 |
| --- | --- |
| 拖动鼠标或滑动屏幕 | 环顾四周 |
| 滚轮 | 调整视野 |
| WASD、Shift | 行走、加速 |
| 1 至 5 | 跑道、中圈、球门、篮球场、长阶 |
| 6、7、8 | 正门、西门、单杠 |
| R、H | 开关自动环视、隐藏或恢复界面 |

右上角的雪花按钮可以切换雪量。音乐按钮提供 C418《[Sweden](https://music.apple.com/us/album/sweden/1867885113?i=1867885632)》约 30 秒的 Apple Music 在线试听，需联网，链接可用性取决于平台。也可以选择自己的本地音频循环播放。仓库不含原声录音。

## 文件

- [延边二中.zip](延边二中.zip) 内含静态模型 `延边二中.glb`，解压后可导入 Blender。动态飘雪、实时反射、行走和配乐由网页实现。
- [操场雪景](操场雪景.jpg) 和 [教学楼长阶](教学楼长阶.jpg) 是 3840 × 2160 的渲染图。
- [compare.html](compare.html) 可在本地拖动分界线，对比两版场景。旧版使用缩小的预览图，适合对比光影和构图。
- [src](src) 包含建模与渲染代码、页面模板、贴图、导出工具及依赖声明。

![操场视角](操场雪景.jpg)

## 修改与重建

编辑 `src/main.js`、`src/entrances.js`、`online/world.mjs` 或 `src/index.tpl` 后，在仓库根目录运行以下命令。生成网页只需 Python 3 标准库。

```sh
python src/build.py
```

如需从网页重新导出 GLB 和五张 4K 图，用 Node.js 20 或以上版本和 Microsoft Edge 执行以下命令。导出会覆盖同名图片及根目录的 GLB，保留原 ZIP。最后一步将更新后的图片写入对比页。

```sh
cd src
npm install
npm run export
cd ..
python src/build.py
```

## 参考与素材

校园布局参考[延边新闻网航拍](https://www.ybrbnews.cn/content/2025-11/13/142_744754.html)及[中山大学海洋科学学院校友文章中的操场照片](https://marine.sysu.edu.cn/article/6517)。部分楼体尺寸、台阶级数、周围街景和冬季照明为艺术估算。

- Three.js r160，见 [MIT 许可证](src/three.LICENSE)。
- 天空和积雪法线来自 Poly Haven 的 [Ingwe Beach Dusk](https://polyhaven.com/a/ingwe_beach_dusk) 与 [Snow 02](https://polyhaven.com/a/snow_02)，使用 CC0 许可。
