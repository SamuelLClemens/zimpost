// Copied from site/js/lib/dom.js (Zimpost) so this folder stays self-contained.
// Escape text before it goes into innerHTML. Family-typed text should use textContent instead.
export function esc(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// The policy blocks style attributes in HTML strings. A computed value travels as data-css="name:value;..."
// and is set through the CSSOM here.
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
