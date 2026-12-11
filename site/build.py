"""Assemble site/index.html and its two bundles from src/.

    src/page.html          the shell: head, nav, landing and app slots, footer, scripts
    src/landing/<key>.*    one landing section per key (html, optional css and js), in LANDING order,
                           after the shared kits in KITS
    src/pages/<key>.*      one app page per key (html, optional css and js), in PAGES order

Writes index.html, assets/landing.{css,js} and assets/pages.{css,js}. Never edit those by hand.
Run from anywhere: python site/build.py
"""
import re
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"

# shared layout helpers, loaded before the sections that use them
KITS = ["kit-panel", "kit-frame"]
# landing sections, top to bottom; each file's root is <div class="v"> inside <section id="<key>">
LANDING = ["hero", "actions", "privacy", "assets", "how", "verify", "build", "footer"]
# app pages; each file is <section class="page" data-page="<key>"> and is shown by the hash router in assets/app.js
PAGES = ["portfolio", "swap", "shield", "bridge", "defi", "borrow", "tac", "etch", "addresses", "build", "assets", "help", "missing"]


def read(path: Path) -> str | None:
    return path.read_text(encoding="utf-8").strip() if path.exists() else None


def bundle(folder: Path, keys: list[str], wrap=None) -> tuple[list[str], list[str], list[str]]:
    html, css, js = [], [], []
    for key in keys:
        h, c, j = (read(folder / f"{key}{ext}") for ext in (".html", ".css", ".js"))
        if h is not None:
            html.append(wrap(key, h) if wrap else f"<!-- {key} -->\n{h}")
        if c is not None:
            css.append(f"/* ---- {key} ---- */\n{c}")
        if j is not None:
            js.append(f"/* ---- {key} ---- */\n{j}")
    return html, css, js


def main() -> None:
    page = read(SRC / "page.html")
    _, kcss, kjs = bundle(SRC / "landing", KITS)
    lhtml, lcss, ljs = bundle(SRC / "landing", LANDING,
                              lambda k, h: f'<!-- {k} -->\n<section class="sec" id="{k}">\n{h}\n</section>')
    phtml, pcss, pjs = bundle(SRC / "pages", PAGES)

    out = page.replace("<!-- sections -->", "\n\n".join(lhtml)).replace("<!-- pages -->", "\n\n".join(phtml))
    # cache-bust the local CSS and JS on every build
    stamp = str(int(time.time()))
    out = re.sub(r'((?:href|src)="assets/[\w./-]+\.(?:css|js))"', lambda m: f'{m.group(1)}?v={stamp}"', out)

    files = {
        "index.html": out + "\n",
        "assets/landing.css": "\n\n".join(kcss + lcss) + "\n",
        "assets/landing.js": "\n\n".join(kjs + ljs) + "\n",
        "assets/pages.css": "\n\n".join(pcss) + "\n",
        "assets/pages.js": "\n\n".join(pjs) + "\n",
    }
    for name, text in files.items():
        (ROOT / name).write_text(text, encoding="utf-8")
    print(f"landing: {len(lhtml)} of {len(LANDING)} sections, pages: {len(phtml)} of {len(PAGES)}")


if __name__ == "__main__":
    main()
