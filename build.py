#!/usr/bin/env python3
"""Build newyojnaup.org: src/pages/*.html (JSON meta block + body) -> public/."""
import json
import re
import shutil
from html import escape
from pathlib import Path

# shortcut: 75 UP districts kept in src/jile.txt (long Devanagari lines trip Python 3.9's tokenizer)
JILE = [tuple(l.split("|")) for l in (Path(__file__).parent / "src/jile.txt").read_text(encoding="utf-8").splitlines() if l]
JILA_OPTIONS = "".join(f'<option data-site="{s}">{n}</option>' for n, s in JILE)
# district facts: src/jile-data.json (slug -> official tehsil/block lists), src/jile-notes.txt (slug | hand-written note)
_SRC = Path(__file__).parent / "src"
JDATA = json.loads((_SRC / "jile-data.json").read_text(encoding="utf-8"))
JNOTES = dict(l.split(" | ", 1) for l in (_SRC / "jile-notes.txt").read_text(encoding="utf-8").splitlines() if " | " in l)


def _names(field):
    return [x.strip() for x in field.split(",") if x.strip()]


def jila_block(name, slug):
    d = JDATA[slug]
    teh, blk = _names(d[1]), _names(d[4])
    count = f"{len(teh)} तहसील" + (f", {len(blk)} ब्लॉक" if blk else "")
    rows = f"<dt>तहसीलें</dt><dd>{escape(', '.join(teh))}</dd>"
    if blk:
        rows += f"<dt>ब्लॉक</dt><dd>{escape(', '.join(blk))}</dd>"
    rows += f'<dt>सरकारी साइट</dt><dd><a href="https://{slug}.nic.in/" rel="noopener">{slug}.nic.in</a></dd>'
    note = f"<p>{escape(JNOTES[slug].strip())}</p>" if slug in JNOTES else ""
    return (f'<details class="jila" id="{slug}"><summary><span class="jila__name">{name}</span>'
            f'<span class="jila__count">{count}</span></summary>'
            f'<div class="jila__body">{note}<dl>{rows}</dl></div></details>')


JILA_LIST = "".join(jila_block(n, s) for n, s in JILE)

ROOT = Path(__file__).parent
SRC = ROOT / "src"
OUT = ROOT / "public"
SITE = "https://newyojnaup.org"
NAME = "नई योजना यूपी"

NAV = [
    ("/", "होम"),
    ("/cm-kamal-yojana/", "सीएम कमल योजना"),
    ("/cm-kamal-yojana/10000-ki-do-kist/", "10-10 हज़ार की किस्तें"), ("/kisan-kalyan-yojana/", "किसान योजना"),
    ("/cm-kamal-yojana/patrata-jaanch/", "पात्रता जांच"),
    ("/cm-kamal-yojana/farzi-website-se-bachav/", "फर्जी साइट से बचाव"),
]
META_RE = re.compile(r"\A<!--meta\s*(\{.*?\})\s*-->\s*", re.S)


def read_page(path):
    text = path.read_text(encoding="utf-8")
    m = META_RE.match(text)
    if not m:
        raise ValueError(f"{path.name}: missing <!--meta {{...}} --> block")
    meta = json.loads(m.group(1))
    for key in ("path", "title", "description"):
        if not meta.get(key):
            raise ValueError(f"{path.name}: meta.{key} is required")
    return meta, text[m.end():]


def nav_html(current):
    here = ' aria-current="page"'
    items = "".join(
        f'<li><a href="{href}"{here if href == current else ""}>{label}</a></li>'
        for href, label in NAV
    )
    return f'<nav aria-label="मुख्य मेनू"><ul>{items}</ul></nav>'


def crumbs(meta):
    trail = meta.get("crumbs")
    if not trail:
        return "", None
    items = [("/", "होम")] + [tuple(c) for c in trail]
    html = "".join(
        f'<li><a href="{h}">{escape(t)}</a></li>' if i < len(items) - 1 else f'<li aria-current="page">{escape(t)}</li>'
        for i, (h, t) in enumerate(items)
    )
    ld = {
        "@context": "https://schema.org", "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": t, "item": SITE + h}
            for i, (h, t) in enumerate(items)
        ],
    }
    return f'<nav class="container crumb" aria-label="ब्रेडक्रंब"><ol>{html}</ol></nav>', ld


def render(meta, body):
    url = SITE + meta["path"]
    crumb_html, crumb_ld = crumbs(meta)
    lds = [x for x in [crumb_ld] + meta.get("jsonld", []) if x]
    ld_tags = "".join(
        f'<script type="application/ld+json">{json.dumps(x, ensure_ascii=False)}</script>' for x in lds
    )
    scripts = "".join(f'<script src="{s}" defer></script>' for s in ["/assets/jila.js", *meta.get("scripts", [])])
    robots = '<meta name="robots" content="noindex">' if meta.get("noindex") else ""
    return f"""<!DOCTYPE html>
<html lang="hi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="google-site-verification" content="5qpTU-BKGfuJuJKv2jGpTIQJOLEifkdJoL17xR7UboU">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2888015875945731" crossorigin="anonymous"></script>
<title>{escape(meta["title"])}</title>
<meta name="description" content="{escape(meta["description"])}">
<link rel="canonical" href="{url}">
{robots}
<meta property="og:type" content="{meta.get("ogtype", "article")}">
<meta property="og:title" content="{escape(meta["title"])}">
<meta property="og:description" content="{escape(meta["description"])}">
<meta property="og:url" content="{url}">
<meta property="og:locale" content="hi_IN">
<meta property="og:site_name" content="{NAME}">
<meta name="theme-color" content="#f3e6d3">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Mukta:wght@400;500;600&family=Rozha+One&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css">
{ld_tags}
</head>
<body>
<header class="mast">
<div class="container mast__row"><a class="wordmark" href="/">{NAME}</a>{nav_html(meta["path"])}</div>
</header>
<div class="notice"><div class="container notice__row"><p>सीएम कमल योजना का फॉर्म सिर्फ़ सरकारी पोर्टल पर भरें: <a href="https://cmkamal.up.gov.in/" rel="noopener">cmkamal.up.gov.in</a></p><label class="notice__jila">अपना ज़िला <select data-jila><option value="">चुनें</option>{JILA_OPTIONS}</select></label><p class="notice__msg" data-jila-msg aria-live="polite"></p></div></div>
{crumb_html}
<main id="main">
{body}
</main>
<footer class="colophon">
<div class="container">
<div class="colophon__grid">
<div><h2>{NAME}</h2><p>उत्तर प्रदेश की नई सरकारी योजनाओं को आसान हिंदी में समझाने वाली निजी वेबसाइट। हम कोई आवेदन नहीं लेते, कोई फीस नहीं लेते और किसी से आधार, OTP या बैंक की जानकारी नहीं मांगते।</p><p>योजना के नियम बदल सकते हैं। हमारी बात और सरकारी पोर्टल में फ़र्क दिखे, तो पोर्टल और अपने ब्लॉक या तहसील कार्यालय की बात मानें।</p></div>
<div><h2>योजनाएं और वादे</h2><ul><li><a href="/cm-kamal-yojana/">सीएम कमल योजना</a></li><li><a href="/cm-kamal-yojana/10000-ki-do-kist/">10-10 हज़ार की दो किस्तें</a></li><li><a href="/cm-kamal-yojana/zila-war-jankari/">ज़िलेवार जानकारी</a></li><li><a href="/kisan-kalyan-yojana/">किसान कल्याण योजना</a></li><li><a href="/stree-samman-samriddhi-yojana/">सपा का 40 हज़ार वाला वादा</a></li><li><a href="/cm-kamal-yojana/patrata-jaanch/">पात्रता जांच</a></li><li><a href="/cm-kamal-yojana/farzi-website-se-bachav/">फर्जी साइट से बचाव</a></li></ul></div>
<div><h2>साइट</h2><ul><li><a href="/hamare-bare-me/">हमारे बारे में</a></li><li><a href="/sampark/">संपर्क</a></li><li><a href="/privacy-policy/">प्राइवेसी पॉलिसी</a></li><li><a href="/disclaimer/">अस्वीकरण</a></li></ul></div>
</div>
<p class="colophon__base small">© 2026 newyojnaup.org, एक निजी और गैर-सरकारी सूचना वेबसाइट</p>
</div>
</footer>
{scripts}
</body>
</html>
"""


def build():
    if OUT.exists():
        shutil.rmtree(OUT)
    shutil.copytree(SRC / "assets", OUT / "assets")
    for f in (SRC / "static").iterdir():
        shutil.copy(f, OUT / f.name)
    urls = []
    for page in sorted((SRC / "pages").glob("*.html")):
        meta, body = read_page(page)
        body = body.replace("<!--JILE-->", JILA_LIST)
        dest = OUT / "404.html" if meta["path"] == "/404" else OUT / meta["path"].strip("/") / "index.html"
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(render(meta, body), encoding="utf-8")
        if not meta.get("noindex"):
            urls.append((meta["path"], meta.get("updated", "2026-12-16")))
    sitemap = "".join(f"<url><loc>{SITE}{p}</loc><lastmod>{d}</lastmod></url>" for p, d in urls)
    (OUT / "sitemap.xml").write_text(
        f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{sitemap}</urlset>',
        encoding="utf-8",
    )
    print(f"built {len(urls)} indexable pages -> {OUT}")


if __name__ == "__main__":
    build()
