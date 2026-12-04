// Escape text before it goes into innerHTML. Every typed or fetched string passes through here.
export function esc(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// The Content-Security-Policy in site/_headers blocks style attributes written into HTML strings. A
// computed value (a position, a width, a custom property) travels as data-css="name:value;name:value"
// and is set through the CSSOM here, which the policy allows.
export function applyCss(root) {
  const found = Array.from(root.querySelectorAll("[data-css]"));
  if (root.matches && root.matches("[data-css]")) found.unshift(root);
  for (const el of found) {
    for (const part of el.getAttribute("data-css").split(";")) {
      const i = part.indexOf(":");
      if (i > 0) el.style.setProperty(part.slice(0, i).trim(), part.slice(i + 1).trim());
    }
    el.removeAttribute("data-css");
  }
}

// Applies data-css to everything added under root, before the next paint. Code that measures layout
// in the same task as its innerHTML write calls applyCss itself first.
export function watchCss(root) {
  applyCss(root);
  new MutationObserver((records) => {
    for (const r of records) for (const n of r.addedNodes) if (n.nodeType === 1) applyCss(n);
  }).observe(root, { childList: true, subtree: true });
}
