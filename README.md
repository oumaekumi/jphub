# JPHub 日语自习室

[打开网站](https://oumaekumi.github.io/jphub/) · [五十音](https://oumaekumi.github.io/jphub/#kana) · [课程目录](https://oumaekumi.github.io/jphub/#catalog) · [课程设计](DESIGN.md)

JPHub 为中文母语者提供按课学习的日语自习网站。初版参考[人教社《新版中日交流标准日本语》第二版初级](https://www.pep.com.cn/products/jc/dwhytsh/201711/t20171107_1920490.shtml)上册的课序，使用独立编写的情境和练习。教材原文、扫描件和原版音轨均未打包。

## 开始学习

- 零基础先点「课程目录 → 五十音图」。切换平片假名，点按发音，使用手写板和辨音练习。入门速查中列出了助词、数字、时间和动词分组。
- 初级上册共 6 单元 24 课。每课 12 个核心词、12 个补充词、3 组语法与例句、1 段情景对话，接着是听说读写和随堂测验。各课会复用前面的词。
- 首页四项训练直接进入当前课的对应环节。顶栏的专项训练可跨课选择。按 `/` 或点放大镜搜索日文、假名、中文和课号。
- 在词条旁点星号收藏，按 1、3、7、14、30 天的间隔复习。错题会保留到重答正确。点头像可设置每日目标和语速，导出或导入 JSON 备份。

学习记录和短文保存在浏览器的 localStorage 中。不同浏览器、域名和设备不会互相同步。导入会在确认后覆盖当前进度。请不要把自己的学习备份提交至公开仓库。录音只在当前页面内回放，离开页面会释放录音。手写板笔迹也不会保存。音频为合成语音，朗读与写作采用自查，测验得分仅适用于本站练习。N4 至 N1 课程仍在规划。

## 运行与维护

网站使用原生 HTML、CSS 和 JavaScript，无须安装前端框架或构建工具。下载整个仓库后可打开 `index.html`，需保留 assets 目录。推荐通过 HTTPS 或 localhost 练习麦克风录音。本地预览也可在仓库根目录执行以下命令后访问 http://localhost:8000 。

```sh
python -m http.server 8000 --bind 127.0.0.1
```

GitHub Pages 使用 main 分支的根目录。采用相对静态资源路径和哈希路由，支持直接分享某一课的链接。更新时保留现有课号和词条顺序，以免打乱已有进度。提交前运行校验。

```sh
node --check app.js
node tools/validate.cjs
```

课程内容在 `course.js`，导航、交互与进度在 `app.js`，视觉样式在 `style.css`。音频按需从 `assets/audio/` 加载，`audio.js` 负责将日语文本映射到音频与发音提示。现有 MP3 可直接播放。修改朗读文本时，可在安装 Node.js 和 Python 3.12 的开发环境中重新合成。

```sh
python -m pip install pyopenjtalk-plus==0.4.1.post11 lameenc==1.9.0
node -e "require('fs').mkdirSync('.work',{recursive:true})"
node tools/speech.cjs
python tools/speech.py
node tools/validate.cjs
```

语音来源、授权及图片生成说明见 [CREDITS.md](CREDITS.md)。
