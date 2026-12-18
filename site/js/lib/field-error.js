// A form error tied to its field (ZP2-2). flag() writes the message into a status element, marks the field
// aria-invalid and points aria-describedby at the message, then puts focus on the field. clearOnInput() removes the
// mark again when the person edits the field, so a fixed field is never announced as wrong.
let counter = 0;

const ids = (field) => (field.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean);

export function link(field, message) {
  if (!message.id) message.id = `fe-${++counter}`;
  field.setAttribute("aria-invalid", "true");
  if (!ids(field).includes(message.id)) field.setAttribute("aria-describedby", [...ids(field), message.id].join(" "));
}

export function unlink(field) {
  field.removeAttribute("aria-invalid");
  const keep = ids(field).filter((i) => !i.startsWith("fe-"));
  if (keep.length) field.setAttribute("aria-describedby", keep.join(" ")); else field.removeAttribute("aria-describedby");
}

export function flag(field, message, text) {
  message.textContent = text;
  link(field, message);
  field.focus();
}

// One listener on a form or a card: an edit in a flagged field clears its mark.
export function clearOnInput(root) {
  root.addEventListener("input", (event) => {
    const f = event.target;
    if (f && f.getAttribute && f.getAttribute("aria-invalid") === "true" && ids(f).some((i) => i.startsWith("fe-"))) unlink(f);
  });
}
