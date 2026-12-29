# yuye-reader

裕野的独立阅读版。进入 [博客首页](https://kangjunshu.github.io/yuye-reader/) 或 [阅读设置](https://kangjunshu.github.io/yuye-reader/settings.html)。这里的发布范围仅限这个仓库的 GitHub Pages，原博客与主站独立维护。

- [读者使用指南](USAGE.md) 介绍找文章、看原图、阅读偏好和留言。
- [写作规范与维护手册](MAINTENANCE.md) 说明如何发文、换封面、同步各入口、排查故障和回退。AI 接手前请完整阅读。
- [网页手册](https://kangjunshu.github.io/yuye-reader/guide.html) 与以上两份 Markdown 同源。在阅读设置的「使用与维护」下可以直接跳到对应章节。

## 本地运行

使用 Python 3.9 或更新版本，在仓库根目录执行 `python3 -m http.server 8080 --bind 127.0.0.1`，打开 http://127.0.0.1:8080/ 。页面直接使用静态文件，无需安装前端依赖。相册、部分正文图片和评论依赖外站。

修改手册后执行 `python3 handbook.py`，将更新的 guide.html 和 Markdown 一起提交。执行 `python3 handbook.py --check` 检查手册同步、文章索引和站内引用。
