# Sky photos in the app (ZP-RD2-1)

The four photos behind the weekday on Today. They are files of the app (`site/img/sky/`), served from our own
address: no other site is called when the page opens.

Owner rule (2026-12-23): public domain only (CC0 or a public-domain mark). No photo that needs a credit line or
has a "share alike" condition. The owner approved these four files by form on 2026-12-23.

The licence in the table is the one stated on each Wikimedia Commons file page, read on 2026-12-23. It is a record
of what the page says, not legal advice. A new photo needs a new row here before it ships, and the owner's yes
before any download.

| File | Shown when | Source page | Author | Licence on the page |
|---|---|---|---|---|
| `sky-sunrise.jpg` | 30 minutes before sunrise to 45 after | https://commons.wikimedia.org/wiki/File:Sunrise_on_Vereda_del_Lago.jpg | Wilfredo Rodríguez (Wilfredor) | CC0 1.0 |
| `sky-day.jpg` | day | https://commons.wikimedia.org/wiki/File:Quill-shaped_cirrus_cloud.jpg | W.carter | CC0 1.0 |
| `sky-sunset.jpg` | 45 minutes before sunset to 30 after | https://commons.wikimedia.org/wiki/File:Sunset_over_Trommekilen_from_Norrkila_6.jpg | W.carter | CC0 1.0 |
| `sky-night.jpg` | night | https://commons.wikimedia.org/wiki/File:Deathvalleysky_nps_big.jpg | Dan Duriscoe, U.S. National Park Service | Public domain (work of the U.S. federal government) |

## What was changed
Each file was made smaller on this machine: longest side 1,000 px, JPEG quality 60
(`sips -Z 1000 -s format jpeg -s formatOptions 60`). The night photo is a crop. Nothing else was edited.

| File | Bytes |
|---|---|
| `sky-sunrise.jpg` | 155,298 |
| `sky-day.jpg` | 52,768 |
| `sky-sunset.jpg` | 88,087 |
| `sky-night.jpg` | 165,258 |

Total 461,411 bytes. The service worker stores all four at install, so the header works offline.

## Rules for the code
- The page picks the photo from the sun times of the saved place (`skyState` in `site/js/lib/skyline-calc.js`).
  With no saved place the phone's clock picks day (6 to 18) or night. No location is asked for.
- Words on a photo are white on a dark veil that belongs to the words. The browser test measures the brightest
  pixel behind them: at least 4.5 to 1 (`scripts/browser/test_skyline.py`).
- A photo that cannot load is left out: dark ink, white words.
- A person's own photo (slice ZP-RD2-4) comes from the phone's photo picker, stays on the device, and never
  enters this folder or the repository.

## Six more pictures, chosen by the owner on 2026-12-25 (not in the app yet)
The owner allowed these six downloads and wants all of them offered in Settings. They wait in
`docs/mockups/home-2026-12-25/sky-choices/` and move to `site/img/sky/` with slice HR-2. The licence is what each page said on 2026-12-25.
Each original matched the checksum Wikimedia lists. Then: longest side 1,000 px, JPEG quality 60, camera details removed. No other edit.

| File | What it shows (looked at) | Source page | Author | Licence on the page | Bytes |
|---|---|---|---|---|---|
| `night-joshua.jpg` | One big dark tree in the middle, Milky Way, green sky, a small lamp at the lower left | https://commons.wikimedia.org/wiki/File:Joshua_tree_at_Night_(53433006777).jpg | Anna Cirimele, NPS | Public domain (U.S. National Park Service) | 112,275 |
| `night-joshua-wide.jpg` | Dark tree low in the middle, grey sky with stars; nearly without colour | https://commons.wikimedia.org/wiki/File:Stars_and_Milky_Way_above_a_Joshua_tree_(53433923406).jpg | Anna Cirimele, NPS | Public domain (U.S. National Park Service); the page is marked "review needed" | 85,852 |
| `night-tatra.jpg` | Mountain at the right, Milky Way, orange glow over a lake at the left | https://commons.wikimedia.org/wiki/File:Starry_sky_over_the_Tatras_(Unsplash).jpg | Štefan Štefančík | CC0; the page is marked "review needed" | 93,093 |
| `sunset-denali.jpg` | Orange sky, dark mountains at the bottom; calm in the middle | https://commons.wikimedia.org/wiki/File:The_sky_and_mountains_glow_orange_as_the_sun_%22sets%22_during_the_summer_solstice_on_Wednesday,_June_21,_2017._During_the_summer_(6e8a6360-9c8c-455c-81b0-af9079cff4f5).JPG | Emily Mesner, NPS | Public domain (U.S. National Park Service) | 37,033 |
| `sunset-valley.jpg` | Blue sky, a few pink clouds, desert plain in the lower third | https://commons.wikimedia.org/wiki/File:Queen_Valley_and_Ryan_Mountain_at_sunset_(50785620012).jpg | Emily Hassell, NPS | Public domain (U.S. National Park Service) | 73,859 |
| `sunset-lake.jpg` | Pink sky and a snow mountain in a still lake, frosty stones in front. The page title says open water at sunset | https://commons.wikimedia.org/wiki/File:Open_Water_During_Sunset_(Unsplash).jpg | Ruston Youngblood | CC0; the page is marked "review needed" | 91,527 |

- First choice when nothing is chosen: `night-tatra.jpg` and `sunset-denali.jpg`, still to be proved inside the ring. In
  `night-joshua.jpg` the tree stands where the reading is written.
- The two present pictures (night and sunset) stay as choices too, so nothing is taken away.
