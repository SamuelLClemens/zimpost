| screen | unnamed | nolabel | noalt | heading | landmark | langdir | contrast | unreached | order | nofocus | live | dialog | reflow | motion |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| first-run | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 16 | 0 | 0 | 0 |
| today | 0 | 0 | 0 | 16 | 0 | 0 | 0 | 1 | 14 | 0 | 16 | 0 | 8 | 0 |
| news | 0 | 0 | 0 | 16 | 0 | 0 | 0 | 0 | 2 | 0 | 16 | 4 | 4 | 0 |
| calendar | 0 | 0 | 0 | 8 | 0 | 0 | 0 | 0 | 2 | 0 | 16 | 0 | 4 | 0 |
| lists | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 0 | 16 | 0 | 0 | 0 |
| more | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 4 | 0 | 16 | 0 | 0 | 0 |
| settings | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 16 | 0 | 0 | 0 |
| bin | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 16 | 0 | 0 | 0 |
| checkup | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **all** | **0** | **0** | **0** | **40** | **0** | **0** | **0** | **1** | **27** | **0** | **128** | **4** | **16** | **0** |

Findings (first examples; counts above sum every combination of width, theme and direction):
- bin / live: ['main is a live region (every screen change is read out)', 'update notice has no live region']
- calendar / heading: ['h2 then h4 (Groups)']
- calendar / live: ['main is a live region (every screen change is read out)', 'update notice has no live region']
- calendar / order: ['button.wcard-fold Minimize My days sits 2725 px above the stop before it']
- calendar / reflow: ['200 percent: section.wcard', '320 px: section.wcard']
- first-run / live: ['main is a live region (every screen change is read out)', 'update notice has no live region']
- lists / live: ['main is a live region (every screen change is read out)', 'update notice has no live region']
- lists / order: ['button.btn Add sits 55 px above the stop before it', 'button.wcard-fold Minimize Notes sits 235 px above the stop before it', 'button.wcard-fold Minimize Shopping li sits 160 px above the stop before it']
- more / live: ['main is a live region (every screen change is read out)', 'update notice has no live region']
- more / order: ['button.wcard-fold Minimize Calm sits 1659 px above the stop before it', 'button.wcard-fold Minimize Stocks sits 337 px above the stop before it']
- news / dialog: ['Tab moved focus out of the dialog', 'dialog has no name', 'focus did not move into the dialog', 'focus did not return to the button that opened the dialog']
- news / heading: ['h1 then h3 (Geneva talks resume afte)', 'more than one h1']
- news / live: ['main is a live region (every screen change is read out)', 'update notice has no live region']
- news / order: ['input.  sits 208 px above the stop before it']
- news / reflow: ['200 percent: label.nw-sr', '320 px: label.nw-sr']
- settings / live: ['main is a live region (every screen change is read out)', 'update notice has no live region']
- today / heading: ['h2 then h4 (Groups)', 'h2 then h4 (Sources (up to 24))']
- today / live: ['main is a live region (every screen change is read out)', 'update notice has no live region']
- today / order: ['button.wcard-fold Minimize Budget sits 451 px above the stop before it', 'button.wcard-fold Minimize Calendar sits 235 px above the stop before it', 'button.wcard-fold Minimize Calm sits 280 px above the stop before it', 'button.wcard-fold Minimize News sits 1677 px above the stop before it', 'button.wcard-fold Minimize Notes sits 244 px above the stop before it', 'button.wcard-fold Minimize Shopping li sits 717 px above the stop before it']
- today / reflow: ['200 percent: label.nw-sr', '200 percent: section.wcard', '320 px: label.nw-sr', '320 px: section.wcard']
- today / unreached: ['a.tab More']
