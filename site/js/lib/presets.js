// Presets and quiz answers are DATA (PLAN 6.4): adding a preset, a question or an answer is an edit
// to this file only. The logic that reads it lives in quiz-plan.js. Nothing personal is stored here.
export const CARD_TYPES = ["glance", "weather", "calendar", "todo", "notes", "shopping", "budget", "mycal", "news", "calm", "stocks", "tools"];

export const CARD_TITLES = {
  glance: "At a glance", weather: "Weather", calendar: "Calendar", todo: "To-do", notes: "Notes",
  shopping: "Shopping list", budget: "Budget", mycal: "My days", news: "News", calm: "Calm", stocks: "Stocks", tools: "Tools",
};

// A preset is an ordered list of the cards Home shows. Cards not listed are removed (30 day undo).
export const PRESET_ORDER = ["morning", "money", "household", "minimal"];
export const PRESETS = {
  morning: {
    label: "Morning brief",
    blurb: "The day at a glance: weather, calendar, to-dos and the news.",
    cards: [{ type: "glance" }, { type: "weather", size: "full" }, { type: "calendar" }, { type: "todo" }, { type: "news", size: "full" }, { type: "calm", collapsed: true }],
  },
  money: {
    label: "Money watcher",
    blurb: "Stocks and spending first, with the news and the weather close by.",
    cards: [{ type: "glance" }, { type: "stocks", size: "full" }, { type: "budget", size: "full" }, { type: "news", size: "compact" }, { type: "weather" }, { type: "calendar", collapsed: true }, { type: "todo", collapsed: true }],
  },
  household: {
    label: "Household hub",
    blurb: "Calendar, to-dos, shopping, notes and spending for the home.",
    cards: [{ type: "glance" }, { type: "calendar" }, { type: "todo" }, { type: "shopping" }, { type: "notes" }, { type: "budget", collapsed: true }, { type: "weather" }, { type: "mycal", collapsed: true }],
  },
  minimal: {
    label: "Minimal",
    blurb: "Only the weather and the calendar. Everything else can be added later.",
    cards: [{ type: "glance" }, { type: "weather", size: "full" }, { type: "calendar" }],
  },
};

// Each question is one screen. An option may carry:
//   score: points toward a preset; fx: changes on top of the preset.
//   fx.hide / fx.show: card types; fx.size: { type: size }; fx.config: { type: {...} };
//   fx.first: types moved to the top of Home, open.
// "decide" always means no change, so the preset default (Morning brief on a tie) stands.
const DECIDE = { value: "decide", label: "You decide" };
export const QUESTIONS = [
  {
    id: "q1", kind: "choice", text: "What do you want first each morning?", hint: "That card goes to the top and starts open.",
    options: [
      { value: "weather", label: "The weather", score: { morning: 2 }, fx: { first: ["weather"] } },
      { value: "news", label: "The news", score: { morning: 2 }, fx: { first: ["news"] } },
      { value: "calendar", label: "My calendar", score: { morning: 2 }, fx: { first: ["calendar", "todo"] } },
      { value: "money", label: "Money", score: { money: 3 }, fx: { first: ["stocks", "budget"] } },
      { value: "home", label: "The home", score: { household: 3 }, fx: { first: ["shopping", "todo", "notes"] } },
      DECIDE,
    ],
  },
  {
    id: "q2", kind: "text", text: "Where do you live, and which other places matter?",
    hint: "Each place gets a weather card. Places are saved on this phone. A town you type goes to our server, which keeps it for up to 24 hours. You can leave this empty.",
    fields: [{ id: "home", label: "Where you live", placeholder: "For example, Tel Aviv" }, { id: "other", label: "Other places (separate with commas)", placeholder: "For example, Haifa, Eilat" }],
  },
  {
    id: "q3", kind: "choice", text: "How much news?", hint: "Pictures and refresh times come with the news update.",
    options: [
      { value: "headlines", label: "Headlines only", fx: { size: { news: "compact" }, config: { news: { images: false, depth: "headlines" } } } },
      { value: "pictures", label: "With pictures", score: { morning: 1 }, fx: { size: { news: "full" }, config: { news: { images: true, depth: "pictures" } } } },
      { value: "deep", label: "Deep reading", score: { morning: 1 }, fx: { size: { news: "full" }, config: { news: { images: true, depth: "deep" } } } },
      DECIDE,
    ],
  },
  {
    id: "q4", kind: "choice", text: "Do you follow stocks?", hint: "Information only. Zimpost never tells you to buy or sell.",
    options: [
      { value: "none", label: "No", score: { minimal: 1 }, fx: { hide: ["stocks"] } },
      { value: "few", label: "A few", score: { money: 1 }, fx: { show: ["stocks"], size: { stocks: "compact" } } },
      { value: "many", label: "Many", score: { money: 2 }, fx: { show: ["stocks"], size: { stocks: "full" } } },
      DECIDE,
    ],
  },
  {
    id: "q5", kind: "choice", text: "Which calendars?", hint: "Calendar links are added in Settings, never in the quiz.",
    options: [
      { value: "google", label: "Google", score: { morning: 1 }, fx: { show: ["calendar"] }, note: "Add your Google calendar link in Settings." },
      { value: "outlook", label: "Outlook", score: { morning: 1 }, fx: { show: ["calendar"] }, note: "Add your Outlook calendar link in Settings." },
      { value: "both", label: "Both", score: { morning: 1 }, fx: { show: ["calendar"] }, note: "Add your calendar links in Settings." },
      { value: "none", label: "None", score: { minimal: 1 }, fx: { hide: ["calendar"] } },
      DECIDE,
    ],
  },
  {
    id: "q6", kind: "multi", text: "Notes, lists and spending?", hint: "Switch on what you want on Home.",
    items: [
      { id: "notes", label: "Notes", on: { score: { household: 1 }, fx: { show: ["notes"] } }, off: { fx: { hide: ["notes"] } } },
      { id: "lists", label: "Shopping list and to-do", on: { score: { household: 1 }, fx: { show: ["shopping", "todo"] } }, off: { fx: { hide: ["shopping", "todo"] } } },
      { id: "spending", label: "Spending", on: { score: { money: 1 }, fx: { show: ["budget"] } }, off: { fx: { hide: ["budget"] } } },
    ],
  },
  {
    id: "q7", kind: "choice", text: "Who is this for?", hint: "Sharing comes later. Today nothing is shared with other people.",
    options: [
      { value: "me", label: "Just me", fx: {} },
      { value: "family", label: "My family, later", score: { household: 2 }, fx: {} },
      DECIDE,
    ],
  },
];

// First run (ZP-UI6): the six tiles of the "add everything" flow, in display order. `card` is what a card
// is made with when none of its type exists yet (the same size and fold as a fresh install gives it).
// The tile names are strings (screens/first-run.js); `icon` and `group` match the card's own manifest.
export const FIRST_RUN_TILES = [
  { id: "weather", icon: "sun", group: "today", card: { size: "full", collapsed: false } },
  { id: "calendar", icon: "calendar", group: "today", card: { size: "compact", collapsed: false } },
  { id: "todo", icon: "tasks", group: "today", card: { size: "compact", collapsed: false } },
  { id: "shopping", icon: "cart", group: "home", card: { size: "compact", collapsed: false } },
  { id: "stocks", icon: "stocks", group: "money", card: { size: "full", collapsed: false } },
  { id: "news", icon: "news", group: "world", card: { size: "full", collapsed: false } },
];
