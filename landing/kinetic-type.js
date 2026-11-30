/* Editorial typography inspired by the reference video's staggered entrances.
   Only text nodes in selected headings are enhanced. The wording, spaces and emphasis remain. */
(() => {
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  if (preference.matches || !("IntersectionObserver" in window)) return;
  const hero = document.querySelector(".hero-copy h1");
  if (!hero) return;
  function enhance(element, letters = false) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let index = 0;
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const fragment = document.createDocumentFragment();
      const pieces = letters ? Array.from(node.data) : node.data.split(/(\s+)/u);
      for (const piece of pieces) {
        if (!piece) continue;
        if (/^\s+$/u.test(piece)) {
          fragment.append(document.createTextNode(piece));
          continue;
        }
        const span = document.createElement("span");
        span.className = letters ? "kinetic-letter" : "kinetic-word";
        span.textContent = piece;
        span.style.setProperty("--kinetic-index", String(Math.min(index++, 13)));
        fragment.append(span);
      }
      node.replaceWith(fragment);
    }
  }
  const brand = hero.querySelector(".hero-title__brand");
  const line = hero.querySelector(".hero-title__line");
  if (!brand || !line) return;
  // The full H1 is exposed as a single accessible name, even when its letters animate individually.
  hero.setAttribute("aria-label", hero.textContent.replace(/\s+/gu, " ").trim());
  brand.setAttribute("aria-hidden", "true");
  line.setAttribute("aria-hidden", "true");
  enhance(brand, true);
  enhance(line);
  document.documentElement.classList.add("kinetic-ready");
  hero.classList.add("kinetic-hero");
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (preference.matches) continue;
      enhance(entry.target);
      entry.target.classList.add("kinetic-enter");
    }
  }, { threshold: .22, rootMargin: "0px 0px -5% 0px" });
  document.querySelectorAll(".section-heading h2, .brazil-heading h2, .process-copy h2, .value-panel h2, .contact-copy h2, .passport-feature h3").forEach(heading => observer.observe(heading));
  preference.addEventListener("change", event => {
    if (event.matches) observer.disconnect();
  });
})();
