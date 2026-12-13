"""Read-only checks of actual homepage HTML, without executing JavaScript.
Usage: python3 scripts/ops/audit-home-seo.py https://www.takatak.ca [canonical-origin]
"""
import json
import sys
from html.parser import HTMLParser
from urllib.request import Request, urlopen


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.lang = None
        self.title = ""
        self.description = ""
        self.meta = {}
        self.links = []
        self.images = []
        self.graphs = []
        self.h1 = 0
        self.in_title = False
        self.ld = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "html":
            self.lang = attrs.get("lang")
        if tag == "title":
            self.in_title = True
        if tag == "h1":
            self.h1 += 1
        if tag == "meta":
            key = attrs.get("property") or attrs.get("name")
            content = attrs.get("content", "")
            self.meta.setdefault(key, []).append(content)
            if key == "description":
                self.description = content
        if tag == "link":
            self.links.append(attrs)
        if tag == "img":
            self.images.append(attrs)
        if tag == "script" and attrs.get("type") == "application/ld+json":
            self.ld = ""

    def handle_data(self, text):
        if self.in_title:
            self.title += text
        if self.ld is not None:
            self.ld += text

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        if tag == "script" and self.ld is not None:
            self.graphs.append(json.loads(self.ld))
            self.ld = None


def audit(origin, canonical_origin=None):
    origin = origin.rstrip("/")
    base = (canonical_origin or ("https://takatak.ca" if origin == "https://www.takatak.ca" else origin)).rstrip("/")
    paths = {"fr": "/", "en": "/?lang=en", "es": "/?lang=es"}
    expected = {f"{lang}-CA": (base + path).rstrip("/") for lang, path in paths.items()}
    expected["x-default"] = base
    failed = []
    titles, descriptions = set(), set()
    for lang, path in paths.items():
        url = origin + path
        canonical = expected[f"{lang}-CA"]
        with urlopen(Request(url, headers={"User-Agent": "TAKATAK-SEO-Verification/1.0"}), timeout=45) as response:
            page = Page()
            page.feed(response.read().decode("utf-8"))
            page.close()
        alternates = [(link["hreflang"], link.get("href", "").rstrip("/")) for link in page.links
                      if link.get("rel") == "alternate" and link.get("hreflang")]
        canonicals = [link.get("href", "").rstrip("/") for link in page.links if link.get("rel") == "canonical"]
        nodes = [node for graph in page.graphs for node in graph.get("@graph", [graph])]
        webpage = next((n for n in nodes if n.get("@type") == "WebPage"), {})
        website = next((n for n in nodes if n.get("@type") == "WebSite"), {})
        company = next((n for n in nodes if n.get("@type") == "Organization"), {})
        checks = {
            "server_language": page.lang == lang,
            "title_length": 50 <= len(page.title) <= 65,
            "description_length": 140 <= len(page.description) <= 165,
            "localized_copy": page.title not in titles and page.description not in descriptions,
            "one_h1": page.h1 == 1,
            "canonical": canonicals == [canonical],
            "hreflang": len(alternates) == len(expected) and dict(alternates) == expected,
            "og_url": [u.rstrip("/") for u in page.meta.get("og:url", [])] == [canonical],
            "og_locale": page.meta.get("og:locale") == [f"{lang}_CA"],
            "og_alternates": sorted(page.meta.get("og:locale:alternate", [])) == sorted(
                f"{other}_CA" for other in paths if other != lang
            ),
            "sharing_copy": all(page.meta.get(f"{network}:title") == [page.title]
                                and page.meta.get(f"{network}:description") == [page.description]
                                for network in ("og", "twitter")),
            "structured_data": (
                company.get("description") == page.description
                and set(website.get("inLanguage", [])) == {"fr-CA", "en-CA", "es-CA"}
                and webpage.get("name") == page.title
                and webpage.get("description") == page.description
                and webpage.get("inLanguage") == f"{lang}-CA"
                and webpage.get("url") == base + path
                and webpage.get("@id") == base + path + "#webpage"
            ),
            "image_alt_attributes": all("alt" in img for img in page.images),
        }
        titles.add(page.title)
        descriptions.add(page.description)
        print(json.dumps({"url": url, "title": page.title, "canonical": canonicals, "hreflang": alternates,
                          "description_length": len(page.description), "checks": checks, "images": len(page.images),
                          "decorative_images": sum(not img.get("alt") for img in page.images)}, ensure_ascii=False))
        if not all(checks.values()):
            failed.append(url)
    if failed:
        raise SystemExit("Homepage SEO checks failed for " + ", ".join(failed))


if __name__ == "__main__":
    audit(sys.argv[1] if len(sys.argv) > 1 else "https://takatak.ca", sys.argv[2] if len(sys.argv) > 2 else None)
