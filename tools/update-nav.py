#!/usr/bin/env python3
"""
SINGLE SOURCE FOR NAVIGATION + FOOTER

The menu, wordmark and footer are written straight into every HTML page
(no JavaScript needed to show them, so nothing jumps when a page opens).
Change menu items or footer links HERE, then run from the project folder:

    python3 tools/update-nav.py

The script rewrites everything between the <!-- site-nav:... --> markers
in each page. Do not edit the HTML between those markers by hand.
"""

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Links use the short addresses the host serves (/team, not team.html).
# Cloudflare Pages redirects team.html to /team, which costs an extra round trip
# on every click. For local preview use a server that does the same, e.g. `npx serve`.
NAV_ITEMS = [
    ("home", "Home", "/"),
    ("meetings", "About our meetings", "/#meetings"),
    ("dates", "Important dates", "/dates"),
    ("projects", "Projects", "/projects"),
    ("team", "Team", "/team"),
    ("join", "Join &amp; support", "/join"),
    ("resources", "Resources", "/resources"),
    ("contact", "Contact", "/#contact"),
]

FOOTER_LINKS = [
    ("Legal Notice", "/legal"),
    ("Privacy / Disclaimer", "/privacy"),
    ("↑ Top", "#top"),
]

# Page file -> menu entry shown as current ("" = none highlighted)
PAGES = {
    "index.html": "home",
    "dates.html": "dates",
    "projects.html": "projects",
    "team.html": "team",
    "join.html": "join",
    "resources.html": "resources",
    "legal.html": "",
    "privacy.html": "",
}


def local_href(href, on_home):
    """On the home page, links to the home page become in-page anchors."""
    if not on_home:
        return href
    if href == "/":
        return "#top"
    return re.sub(r"^/(?=#)", "", href)


def nav_links(current, on_home, indent):
    lines = []
    for key, label, href in NAV_ITEMS:
        active = ' class="is-current" aria-current="page"' if key == current else ""
        lines.append(f'{indent}<a href="{local_href(href, on_home)}"{active}>{label}</a>')
    return "\n".join(lines)


def wordmark(indent, href="/"):
    return (
        f'{indent}<a href="{href}" class="wordmark" aria-label="Bayreuth AI Association e.V.">\n'
        f'{indent}  <span class="wm-comment"># Bayreuth</span>\n'
        f'{indent}  <span class="wm-tag">&lt; AI_Association &gt;</span>\n'
        f"{indent}</a>"
    )


def footer(element_id):
    links = "\n".join(f'        <a href="{href}">{label}</a>' for label, href in FOOTER_LINKS)
    return (
        f'  <footer class="site-footer" id="{element_id}">\n'
        '    <div class="wrap footer-bar">\n'
        "      <span><strong>Demo</strong> · © Bayreuth AI Association e.V.</span>\n"
        '      <nav class="footer-links" aria-label="Legal and navigation">\n'
        f"{links}\n"
        "      </nav>\n"
        "    </div>\n"
        "  </footer>"
    )


def header(on_home):
    """Mobile-only top bar (wordmark + Menu button) that stays at the top while scrolling."""
    if on_home:
        header_id, btn_id, controls, logo = "homeHeader", "homeMenuBtn", "mainNav", "#top"
    else:
        header_id, btn_id, controls, logo = "subpageHeader", "subpageMenuBtn", "subpageSideNav", "/"
    return (
        f'  <header class="subpage-header" id="{header_id}">\n'
        '    <div class="wrap subpage-header-bar">\n'
        f'{wordmark("      ", logo)}\n'
        f'      <button type="button" class="subpage-menu-btn" id="{btn_id}" aria-expanded="false"\n'
        f'        aria-controls="{controls}">Menu</button>\n'
        "    </div>\n"
        "  </header>"
    )


def blocks_for(page, current):
    if page == "index.html":
        return {
            "header": header(True),
            "home-nav": (
                '      <nav class="main-nav" id="mainNav" aria-label="Main">\n'
                f'{nav_links(current, True, "        ")}\n'
                "      </nav>"
            ),
            "footer": footer("siteFooter"),
        }
    return {
        "header": header(False),
        "sidebar": (
            '    <aside class="subpage-sidebar">\n'
            '      <div class="sidebar-brand">\n'
            f'{wordmark("        ")}\n'
            "      </div>\n"
            '      <nav class="side-nav" id="subpageSideNav" aria-label="Main">\n'
            f'{nav_links(current, False, "        ")}\n'
            "      </nav>\n"
            "    </aside>"
        ),
        "footer": footer("subpageFooter"),
    }


def main():
    for page, current in PAGES.items():
        path = ROOT / page
        html = path.read_text(encoding="utf-8")
        for name, content in blocks_for(page, current).items():
            pattern = re.compile(
                r"(<!-- site-nav:" + re.escape(name) + r" -->).*?(\n[ \t]*<!-- /site-nav:" + re.escape(name) + r" -->)",
                re.S,
            )
            if not pattern.search(html):
                raise SystemExit(f"{page}: marker site-nav:{name} not found")
            html = pattern.sub(lambda m: m.group(1) + "\n" + content + m.group(2), html)
        path.write_text(html, encoding="utf-8")
        print("updated", page)


if __name__ == "__main__":
    main()
