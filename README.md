# JPHub 日语自习室

[打开网站](https://oumaekumi.github.io/jphub/) · [五十音](https://oumaekumi.github.io/jphub/#kana) · [课程目录](https://oumaekumi.github.io/jphub/#catalog) · [课程设计](DESIGN.md)

JPHub 为中文母语者提供按课学习的日语自习网站。参考《新版中日交流标准日本语》第二版六册的课序和主题，使用独立编写的情境和练习。教材原文、扫描件和原版音轨均未打包。

[初级上册](https://oumaekumi.github.io/jphub/#catalog/1) · [初级下册](https://oumaekumi.github.io/jphub/#catalog/2) · [中级上册](https://oumaekumi.github.io/jphub/#catalog/3) · [中级下册](https://oumaekumi.github.io/jphub/#catalog/4) · [高级上册](https://oumaekumi.github.io/jphub/#catalog/5) · [高级下册](https://oumaekumi.github.io/jphub/#catalog/6)

## 开始学习

- 零基础先点「课程目录 → 五十音图」。切换平片假名，点按发音，使用手写板和辨音练习。入门速查中列出了助词、数字、时间和动词分组。
- 共 6 册、26 单元、104 课。点首页册名切换分册，在目录选择课程后，首页跟随最近进入的未完成课程。每课 12 个核心词、12 个补充或单元复习词、3 组语法与例句、1 段情景对话，接着是听说读写和随堂测验。按词条表记去重共 1,354 项。综合测验按册抽取 24 题，单元测验各 8 题。
- 首页四项训练直接进入当前课的对应环节。顶栏的专项训练可跨课选择。按 `/` 或点放大镜搜索日文、假名、中文和课号。
- 在词条旁点星号收藏，按 1、3、7、14、30 天的间隔复习。错题会保留到重答正确。点头像可设置每日目标和语速，导出或导入 JSON 备份。

学习记录和短文保存在浏览器的 localStorage 中。不同浏览器、域名和设备不会互相同步。备份为明文 JSON，包含写作内容，请勿提交到公开仓库。录音只在当前页面内回放，切到后台会停止录音，离开页面会释放录音。手写板笔迹也不会保存。音频为合成语音，朗读与写作采用自查，测验得分仅适用于本站练习。级别用于安排学习目标。现有材料为精讲和练习，备考 N1 还需补充大量词汇、自然语速长篇听读和限时训练。

## 学习记录与恢复

- 头像菜单支持导出和导入旧版 v1 备份。导入前检查格式、字段取值、课号、词条、日期和文件大小（最多 3 MB）。写入成功后才会切换进度。如需撤销，可在头像菜单选择「恢复上次记录」。本机只额外保留最近一次替换前的存档。
- 如果原记录损坏，网站会暂停保存并允许下载原文件。请先保留原文件，再导入有效备份。若浏览器禁止存储或空间不足，可导出本页记录，恢复存储条件后点「重试保存」。
- 如果另一标签页更改了记录，旧页面检测到差异后会暂停保存。请先导出需要保留的内容再刷新。没有自动合并功能，建议使用单个标签页学习。清除站点数据会一并删除本机恢复副本，请定期另存备份。
- 页面限制脚本、样式和图片来源，并只允许本站音频和本地录音回放。练习内容请勿填写密码、身份证号等敏感信息。设备或浏览器账户的其他使用者仍可能看到本机记录。

## 运行与维护

网站使用原生 HTML、CSS 和 JavaScript，无须安装前端框架或构建工具。下载整个仓库后可打开 `index.html`，需保留 assets 目录。推荐通过 HTTPS 或 localhost 练习麦克风录音。本地预览也可在仓库根目录执行以下命令后访问 http://localhost:8000 。

```sh
python -m http.server 8000 --bind 127.0.0.1
```

GitHub Pages 使用 main 分支的根目录。采用相对静态资源路径和哈希路由，支持直接分享某一课的链接。更新时保留现有课号和词条顺序，以免打乱已有进度。提交前运行校验。

```sh
node tools/check.cjs
```

发布检查使用 Node.js 22 或更高版本，涵盖页面资源、内容安全策略、课程数据、MP3 帧完整性和存档测试。若已经安装 Playwright 与 Chromium，可运行 `node tools/check.cjs --browser` 增加浏览器测试。使用已安装的 Edge 时可将环境变量 `JPHUB_BROWSER` 设为 `msedge`。测试使用临时浏览器和模拟麦克风。检查命令在本地运行，GitHub Pages 仍从 main 自动发布。

初级上册内容在 `course.js`，其余五册与分册元数据在 `library.js`，导航和交互在 `app.js`，备份校验与存储在 `progress.js`，视觉样式在 `style.css`。音频按需从 `assets/audio/` 加载，`audio.js` 负责将日语文本映射到音频与发音提示。现有 MP3 可直接播放。修改朗读文本时，可在安装 Node.js 和 Python 3.12 的开发环境中重新合成。若校验提示多余的音频文件，请先核对索引，将不再使用的录音移出发布目录后重新检查。

```sh
python -m pip install pyopenjtalk-plus==0.4.1.post11 lameenc==1.9.0
node -e "require('fs').mkdirSync('.work',{recursive:true})"
node tools/speech.cjs
python tools/speech.py
node tools/validate.cjs
```

语音来源、授权及图片生成说明见 [CREDITS.md](CREDITS.md)。
