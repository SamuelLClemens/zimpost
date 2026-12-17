// Drawn pictures for the mock-ups: flat, poster-like, in the logo colours. They stand in for free-licence photos.
let sid = 0;
const C = { gold: "#FFC21A", orange: "#F58220", rust: "#C2551A", navy: "#1C2F6B", ink: "#0F1420", sky: "#6EC1FF", pale: "#CFE6F5", purple: "#6A3FA6", lilac: "#B99AD9", cream: "#FFF3D6", green: "#3F7D4E", deep: "#1F4D3A", sea: "#2B6CC4", sand: "#E9CF9A" };
const r = (x, y, w, h, f, e = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${e}/>`;
const p = (d, f, e = "") => `<path d="${d}" fill="${f}" ${e}/>`;
const c = (x, y, q, f, e = "") => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}" ${e}/>`;
const ln = (d, s, w = 4) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const sky = (a, b) => { const id = "g" + (++sid); return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>${r(0, 0, 800, 450, `url(#${id})`)}`; };

const SCENES = {
  harbour: () => sky("#F9B55B", C.cream) + c(590, 170, 62, C.orange) + p("M0 250L120 205L260 245L420 195L560 250L800 215V320H0z", C.lilac) + r(0, 290, 800, 160, C.sea)
    + rep(5, (i) => r(440 + (i % 2) * 40, 305 + i * 26, 250 - i * 22, 7, C.gold, 'opacity=".55" rx="3"'))
    + p("M90 300H470L440 362H130z", C.navy) + r(330, 232, 78, 68, C.cream) + r(342, 246, 54, 12, C.navy) + r(350, 200, 24, 32, C.orange)
    + rep(4, (i) => r(128 + i * 47, 262, 43, 38, [C.rust, C.gold, C.sky, C.green][i])) + rep(3, (i) => r(128 + i * 47, 226, 43, 36, [C.sky, C.rust, C.cream][i]))
    + ln("M700 320V110L560 150M700 110L770 150M700 190L640 320M590 142V215", C.ink, 7),
  mountains: () => sky("#7FB7E6", C.cream) + c(190, 120, 46, C.gold) + p("M0 310L150 170L250 250L400 90L560 260L660 180L800 300V450H0z", C.purple)
    + p("M400 90L455 148L420 170L398 145L370 172L345 148z", C.cream) + p("M660 180L694 212L664 224L632 206z", C.cream) + p("M0 340L180 270L370 330L560 280L800 345V450H0z", C.navy)
    + p("M0 375Q400 335 800 375V450H0z", C.sky) + rep(13, (i) => p(`M${i * 66 - 20} 392l22-74l22 74z`, C.deep)),
  city: () => sky("#17254F", "#8C5AA8") + c(640, 95, 38, C.cream) + rep(40, (i) => c((i * 97) % 800, (i * 53) % 190, 1.8, C.cream))
    + rep(11, (i) => r(i * 75 - 10, 190 + ((i * 67) % 120), 70, 300, i % 2 ? "#22315F" : "#131D3F"))
    + rep(66, (i) => ((i * 7) % 5 ? r((i % 11) * 75 + 4 + (Math.floor(i / 11) % 3) * 18, 325 + Math.floor(i / 11) * 19, 9, 11, i % 3 ? C.gold : C.orange) : "")) + p("M0 432H800V450H0z", C.ink),
  stadium: () => sky("#24407E", "#9FC6E8") + p("M0 260Q400 130 800 260V330H0z", C.navy) + rep(26, (i) => c(24 + i * 30, 262 - Math.sin((i / 25) * 3.14) * 44, 7, [C.gold, C.orange, C.cream, C.sky][i % 4]))
    + rep(26, (i) => c(10 + i * 31, 286 - Math.sin((i / 25) * 3.14) * 34, 7, [C.cream, C.sky, C.gold, C.orange][i % 4])) + p("M0 310Q400 250 800 310V450H0z", C.green)
    + p("M120 450L230 300H570L680 450z", "#4C9160") + ln("M400 283V450M230 345H570", C.cream, 4) + `<ellipse cx="400" cy="362" rx="90" ry="30" fill="none" stroke="${C.cream}" stroke-width="4"/>`
    + ln("M70 270V60M730 270V60", C.ink, 8) + r(30, 34, 80, 34, C.cream, 'rx="5"') + r(690, 34, 80, 34, C.cream, 'rx="5"') + c(400, 362, 11, C.cream),
  stars: () => sky("#0B1030", "#4A2F7E") + rep(90, (i) => c((i * 131) % 800, (i * 71) % 300, (i % 3) + 0.8, i % 7 ? C.cream : C.gold)) + p("M120 -20Q480 120 800 60L800 130Q460 190 60 20z", C.lilac, 'opacity=".22"')
    + p("M0 350Q200 290 420 340T800 320V450H0z", "#141C3C") + r(300, 270, 190, 90, C.cream) + p("M300 270A95 95 0 0 1 490 270z", C.sand) + p("M402 178L440 190L416 270H378z", C.ink) + r(375, 306, 40, 54, C.navy) + ln("M410 240L500 120", C.gold, 5),
  train: () => sky("#9FD0F2", C.cream) + c(660, 100, 40, C.gold) + p("M0 250Q200 150 420 230T800 200V450H0z", "#8DB48A") + p("M0 320Q260 250 520 320T800 300V450H0z", C.green)
    + r(0, 262, 800, 16, C.cream) + rep(7, (i) => r(40 + i * 120, 278, 22, 120, C.sand) + p(`M${62 + i * 120} 320Q${111 + i * 120} 270 ${160 + i * 120} 320V278H${62 + i * 120}z`, C.sand))
    + p("M120 198H600Q670 200 690 262H120z", C.orange) + r(120, 236, 560, 9, C.navy) + rep(8, (i) => r(150 + i * 54, 208, 40, 20, C.navy, 'rx="4"')) + p("M600 208Q640 210 655 230H600z", C.navy),
  market: () => sky("#F7D9A0", C.cream) + r(0, 60, 800, 250, "#D8A36A") + rep(6, (i) => r(40 + i * 130, 90, 70, 90, C.rust, 'rx="35"'))
    + rep(3, (k) => rep(8, (i) => p(`M${30 + k * 260 + i * 28} 190h28l6 56a17 14 0 0 1-34 0z`, i % 2 ? C.cream : [C.orange, C.sea, C.purple][k])) + r(34 + k * 260, 320, 226, 80, C.navy))
    + rep(27, (i) => c(58 + Math.floor(i / 9) * 260 + (i % 9) * 23, 316 - (i % 2) * 12, 14, [C.rust, C.gold, C.green, C.orange][i % 4])) + r(0, 400, 800, 50, C.sand),
  coast: () => sky(C.sky, C.cream) + c(160, 110, 48, C.gold) + r(0, 240, 800, 210, C.sea) + rep(6, (i) => ln(`M${30 + i * 130} ${290 + (i % 3) * 34}q20-12 40 0t40 0`, C.pale, 5))
    + p("M470 450Q500 280 620 250T800 230V450z", C.green) + p("M610 252h60l-10-140h-40z", C.cream) + r(617, 150, 46, 22, C.orange) + r(614, 200, 52, 22, C.orange) + r(616, 88, 48, 26, C.ink) + p("M612 88h56l-28-26z", C.orange),
};
const ART_ALT = { harbour: "container ship in a harbour", mountains: "mountains above a lake", city: "city at night", stadium: "football stadium", stars: "observatory under the stars", train: "train on a viaduct", market: "street market", coast: "lighthouse on a coast" };
function scene(k) { return `<svg class="art" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Drawn example picture: ${ART_ALT[k]}">${SCENES[k]()}</svg>`; }
// Our own map of an invented country, used when no free picture fits.
function mapArt(name) {
  return `<svg class="art" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Map of ${name}, an invented country">${r(0, 0, 800, 450, "var(--surface-2)")}<g stroke="var(--border-strong)" stroke-width="3" stroke-linejoin="round">${p("M210 120L330 70L470 95L590 80L640 170L600 260L650 340L520 390L400 350L290 385L190 310L225 220z", "var(--surface)")}</g><g fill="none" stroke="var(--line)" stroke-width="3"><path d="M330 70L370 210L225 220M370 210L600 260M370 210L400 350M470 95L490 235"/></g>${c(490, 205, 30, "var(--accent-fill)", 'opacity=".3"')}${c(490, 205, 12, "var(--accent-fill)")}</svg>`;
}
// The top band of Home: one flat sky colour behind the words, so contrast is fixed.
function band() {
  return `<svg class="bandart" viewBox="0 0 1200 220" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><circle class="b-sun" cx="960" cy="92" r="44"/><path class="b-h1" d="M420 220L640 130L760 178L900 96L1060 172L1200 120V220z"/><path class="b-h2" d="M300 220Q560 150 820 196T1200 170V220z"/><path class="b-h3" d="M0 220Q360 186 700 208T1200 198V220z"/></svg>`;
}
