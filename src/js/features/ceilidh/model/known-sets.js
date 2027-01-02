/** Rythmes proposés pour une figure. */
export const RHYTHMS = [
  "reel",
  "jig",
  "slide",
  "hornpipe",
  "polka",
  "slip jig",
  "waltz",
  "mazurka",
  "march",
  "barndance",
  "fling",
];

/**
 * Sets de céilí connus : le rythme et le nombre de mesures de chaque figure.
 * Les durées varient d'un endroit à l'autre : elles se changent dans le programme.
 */
export const KNOWN_SETS = [
  {
    name: "Caledonian (Clare)",
    figures: "reel 128, reel 96, reel 192, jig 224, reel 192, hornpipe 160",
  },
  {
    name: "Long Caledonian",
    figures: "reel 72, reel 48, reel 88, jig 152, reel 104, hornpipe 176",
  },
  {
    name: "Kilrush Caledonian",
    figures: "reel 80, reel 64, reel 136, reel 112, jig 136, hornpipe 160",
  },
  { name: "Clare Lancers", figures: "reel 160, reel 192, reel 144, reel 192, reel 192" },
  {
    name: "Ballyvourney Jig Set (figures 1 à 5)",
    figures: "slide 88, slide 104, slide 104, slide 136, slide 120",
  },
  { name: "Connemara Reel Set (3 premières figures)", figures: "reel 160, reel 192, reel 184" },
  { name: "Doire Cholm Cille", figures: "reel 128, reel 160, reel 144, jig 104, hornpipe 152" },
  { name: "Donegal", figures: "jig 88, polka 144, jig 144, polka 240, reel 152" },
  { name: "Fermanagh", figures: "polka 112, polka 168, reel 128, hornpipe 112" },
  { name: "Sligo", figures: "reel 248, jig 192, polka 120, hornpipe 112" },
  { name: "Knocknaboule", figures: "slide 104, slide 136, slide 168, polka 104, hornpipe 160" },
  { name: "Kiltimagh", figures: "jig 64, jig 88, reel 72, polka 96" },
  { name: "Antrim Square (2 premières figures)", figures: "reel 144, jig 136" },
  { name: "Ballycroy", figures: "jig 224, polka 184" },
  { name: "Foxhunter", figures: "reel 208, hornpipe 184, polka 136, jig 152" },
  { name: "Victoria Jig", figures: "jig 192, jig 224, jig 280, jig 288, jig 272" },
  { name: "East Mayo", figures: "reel 232, jig 264, polka 192" },
  { name: "East Galway Reel (version courte)", figures: "reel 56, reel 72, reel 88" },
  {
    name: "Meelick Polka (4 premières figures)",
    figures: "polka 152, polka 112, polka 280, polka 216",
  },
  { name: "South Kerry (3 premières figures)", figures: "polka 88, jig 152, polka 104" },
  {
    name: "Tory Island (4 premières figures)",
    figures: "slide 88, polka 120, polka 152, polka 216",
  },
  {
    name: "Brandon / Cloghane (4 premières figures)",
    figures: "polka 96, polka 160, polka 192, polka 192",
  },
  { name: "Skirdagh (2 premières figures)", figures: "jig 208, polka 136" },
].map(({ name, figures }) => ({ name, figures: readFigures(figures) }));

/**
 * « reel 128, 3 x slip jig 48 » → `[{ rhythm, bars }]`. Accepte le rythme au pluriel, avant ou après
 * le nombre, et une figure par ligne ; ce qui n'est pas compris est ignoré.
 */
export function readFigures(text) {
  return text
    .toLowerCase()
    .split(/[,;+\n]/)
    .flatMap((part) => {
      const rhythm = listLongestFirst().find((name) => part.includes(name));
      const bars = Number(/\d{2,3}/.exec(part)?.[0]);
      if (!rhythm || !bars) return [];
      const count = Number(/(\d)\s*[x×]/.exec(part)?.[1] || 1);
      return Array.from({ length: count }, () => ({ rhythm, bars }));
    });
}
/** « slip jig » avant « jig ». */
function listLongestFirst() {
  return [...RHYTHMS].sort((a, b) => b.length - a.length);
}
