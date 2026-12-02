const XML_ESCAPE: Record<string, string> = {
  amp: "&",
  quot: '"',
  apos: "'",
  lt: "<",
  gt: ">",
};

function xmlText(value: string): string {
  return value.trim().replace(/&(amp|quot|apos|lt|gt|#\d{1,7}|#x[0-9a-f]{1,6});/gi, (entity, code: string) => {
    const name = code.toLowerCase();
    if (!name.startsWith("#")) return XML_ESCAPE[name] ?? entity;
    const numeric = name.startsWith("#x") ? Number.parseInt(name.slice(2), 16) : Number(name.slice(1));
    return numeric > 0 && numeric <= 0x10ffff ? String.fromCodePoint(numeric) : entity;
  });
}

export function parsePublicSitemap(xml: string, origins: ReadonlySet<string>) {
  const document = xml.replace(/<!--[\s\S]*?-->/g, "").trim();
  if (/<!doctype\b/i.test(document)) return null;
  const root = document.match(/^(?:<\?xml[^?]*\?>\s*)?<(urlset|sitemapindex)(?:\s|>)/i);
  if (!root) return null;

  const kind = root[1].toLowerCase() === "urlset" ? "pages" : "index";
  const records = kind === "pages"
    ? /<url(?:\s[^>]*)?>([\s\S]*?)<\/url\s*>/gi
    : /<sitemap(?:\s[^>]*)?>([\s\S]*?)<\/sitemap\s*>/gi;
  const urls = new Set<string>();
  let scopedOut = false;
  for (const record of document.matchAll(records)) {
    const location = record[1].match(/<loc(?:\s[^>]*)?>([^<]*)<\/loc\s*>/i)?.[1];
    if (!location) continue;
    try {
      const url = new URL(xmlText(location));
      if (url.username || url.password || !origins.has(url.origin)) {
        scopedOut = true;
        continue;
      }
      url.hash = "";
      urls.add(url.href);
    } catch {
      scopedOut = true;
    }
  }
  return { kind, urls: [...urls], scopedOut };
}
