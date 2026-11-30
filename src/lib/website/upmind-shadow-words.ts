// The billing widgets on /checkout (Upmind domain search and plan cards) have
// no French: their words are English, written in their code. They draw in an
// open shadow root, so the site replaces those words with French as they are
// drawn. Only the widget's own words change: prices keep their amount, and
// links, buttons and the order are the widget's.

export type Translate = (text: string) => string | null;

/** Replaces every text of `root` the translator knows, keeping its spacing. */
export function translateTextNodes(root: Node, translate: Translate): void {
  const doc = root.ownerDocument ?? (root as Document);
  const walker = doc.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.nodeValue;
    if (!text || !text.trim()) continue;
    const french = translate(text.trim());
    if (french === null) continue;
    const next = `${/^\s*/.exec(text)?.[0] ?? ""}${french}${/\s*$/.exec(text)?.[0] ?? ""}`;
    if (next !== text) node.nodeValue = next;
  }
}

/**
 * Watches the widget `tag` under `host` (its shadow root appears once its
 * script has loaded) and keeps its words in French: texts through
 * `translate`, input placeholders through `placeholders`. Returns the cleanup.
 */
export function watchWidgetWords(
  host: HTMLElement | null,
  tag: string,
  translate: Translate,
  placeholders: Record<string, string> = {},
): () => void {
  let observer: MutationObserver | null = null;
  let tries = 0;

  function apply(root: ShadowRoot) {
    translateTextNodes(root, translate);
    root.querySelectorAll<HTMLInputElement>("input[placeholder]").forEach((input) => {
      const french = placeholders[input.placeholder];
      if (french) input.placeholder = french;
    });
  }

  const timer = window.setInterval(() => {
    const root = host?.querySelector(tag)?.shadowRoot;
    if (!root) {
      tries += 1;
      if (tries > 150) window.clearInterval(timer);
      return;
    }
    window.clearInterval(timer);
    apply(root);
    observer = new MutationObserver(() => apply(root));
    observer.observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["placeholder"],
    });
  }, 100);

  return () => {
    window.clearInterval(timer);
    observer?.disconnect();
  };
}
