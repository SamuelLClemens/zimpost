# Calendar holidays, Shabbat times and Torah portions (slice C)

What each set shows, where it comes from, and how sure it is. Nothing here is a ruling on observance:
communities differ, and the card says so.

| Set | Source | Certainty |
|---|---|---|
| USA | Federal holidays fixed by statute, 5 U.S.C. 6103 (published by OPM); Valentine's Day, Mother's Day, Father's Day and Halloween marked as widely kept days | Rule-based, checked by `scripts/test_holidays.js` against known 2026 dates. Observed days (weekend shifts) are not shown. |
| Christian | Western and Orthodox Easter by the standard computus; Ash Wednesday, Palm Sunday, Good Friday, Ascension and Pentecost counted from Easter; Advent, Christmas, Epiphany, All Saints fixed | Rule-based, tested. Orthodox Christmas is shown on its Gregorian date. |
| Muslim | The browser's Umm al-Qura calendar (`Intl`, `islamic-umalqura`) | **ESTIMATED.** The real day follows the moon sighting and can differ by one or two days. Every entry says so. |
| Jewish, Israel (national days), Rosh Chodesh, Torah portion | Hebcal.com public service through `/api/holidays` (Israel or diaspora schedule), kept on the phone for 30 days | Third-party data, credited in the card. |
| Shabbat times | Computed on the phone from the saved city (sunrise algorithm). Candle lighting 18 minutes before sunset, Havdalah when the sun is 8.5 degrees below the horizon | About one to two minutes. Some places keep 40 minutes (Jerusalem) or another nightfall; ask the community. |

Privacy: `/api/holidays` receives only a year and the Israel switch. The saved city never leaves the phone.
Times use the phone's own time zone, so they are right while the phone is in or near the saved city.
