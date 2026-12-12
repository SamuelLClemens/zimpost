// Calendar, Lists and More (ZP-UI2): the existing cards of those kinds in a page of their own.
// Today still shows every card; these pages draw the same cards through the same code and storage.
import { renderStack } from "../lib/cards.js";
import { esc } from "../lib/dom.js";
import { t } from "../lib/i18n.js";

const CALENDAR = ["calendar", "mycal"];
const LISTS = ["todo", "shopping", "notes"];
// Weather, glance and news live on Today and in the News tab; every other type, known or not, is under More.
const ON_TODAY = ["weather", "glance", "news", ...CALENDAR, ...LISTS];

function page(root, name, only, emptyKey) {
  root.dataset.screen = name;
  renderStack(root, only);
  if (!root.querySelector(".wcard")) {
    root.insertAdjacentHTML("beforeend", `<section class="card"><p class="hint">${esc(t(emptyKey))}</p><a class="btn" href="#/">${esc(t("shell.toToday"))}</a></section>`);
  }
}

export const calendar = (root) => page(root, "calendar", (c) => CALENDAR.includes(c.type), "shell.emptyCalendar");
export const lists = (root) => page(root, "lists", (c) => LISTS.includes(c.type), "shell.emptyLists");
export function more(root) {
  page(root, "more", (c) => !ON_TODAY.includes(c.type), "shell.emptyMore");
  root.insertAdjacentHTML("afterbegin", `<div class="more-links"><a class="btn-quiet" href="#/settings">${esc(t("shell.settings"))}</a><a class="btn-quiet" href="#/bin">${esc(t("shell.bin"))}</a><a class="btn-quiet" href="checkup/">${esc(t("shell.phoneCheckup"))}</a></div>`);
}
