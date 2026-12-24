# MP-1c: a shape for every card on Today

## Forms (tile view only; other pages keep their one-line text)

| Form | What it shows | Cards |
|---|---|---|
| big | one large figure and its unit | weather, budget |
| checks | the count and one open ring for each | to-do |
| list | rows, never cut; News takes the full width | news, shopping |
| pair | a name, then when | people |
| marks | one square for each habit or for each of the last 7 days | habits, My days |
| week | one bar for each of the next 7 days | calendar |
| keys | short words side by side | tools |
| say | one sentence in the display face | calm |
| line | plain text | stocks, notes, sports, meals, glance, any card with nothing to count |

To-do and Calendar repeat Now and Next, so their tiles show a count and context, never a title. At a glance also leaves the next event and the sun times off its Today tile; the opened card keeps them.

Tiles carry no icon circle, so the logo group colour is no longer on Today tiles; card pages keep it.

## Loading
- A tile that waits draws grey bars and keeps the height it had last time on this phone.
- Device-only key `device.today-shape`: tile heights, whether Next and Later had rows, which cards were empty.
  No titles, no text, never the layout.

## Edge cases
- No city: the weather tile says so in plain text.
- No events: Calendar shows seven empty bars, each with its day letter, and "Next 7 days" (no second "nothing" message).
- No key: each card shows its own sentence as a line.
- Every card empty: they fold into the "Not set up yet" row.
- One card only: the tile keeps its form and its column.
- Very long titles and large text: tiles grow; nothing is clamped.
- Dark and light sky: forms use the text and line tokens only.
- Offline with old data: the weather tile keeps its age note.
- A saved card order from an older version: the order is read, never written. Two equal forms can then
  meet; the cards stay where the person put them.
