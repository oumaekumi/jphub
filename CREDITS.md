# 素材与署名

课程编排参考[人民教育出版社的第二版初级书目](https://www.pep.com.cn/products/jc/dwhytsh/201711/t20171107_1920490.shtml)。JPHub 为独立编写的学习网站，与出版社无隶属关系。

## 官方问题集

出典　日本語能力試験公式ウェブサイト(https://www.jlpt.jp/)

[国際交流基金、日本国際教育支援協会的《日本語能力試験公式問題集》及第二集](https://www.jlpt.jp/samples/sampleindex.html)，分别于 2012 年和 2018 年出版。按[网站政策第 1 条第 4 款](https://www.jlpt.jp/e/policy.html)在本免费日语教学网站中标注出处并复制允许使用的原页。原权利人保有版权。公开源码或下载资料不改变这些使用条件。收费使用、改编和另行分发前请核对官网许可。

- `assets/official` 存放原版试题页和听力文字稿的 WebP 渲染件，文件名保留版次、级别、科目和 PDF 物理页码。索引按正答表分组，去除听力例题，保留分支小题。两辑来源可从站内按科目打开，如 [N5 第一辑正答表](https://www.jlpt.jp/samples/sample2012/pdf/N5answer.pdf) 和 [N1 第二辑正答表](https://www.jlpt.jp/samples/sample2018/pdf/N1answer.pdf)。
- N1 语法第 7 大题、N1 与 N2 读解的非信息检索部分由官方原卷提供。本站没有复制这些卷面或任何官方听力音轨。官方外链维护期间可能不可用。用户可在浏览器选取本地音频，不上传或保存在学习备份中。
- 官方试题、站内模拟题、对话及题卡界面均有各自的出处。JPHub 与主办方没有隶属关系。

## 互动对话插画

`assets/cast.png` 是使用 ImageGen 为 JPHub 生成的四人透明立绘图集，含两位大学生和两位职业人士。网页用 CSS 选择人物，SVG 背景与日文气泡由 `scenes.js` 绘制和排版。角色对话使用原课件的合成音频。

## JLPT 备考资料

- [OpenJLPT](https://github.com/evanclan/OpenJLPT/tree/cc55e75f14e911fa2ad6eb4d6fdfdf93e8779c40) 的词汇、汉字和语法经过筛选、字段重排、读音整理、增加中文释义与补充词条。含 EDRDG 的 JMdict、KANJIDIC2 数据，Jonathan Waller 等人的分级及 Tatoeba 例句。例句可从词卡按编号回到贡献页。词典及语法改编数据沿用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)，详见[上游完整署名](assets/prep/notice/OpenJLPT.md)及[许可](assets/prep/notice/OpenJLPT.txt)。这些学习分级未经 JLPT 主办方认定。
- 补充词汇及译文参考 [Japanese-Chinese-thesaurus](https://github.com/lxl66566/Japanese-Chinese-thesaurus/tree/efa75deba396a5cd43d532d8a71dfca961b944af)（The Unlicense）及 [jamdict-cn](https://github.com/5945ggh/jamdict-cn)（[MIT](assets/prep/notice/jamdict-cn.txt)），进行了读音与条目匹配，部分采用手工补译。多义词需结合语境判断。
- [KanjiVG](https://github.com/KanjiVG/kanjivg/tree/9b39713b8901dbd8ac7fc69d27935168e3e44553) © Ulrich Apel。提取 2,383 字的笔画路径并重绘，笔顺库沿用 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)，见[原许可](assets/prep/notice/KanjiVG.txt)。
- 真人原声来自 [Tatoeba](https://tatoeba.org/ja/downloads) 与 [LibriVox](https://librivox.org/)。文学原声由 ekzemplaro 朗读，分段与时间标注来自 Katsuya Iida 的 [Kokoro Speech Dataset](https://github.com/kaiidams/Kokoro-Speech-Dataset)。[逐条署名与原始链接](assets/prep/notice/voices.md)涵盖听写、长篇原声和模考引用的录音。**99 条 Tatoeba 录音采用 CC BY-NC 4.0，限非商业使用。** 其他素材的许可不能覆盖这一限制。

## 合成日语音频

课件、词汇读音及模考中的合成语音由 pyopenjtalk-plus 和 HTS Voice "Mei" (mei_normal) 合成。音频经过读音调整、剪裁静音、响度归一和 MP3 编码。Mei 由 MMDAgent Project Team 发布。Copyright © 2009–2013 Nagoya Institute of Technology, Department of Computer Science. [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/) · [MMDAgent](https://www.mmdagent.jp/). 本仓库包含合成后的朗读，不分发引擎和模型本体。

## 网站插画

以下为内置 ImageGen 工具制作的两张原创插画。生成后转为 WebP，练习图按四个区域在 CSS 中显示。

### assets/coast.webp

Use case: illustration-story. A beautiful full-bleed EXTRA-WIDE PANORAMIC illustration for the horizontal masthead of a premium Japanese learning app. 3:1 landscape aspect ratio. Sunny nostalgic coastal railway in Kamakura in spring, a charming vintage teal-green and cream Japanese Enoden commuter train in three-quarter front view traveling toward the left, on coastal tracks in the lower RIGHT quadrant; the front of the train is centered at x=76%, y=61%, with the carriages extending off right. Fine overhead wires, railroad poles at far right, a dark striped railway crossing signal, seaside railing, grassy verge with little warm yellow wildflowers. Beyond, sparkling turquoise-blue sea, white surf, distant town, layered blue mountains, a single snow-capped Fuji in hazy distance located around x=59%, y=42%, a few tiny white gulls, soft billowing cumulus and light blue sky. Pink cherry blossoms framing the top right corner. Strong Japanese vintage illustrated travel poster meets lush hand-painted 2D anime background, crisp confident ink details, beautiful matte gouache print with very subtle natural paper grain. A serene yet vibrant palette of muted aquamarine, ocean blue, sage, dark pine greens, warm ivory, touches of vermilion and sakura. IMPORTANT LAYOUT: entire LEFT 35% is warm light ivory empty paper negative space, softly blended naturally through misty sky into art toward the center, for text to be applied by designer. No objects, trees or lines on the left third. Most detail and contrast in RIGHT half. Main scene fits middle 75 percent vertically to allow banner crop. NO writing, no typography, no labels, no UI, no frames, no borders, no watermark, no people.

### assets/skills.webp

Use case: illustration-story. A square 1:1 sprite sheet for a Japanese learning platform. Exactly four separate beautiful Japanese stationery spot illustrations, centered one per quadrant, equal 2x2 grid on PURE WHITE background, with NO drawn grid, NO borders, no cast shadow, no gradients behind objects. Each fits comfortably within its quadrant with white margin around it on every side, four subjects same size. Top left: a single coral red over-ear headphone set, slightly tilted, with two tiny red music notes. Top right: a single turquoise green retro studio microphone on a short stand, three-quarter view, two small mint sound marks. Bottom left: a single OPEN book with a cobalt blue cover, cream pages, small red bookmark ribbon, perspective, two little blue sparkle marks. Bottom right: a single golden yellow wooden pencil diagonally across a cream notepad with ochre spiral and a couple orange motion marks. Richly drawn, tactile, delightful vintage midcentury Japanese travel guide spot art. Thin nuanced slightly irregular dark ink outlines, gouache brush shading, very fine grain, fresh saturated colors, handmade yet pristine. Simple bold silhouettes, readable small at 80px. No lettering, no text, no logos, no labels, no figures.
