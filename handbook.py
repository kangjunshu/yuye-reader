"""Build the reading guide, or check the working tree. Python 3.9+, no dependencies."""
from html import escape
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import json
import sys

root = Path(__file__).resolve().parent
def read(name):
    return (root / name).read_text(encoding="utf-8")

def section(name, key):
    blocks = read(name).strip().split("\n\n")
    title = escape(blocks.pop(0).removeprefix("# "))
    toc, body = [], []
    for block in blocks:
        if block.startswith("## "):
            label = escape(block[3:])
            anchor = key + "-" + str(len(toc) + 1)
            toc.append(f'<a href="#{anchor}">{label}</a>')
            body.append(f'<h2 id="{anchor}">{label}</h2>')
        else:
            body.append(f'<p>{escape(block)}</p>')
    github = "https://github.com/kangjunshu/yuye-reader/blob/main/"
    return (
            f'<section id="{key}"><h1>{title}</h1><nav aria-label="{title}">' +
            "".join(toc) + "</nav>" + "\n".join(body) +
            f'<div class="sources"><a href="#{key}">本节目录</a><a href="settings.html">阅读设置</a>'
            f'<a href="{github}{name}">GitHub 原文</a></div></section>')

before, rest = read("settings.html").split("<main ", 1)
after = rest.split("</main>", 1)[1]
guide = (before.replace("<title>阅读设置", "<title>使用与维护") +
         '<main class="wrap handbook">' + section("USAGE.md", "read") +
         section("MAINTENANCE.md", "maintain") + "</main>" + after)

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids, self.links = set(), []
        self.feed(read(path))
    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        if "id" in data:
            self.ids.add(data["id"])
        for attr in ("href", "src"):
            if data.get(attr):
                self.links.append(data[attr])

def check():
    errors = []
    if read("guide.html") != guide:
        errors.append("Run python3 handbook.py to refresh guide.html")
    pages = {p.name: Page(p) for p in root.glob("*.html")}
    for name, page in pages.items():
        for link in page.links:
            url = urlsplit(link)
            if url.scheme or url.netloc:
                continue
            dest = unquote(url.path) or name
            if dest == "./":
                dest = "index.html"
            if not (root / dest).exists():
                errors.append(f"{name}: missing {dest}")
            elif url.fragment and dest in pages and unquote(url.fragment) not in pages[dest].ids:
                errors.append(f"{name}: missing anchor {link}")
    raw, covers = read("data.js").split(";const covers=")
    posts = json.loads(raw.removeprefix("const posts="))
    names = {p["n"] for p in posts}
    if len(names) != len(posts) or not set(json.loads(covers.strip().rstrip(";"))) <= names:
        errors.append("Duplicate post or unknown hero")
    for post in posts:
        path = post["n"] + ".html"
        if path not in pages:
            errors.append(f"Missing article {path}")
        for index in ("latest.html", "shelf.html", "archives.html", "categories.html", "tags.html"):
            if path not in pages[index].links and (index != "tags.html" or post["tags"]):
                errors.append(f"{index}: missing {path}")
        if post["img"] and not (root / post["img"]).is_file():
            errors.append("Missing cover " + post["img"])
    if errors:
        sys.exit("\n".join(errors))
    print(f"OK: {len(posts)} articles, {len(pages)} pages, handbook up to date")

if __name__ == "__main__":
    if "--check" in sys.argv:
        check()
    else:
        (root / "guide.html").write_text(guide, encoding="utf-8")
