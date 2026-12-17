// Example data only. Every name, place, price and story here is invented.
const PEOPLE = { ada: { n: "Ada", c: "sun" }, bo: { n: "Bo", c: "sky" }, cleo: { n: "Cleo", c: "purple" }, finn: { n: "Finn", c: "green" } };
const STORIES = [
  { id: "ship", sec: "World", art: "harbour", t: "First cargo ship sails the reopened northern route", s: "The crew expects to reach port on Sunday. Two more ships wait for the same weather window.", ago: "1 h", src: "Example News" },
  { id: "train", sec: "Business", art: "train", t: "A new night train links five cities before breakfast", s: "Tickets for the first month sold out in a day. The operator plans a second line.", ago: "2 h", src: "Sample Times" },
  { id: "sky", sec: "Science", art: "stars", t: "Astronomers map a quiet corner of the sky", s: "The new map holds three times more faint stars than the last one.", ago: "3 h", src: "Example News" },
  { id: "cup", sec: "Sport", art: "stadium", t: "Cup final goes to extra time in front of a full house", s: "A late goal settled it. Both teams return in the spring.", ago: "4 h", src: "Sample Sport" },
  { id: "vote", sec: "World", map: "Valdoria", t: "Valdoria votes on a new water plan", s: "Results are expected tomorrow morning.", ago: "5 h", src: "Sample Times" },
  { id: "market", sec: "Business", art: "market", t: "Old covered market gets a second life as a shared kitchen", s: "Forty small food makers move in next month.", ago: "6 h", src: "Example News" },
  { id: "snow", sec: "World", art: "mountains", t: "Snow arrives early, and hikers are pleased", s: "Mountain huts open two weeks ahead of plan.", ago: "7 h", src: "Example News" },
  { id: "rate", sec: "Business", t: "Central bank keeps its rate, as expected", s: "The next decision comes in February.", ago: "8 h", src: "Sample Times" },
  { id: "light", sec: "Science", art: "coast", t: "Lighthouse keepers open the doors for one weekend", s: "Visitors can see the old lamp working.", ago: "9 h", src: "Example News" },
];
const story = (id) => STORIES.find((x) => x.id === id);
const EVENTS = [
  { h: 8, e: 8.75, who: "finn", t: "School run", at: "8:00" }, { h: 10, e: 11, who: "ada", t: "Dentist", at: "10:00" },
  { h: 12.5, e: 13.5, who: "bo", t: "Lunch with the team", at: "12:30" }, { h: 14, e: 15, who: "ada", t: "Call with the builder", at: "14:00" },
  { h: 16, e: 17.5, who: "cleo", t: "Swimming", at: "16:00" }, { h: 17, e: 18, who: "bo", t: "Busy", at: "17:00" }, { h: 18.5, e: 19.5, who: "finn", t: "Band practice", at: "18:30" },
];
const TODO = [{ id: "t1", t: "Send the school form", d: "Today" }, { id: "t2", t: "Book the car service", d: "Today" }, { id: "t3", t: "Water the plants", d: "Friday" }, { id: "t4", t: "Return library books", d: "Saturday" }, { id: "t5", t: "Plan the birthday cake", d: "Sunday" }];
const SHOP = [{ id: "s1", t: "Milk" }, { id: "s2", t: "Bread" }, { id: "s3", t: "Tomatoes" }, { id: "s4", t: "Candles" }, { id: "s5", t: "Rice" }];
const CHORES = [{ id: "c1", t: "Empty the dishwasher", who: "finn" }, { id: "c2", t: "Feed the cat", who: "cleo" }, { id: "c3", t: "Take out the bins", who: "bo" }];
const MSG = [{ who: "bo", t: "Home at seven. I can bring bread.", at: "9:12" }, { who: "cleo", t: "Who has my swim bag?", at: "8:40" }];
const HOURS = [["Now", 9, "cloud"], ["10", 10, "cloud"], ["11", 11, "sun"], ["12", 12, "sun"], ["13", 13, "sun"], ["14", 13, "cloud"], ["15", 12, "cloud"], ["16", 10, "rain"], ["17", 9, "rain"]];
const WEEK = [["Today", 8, 13, "sun"], ["Friday", 6, 10, "rain"], ["Saturday", 5, 9, "cloud"], ["Sunday", 4, 11, "sun"], ["Monday", 6, 12, "sun"], ["Tuesday", 7, 11, "cloud"], ["Wednesday", 5, 8, "rain"]];
// k: colour group. v: the value on the small card. tile: the size Home starts with.
const CARDS = [
  { id: "weather", n: "Weather", g: "today", i: "cloud", v: "9°, sun by eleven", tile: "m" },
  { id: "calendar", n: "Calendar", g: "today", i: "calendar", v: "3 today, next at 10:00", tile: "m" },
  { id: "shopping", n: "Shopping", g: "home", i: "bag", v: "5 to buy", tile: "s" },
  { id: "meals", n: "Dinner", g: "home", i: "pot", v: "Tomato soup", tile: "s" },
  { id: "budget", n: "Budget", g: "money", i: "wallet", v: "412 left this month", tile: "s" },
  { id: "habits", n: "Habits", g: "me", i: "ring", v: "2 of 3 today", tile: "s" },
  { id: "stocks", n: "Stocks", g: "money", i: "chart", v: "3 followed", tile: "m" },
  { id: "family", n: "Family", g: "home", i: "people", v: "2 new messages", tile: "m" },
  { id: "notes", n: "Notes", g: "me", i: "note", v: "Cake ideas", tile: "s" },
  { id: "people", n: "People", g: "home", i: "cake", v: "Birthday in 3 days", tile: "s" },
  { id: "sports", n: "Sport", g: "world", i: "ball", v: "Final tonight, 20:00", tile: "s" },
  { id: "tools", n: "Tools", g: "me", i: "tool", v: "Timer, units, tip", tile: "s" },
];
