"""Build the reading guide, or check the working tree. Python 3.9+, no dependencies."""
from html import escape
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import json
import sys
import re

root = Path(__file__).resolve().parent
def read(name):
    return (root / name).read_text(encoding="utf-8")

# Render only the small Markdown subset used in THEME.md. Example source
# always stays escaped. Live examples use a restricted HTML vocabulary.

def inline(text):
    safe = escape(text)
    def replace(m):
        code, bold, label, url = m.groups()
        if code:
            return f"<code>{code}</code>"
        if bold:
            return f"<strong>{bold}</strong>"
        url = {"MAINTENANCE.md":"guide.html#maintain",
               "https://kangjunshu.github.io/yuye-reader/theme.html":"theme.html","THEME.md":"theme.html"}.get(url,url)
        return f'<a href="{url}">{label}</a>'
    return re.sub(r"`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\(([A-Za-z0-9./:_-]+)\)", replace, safe)

class Example(HTMLParser):
    allowed = set("h2 h3 p br strong em code pre blockquote cite figure img figcaption ul ol li details summary table caption thead tbody th tr td div a span small sup".split())
    def handle_starttag(self, tag, attrs):
        if tag not in self.allowed:
            raise ValueError(tag)
        for k,v in attrs:
            if k not in ("id","href","class","aria-label","alt","src","loading","decoding","scope","width","height"):
                raise ValueError(k)
            if k in ("href","src") and not re.fullmatch(r"(?:#[\w-]+|[\w/-]+\.(?:html|webp)|https://kangjs.cc/encounter/#met)",v):
                raise ValueError(v)
    def handle_endtag(self, tag):
        if tag not in self.allowed:
            raise ValueError(tag)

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
            body.append(f'<p>{inline(block)}</p>')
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

def theme_page():
    title, content = read("THEME.md").strip().split("\n\n",1)
    title = escape(title.removeprefix("# "))
    toc, parts = [], []
    number = 0
    sample_ids = set()
    for block in content.split("\n\n"):
        if block.startswith("## "):
            number += 1
            if number>1:
                parts.append('<a class="spec-back" href="#contents">返回规范目录</a></section>')
            label = escape(block[3:])
            if not label.startswith(f"{number:02}　"):
                raise ValueError(label)
            toc.append(f'<a href="#part-{number}">{label}</a>')
            parts.append(f'<section id="part-{number}"><h2>{label}</h2>')
        elif block.startswith("```"):
            lang, code = block.split("\n",1)
            if not code.endswith("\n```"):
                raise ValueError("Keep fenced code in one block without empty lines")
            code = code[:-4]
            lang = escape(lang[3:])
            if lang == "json":
                example_data = json.loads(code)
                data = read("data.js").split(";const covers=")[0].removeprefix("const posts=")
                if example_data not in json.loads(data):
                    raise ValueError("Update THEME.md post example to match data.js")
            if lang=="html" and number in (4,5,6,7,8,9,10):
                example = Example()
                example.feed(code)
                example.close()
                for anchor in re.findall(r' id="([^"]+)"',code):
                    if anchor in sample_ids:
                        raise ValueError("Duplicate example anchor " + anchor)
                    sample_ids.add(anchor)
                parts.append('<div class="proof"><small>排版实样</small><article>'+code+'</article></div>')
            parts.append(f'<div class="snippet"><div>{lang.upper()}<button hidden type="button">复制代码</button></div>'
                         f'<pre tabindex="0"><code>{escape(code)}</code></pre></div>')
        else:
            if not number:
                block = block.replace("[打开网页版看排版实样](https://kangjunshu.github.io/yuye-reader/theme.html)。","")
            parts.append("<p>"+inline(block)+"</p>")
    head = before.replace("<title>阅读设置", "<title>"+title).replace("</head>",
        '<link rel="stylesheet" href="theme.css?v=21"><script defer src="theme.js?v=21"></script></head>')
    return (head+'<main class="wrap spec"><h1>'+title+'</h1>'+parts[0]+
        '<details open id="contents"><summary>规范目录</summary><nav aria-label="规范目录">'+
        "".join(toc)+'</nav></details>'+"\n".join(parts[1:])+'</section>'+
        '<nav class="spec-end"><a href="settings.html">阅读设置</a><a href="guide.html#maintain">维护手册</a>'
        '<a href="https://github.com/kangjunshu/yuye-reader/blob/main/THEME.md">GitHub 原文</a></nav>'
        '<a class="spec-back" href="#contents">返回规范目录</a></main>'+after)

theme = theme_page()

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
    if read("guide.html") != guide or read("theme.html") != theme:
        errors.append("Run python3 handbook.py to refresh guide.html and theme.html")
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
        (root / "theme.html").write_text(theme, encoding="utf-8")
        (root / "guide.html").write_text(guide, encoding="utf-8")
