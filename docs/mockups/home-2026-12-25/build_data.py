#!/usr/bin/env python3
"""Writes data.js from sky.json. Run: python3 -I build_data.py sky.json   (made-up events, computed sun and moon)"""
import json, sys
from pathlib import Path
k = json.loads(Path(sys.argv[1]).read_text())
busy = {"date": "Wednesday 20 January", "sky": k["busy"],
        "weather": {"temp": [1, 1, 0, 0, 0, 0, 1, 1, 2, 3, 5, 6, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2],
                    "rainMm": [{14: 0.6, 15: 1.4, 16: 0.9}.get(h, 0) for h in range(24)],
                    "cloud": [20] * 8 + [40, 45, 55, 70, 85, 90] + [100] * 3 + [80, 60, 50, 40, 30, 30, 30]},
        "events": [{"from": a, "to": b, "title": t} for a, b, t in [
            ("07:30", "07:50", "School run"), ("08:15", "08:45", "Stand-up"), ("09:00", "10:00", "Budget review"),
            ("09:30", "10:15", "Call with the builder"), ("10:30", "11:00", "Dentist"), ("12:30", "13:15", "Lunch with Dana"),
            ("15:00", "16:00", "Planning"), ("18:00", "19:00", "Piano lesson"), ("20:30", "21:00", "Call home")]],
        "tasks": ["Pay water bill", "Buy stamps", "Book train tickets"]}
empty = {"date": "Thursday 28 January", "sky": k["empty"],
         "weather": {"temp": [-2, -2, -3, -3, -3, -4, -4, -3, -2, 0, 2, 3, 4, 5, 5, 4, 3, 1, 0, -1, -1, -2, -2, -2],
                     "rainMm": [0] * 24, "cloud": [10] * 24}, "events": [], "tasks": []}
hard = {"date": busy["date"], "sky": None, "weather": None, "offline": True, "tasks": ["Pay water bill"],
        "events": [{"from": "09:00", "to": "10:30", "title": "Quarterly planning meeting with the regional partners and the finance team"},
                   {"from": "14:00", "to": "15:00", "title": "Parent and teacher conversation about the spring excursion"}]}
busy["weather"] |= {"feels": [-1, -1, -2, -2, -2, -2, -1, -1, 0, 1, 3, 4, 5, 5, 3, 3, 2, 2, 1, 1, 1, 1, 0, 0],
                    "windKmh": [6, 6, 5, 5, 5, 6, 7, 8, 9, 10, 12, 14, 17, 20, 26, 28, 25, 20, 16, 13, 11, 10, 9, 8],
                    "humidity": [82, 83, 84, 85, 86, 86, 85, 84, 80, 75, 70, 66, 64, 68, 88, 92, 91, 86, 82, 80, 80, 81, 82, 83],
                    "uv": [0] * 9 + [0, 1, 1, 1, 1] + [0] * 10}
empty["weather"] |= {"feels": [-4, -4, -5, -5, -5, -6, -6, -5, -4, -2, 0, 2, 3, 4, 4, 3, 1, -1, -2, -3, -3, -4, -4, -4],
                     "windKmh": [4] * 8 + [5, 6, 7, 8, 8, 8, 7, 6] + [5] * 8,
                     "humidity": [88] * 9 + [80, 72, 65, 60, 57, 58, 62, 70, 78] + [84] * 6,
                     "uv": [0] * 10 + [1, 1, 2, 1, 1] + [0] * 9}
HEAD = """// Shared made-up test days for the home page mock-ups: the same facts for every design. Written by build_data.py.
// Sun and moon are computed for 47.37 N, 8.54 E. Values are minutes after midnight on the phone clock (null = none that day).
// sunAlt and moonAlt: degrees above the horizon, every 15 minutes, 97 values.
// weather: 24 hourly values each; temp and feels in C, rainMm, cloud and humidity in percent, windKmh, uv index.
// Address: ?day=busy|empty|hard&at=07:00&theme=light|dark&big=1 (big = 200 percent text)
"""
TAIL = """
(() => {
  const q = new URLSearchParams(location.search);
  const [h, m] = (q.get('at') || '07:00').split(':').map(Number);
  const name = q.get('day') || 'busy';
  window.VIEW = { day: window.DAYS[name], dayName: name, now: h * 60 + m, theme: q.get('theme') || 'light', big: q.get('big') === '1' };
  document.documentElement.dataset.theme = window.VIEW.theme;
  if (window.VIEW.big) document.documentElement.style.fontSize = '200%';
})();
"""
Path(__file__).with_name("data.js").write_text(HEAD + "window.DAYS = " + json.dumps({"busy": busy, "empty": empty, "hard": hard}, separators=(",", ":")) + ";" + TAIL)
