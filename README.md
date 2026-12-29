# yuye-reader

裕野的独立阅读版。进入 [博客首页](https://kangjunshu.github.io/yuye-reader/) 或 [阅读设置](https://kangjunshu.github.io/yuye-reader/settings.html)。这里的发布范围仅限这个仓库的 GitHub Pages，原博客与主站独立维护。

- [读者使用指南](USAGE.md) 介绍找文章、看原图、阅读偏好和留言。
- [主题使用规范](THEME.md) · [排版实样与代码复制](https://kangjunshu.github.io/yuye-reader/theme.html) · [正文样板](https://kangjunshu.github.io/yuye-reader/theme.html#part-15)
- [写作规范与维护手册](MAINTENANCE.md) 说明如何发文、换封面、同步各入口、排查故障和回退。AI 接手前请完整阅读。
- [网页手册](https://kangjunshu.github.io/yuye-reader/guide.html) 收录读者指南与维护手册，主题规范单独成页。在阅读设置的「使用与维护」下可以直接跳到对应章节。

## 本地运行

使用 Python 3.9 或更新版本，在仓库根目录执行 `python3 -m http.server 8080 --bind 127.0.0.1`，打开 http://127.0.0.1:8080/ 。页面直接使用静态文件，无需安装前端依赖。相册、部分正文图片和评论依赖外站。

修改手册后执行 `python3 handbook.py`，将更新的 guide.html、theme.html 和对应 Markdown 一起提交。执行 `python3 handbook.py --check` 检查手册同步、文章索引和站内引用。

## 维护说明文档

- 修改读者操作说明用 USAGE.md，修改发布与排障流程用 MAINTENANCE.md，调整文章组件、设计基准与示例用 THEME.md。页面公共部分来自 settings.html。请勿单独编辑生成的 guide.html 和 theme.html。
- 规范中的第 4 至 10 节使用受限 HTML 实样。新增示例时检查 handbook.py 中 Example 的标签与属性范围，保留唯一锚点和可访问的本地图片。第 14 节的 JSON 示例与 data.js 中的实际记录核对。若该文改稿、改名或更换封面，记得更新这一条和相应的示意代码。
- 在提交前运行 `python3 handbook.py` 和 `python3 handbook.py --check`。新增组件还需在手机与桌面实测。测试要覆盖复制受限时手动选择代码的路径。
