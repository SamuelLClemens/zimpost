// Today: the card stack. Which cards show, their order and their folded state come from the layout.
import { renderStack } from "../lib/cards.js";

export function render(root) {
  root.dataset.screen = "today";
  renderStack(root);
}
