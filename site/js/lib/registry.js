// Widget registry: type -> lazy loader. The core never imports a widget directly.
// Test-only widgets are never listed here; they live outside site/ and are never published.
const registry = {
  weather: () => import("../widgets/weather.js"),
  calendar: () => import("../widgets/calendar.js"),
  notes: () => import("../widgets/notes.js"),
  shopping: () => import("../widgets/shopping.js"),
  budget: () => import("../widgets/budget.js"),
  mycal: () => import("../widgets/mycal.js"),
  news: () => import("../widgets/news.js"),
  glance: () => import("../widgets/glance.js"),
  todo: () => import("../widgets/todo.js"),
  calm: () => import("../widgets/calm.js"),
  stocks: () => import("../widgets/stocks.js"),
  tools: () => import("../widgets/tools.js"),
  meals: () => import("../widgets/meals.js"),
  people: () => import("../widgets/people.js"),
  habits: () => import("../widgets/habits.js"),
  sports: () => import("../widgets/sports.js"),
};

export function known(type) {
  return Object.prototype.hasOwnProperty.call(registry, type);
}

export function load(type) {
  return registry[type]();
}
