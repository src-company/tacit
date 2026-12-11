"""Build site/docs/content.js from the repository's own markdown.

Run: python site/docs/build_docs.py

The text is the repository's. A light pass touches visible text only (never code or URLs): dashes used as
punctuation become commas or colons, arrows become words, and the labels "DeFi" and "crypto" are replaced.
"""
from __future__ import annotations

import html
import json
import posixpath
import re
from pathlib import Path

import markdown

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
OUT = HERE / "content.js"
GH_BLOB = "https://github.com/src-company/tacit/blob/main/"
GH_TREE = "https://github.com/src-company/tacit/tree/main/"
RAW = "https://raw.githubusercontent.com/src-company/tacit/main/"

# (group, slug, title, source, one line for search and the home rows)
PAGES = [
    ("Start", "overview", "Overview", "README.md", "What Tacit is, what it does, how it is built and what it hides."),
    ("Start", "recovery", "Recovery", "docs/RECOVERY.md", "Every balance comes back from your key plus chain data."),
    ("Start", "verify-live", "Verify it yourself", "docs/VERIFY-LIVE.md", "Check the live deployment against this repository."),
    ("Use", "amm", "Trading and pools", "docs/AMM.md", "Public and private swaps and liquidity on one set of reserves."),
    ("Use", "bridge", "Bridge", "docs/BRIDGE.md", "Moving notes between Bitcoin and Ethereum by proof."),
    ("Use", "fast-bridge", "BTC and ETH swaps", "docs/FAST-BRIDGE.md", "Direct BTC and ETH swaps with a provider."),
    ("Use", "farms", "Farms", "docs/FARMS.md", "LP farms and their rewards."),
    ("Use", "private-payout", "Private payouts", "docs/PRIVATE-PAYOUT.md", "Paying out privately from the pool."),
    ("Use", "tac", "TAC", "docs/TAC.md", "The native token: fixed supply, uses, governance."),
    ("Build", "build-a-dapp", "Build a dapp", "docs/BUILD-A-TACIT-DAPP.md", "The base guide for apps on the confidential pool."),
    ("Build", "evm-pool", "EVM pool", "docs/EVM-POOL.md", "Private ETH and ERC-20s on Ethereum, Base and Robinhood Chain."),
    ("Build", "integrator-playbook", "Integrator playbook", "docs/INTEGRATOR-PLAYBOOK.md", "What an integration must keep visible and true."),
    ("Build", "run-a-relay", "Run a relay", "docs/RUN-A-RELAY.md", "Run your own relay."),
    ("Build", "open-relayer", "Open relayer", "docs/OPEN-RELAYER.md", "Anyone can relay and earn the fee bound in the proof."),
    ("Build", "tacit-chain", "Tacit chain", "docs/TACIT-BLOCKS.md", "The zk-rollup for private TAC payments."),
    ("Reference", "deployments", "Deployments", "docs/DEPLOYMENTS.md", "Every mainnet address and verifying key."),
    ("Reference", "ceremony", "Ceremony", "docs/CEREMONY.md", "Ceremony artifacts, their CIDs and hashes."),
    ("Reference", "reproducible-builds", "Reproducible builds", "docs/REPRODUCIBLE-BUILDS.md", "Each SP1 program rebuilds byte for byte."),
    ("Reference", "security", "Security", "SECURITY.md", "Production contracts, reporting issues and the bug bounty."),
    ("Reference", "spec", "Specification", "SPEC.md", "The normative protocol."),
]

OVERVIEW_SECTIONS = ["What it does", "How it is built", "Privacy and trust"]


# ---------- markdown preparation ----------

def gh_slug(value: str, separator: str = "-") -> str:
    """GitHub's heading anchor rule, so links written for GitHub keep working."""
    v = re.sub(r"<[^>]+>", "", value).strip().lower()
    v = re.sub(r"[^\w\- ]", "", v)
    return v.replace(" ", "-")


LIST_RE = re.compile(r"^(\s*)([-*+]|\d+[.)])\s+")
FENCE_RE = re.compile(r"^( {0,3})(`{3,}|~{3,})")


def prepare(md: str) -> str:
    """Bridge the gaps between GitHub markdown and python-markdown."""
    out: list[str] = []
    lines = md.replace("\r\n", "\n").split("\n")
    in_fence = False
    fence = ""
    fence_indent = 0
    in_list = False
    for line in lines:
        m = FENCE_RE.match(line)
        if in_fence:
            stripped = line[fence_indent:] if line[:fence_indent].strip() == "" else line.lstrip()
            out.append(stripped)
            if m and m.group(2).startswith(fence) and line.strip().strip(fence[0]) == "":
                in_fence = False
            continue
        if m:
            in_fence = True
            fence = m.group(2)
            fence_indent = len(m.group(1))
            if out and out[-1].strip():
                out.append("")
            out.append(line[fence_indent:])
            in_list = False
            continue
        if not line.strip():
            in_list = False
            out.append(line)
            continue
        lm = LIST_RE.match(line)
        if lm:
            indent = len(lm.group(1))
            if indent == 0 and not in_list and out and out[-1].strip():
                out.append("")
            if indent:
                # GitHub nests a list at 2 spaces, python-markdown wants 4: double the indent
                line = " " * (indent * 2) + line[indent:]
            in_list = True
            out.append(line)
            continue
        if line.lstrip().startswith("|") and out and out[-1].strip() and not out[-1].lstrip().startswith("|"):
            out.append("")
        out.append(line)
    return "\n".join(out)


def readme_overview() -> str:
    text = (REPO / "README.md").read_text(encoding="utf-8")
    text = re.sub(r'<p align="center">.*?</p>', "", text, flags=re.S)
    parts = re.split(r"(?m)^## ", text)
    intro = parts[0]
    intro = re.sub(r"(?m)^# .*$", "", intro)
    intro = re.sub(r"(?m)^---\s*$", "", intro)
    chosen = [intro.strip()]
    for p in parts[1:]:
        title = p.split("\n", 1)[0].strip()
        if title in OVERVIEW_SECTIONS:
            chosen.append("## " + p.strip())
    return "\n\n".join(chosen)


# ---------- html passes ----------

TAG_SPLIT = re.compile(r"(<[^>]+>)")


def fix_slug(s: str) -> str:
    s = re.sub(r"(?<![a-z])crypto(?![a-z])", "cryptography", s)
    s = re.sub(r"(?<![a-z])defi(?![a-z])", "onchain-finance", s)
    return s


def clean_text(t: str, heading: bool) -> str:
    if not t.strip():
        return t
    if t.strip() in ("—", "–"):
        # a lone dash is an empty table cell
        return t.replace("—", "none").replace("–", "none")
    t = re.sub(r"\s*→\s*", " to ", t)
    t = re.sub(r"\s*[⇄↔⇆]\s*", " and ", t)
    t = t.replace("↗", "")
    t = re.sub(r"\s*—\s*", ": " if heading else ", ", t)
    t = re.sub(r"(?<=\w)–(?=\w)", "-", t)
    t = re.sub(r"\s+–\s+", ", ", t)
    t = t.replace("–", "-")
    t = re.sub(r"\bDeFi\b", "onchain finance", t)
    t = re.sub(r"\b[Cc]rypto\b(?!\.\w)", "cryptography", t)
    t = re.sub(r"\bWeb3\b", "onchain", t)
    t = re.sub(r"\s*\b(simply|really|truly)\b", "", t)
    t = re.sub(r"\b[Ss]imple\b", lambda m: "Plain" if m.group(0)[0] == "S" else "plain", t)
    t = re.sub(r",\s*,", ",", t)
    t = re.sub(r"\(\s*,\s*", "(", t)
    return t


def sanitize(h: str) -> str:
    parts = TAG_SPLIT.split(h)
    code_depth = 0
    heading = False
    for i, part in enumerate(parts):
        if part.startswith("<"):
            low = part.lower()
            if re.match(r"<(pre|code)\b", low):
                code_depth += 1
            elif re.match(r"</(pre|code)>", low):
                code_depth = max(0, code_depth - 1)
            elif re.match(r"<h[1-6]\b", low):
                heading = True
            elif re.match(r"</h[1-6]>", low):
                heading = False
            continue
        if code_depth == 0:
            parts[i] = clean_text(part, heading)
    return "".join(parts)


def rewrite_links(h: str, source: str, slugs: dict[str, str], own_ids: set[str], self_slug: str) -> str:
    src_dir = posixpath.dirname(source)

    def target(url: str, is_img: bool) -> str:
        if re.match(r"^[a-z][a-z0-9+.-]*:", url, re.I) or url.startswith("//"):
            return url
        if url.startswith("#"):
            anchor = url[1:]
            if self_slug == "overview" and anchor not in own_ids:
                return GH_BLOB + "README.md" + url
            return f"#/{self_slug}/{fix_slug(anchor)}"
        if url.startswith("/"):
            return "https://tacit.finance" + url
        path, _, anchor = url.partition("#")
        path = path.split("?")[0]
        full = posixpath.normpath(posixpath.join(src_dir, path)) if path else source
        if is_img:
            return RAW + full
        if full in slugs:
            return f"#/{slugs[full]}" + (f"/{fix_slug(anchor)}" if anchor else "")
        base = GH_TREE if (path.endswith("/") or "." not in posixpath.basename(full)) else GH_BLOB
        return base + full + (f"#{anchor}" if anchor else "")

    h = re.sub(r'href="([^"]*)"', lambda m: f'href="{html.escape(target(html.unescape(m.group(1)), False), quote=True)}"', h)
    h = re.sub(r'src="([^"]*)"', lambda m: f'src="{html.escape(target(html.unescape(m.group(1)), True), quote=True)}"', h)
    return h


def render(md_text: str) -> str:
    md = markdown.Markdown(
        extensions=["tables", "fenced_code", "toc", "attr_list"],
        extension_configs={"toc": {"slugify": gh_slug}},
    )
    return md.convert(prepare(md_text))


def main() -> None:
    slugs = {src: slug for _, slug, _, src, _ in PAGES}
    pages = []
    skipped = []
    for group, slug, title, src, blurb in PAGES:
        path = REPO / src
        if not path.exists():
            skipped.append(src)
            continue
        text = readme_overview() if slug == "overview" else path.read_text(encoding="utf-8")
        h = render(text)
        h = re.sub(r"^\s*<h1[^>]*>.*?</h1>\s*", "", h, count=1, flags=re.S)
        h = re.sub(r'\bid="([^"]+)"', lambda m: f'id="{fix_slug(m.group(1))}"', h)
        own_ids = set(re.findall(r'\bid="([^"]+)"', h))
        h = rewrite_links(h, src, slugs, own_ids, slug)
        h = h.replace("<table>", '<div class="tbl"><table>').replace("</table>", "</table></div>")
        h = sanitize(h)
        headings = []
        for lvl, hid, inner in re.findall(r'<h([23]) id="([^"]+)">(.*?)</h\1>', h, flags=re.S):
            text_h = html.unescape(re.sub(r"<[^>]+>", "", inner)).strip()
            headings.append({"id": hid, "text": text_h, "level": int(lvl)})
        pages.append({"slug": slug, "title": title, "group": group, "blurb": blurb, "source": src, "html": h, "headings": headings})
    payload = json.dumps(pages, ensure_ascii=False, separators=(",", ":"))
    payload = payload.replace("</script", "<\\/script")
    OUT.write_text("/* generated by build_docs.py from the repository's markdown; do not edit */\nwindow.TACIT_DOCS = " + payload + ";\n", encoding="utf-8")
    size = OUT.stat().st_size
    print(f"{len(pages)} pages, {size // 1024} KB" + (f"; skipped: {', '.join(skipped)}" if skipped else ""))


if __name__ == "__main__":
    main()
