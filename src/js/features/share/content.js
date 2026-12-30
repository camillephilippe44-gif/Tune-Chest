/** Ce qui part quand on partage : morceaux, suites, setlist. */

/** `listPublicGrids(tune)` : les grilles que l'on accepte de montrer ; `getCategory(set)`. */
export function createShareContent({ tunes, sets, setlist }, { listPublicGrids, getCategory }) {
  const content = {
    app: "tune-chest",
    v: 2,
    tunes: tunes.map((tune) => copyTune(tune, listPublicGrids(tune))),
    sets: sets.map((set) => copySet(set, getCategory(set))),
  };
  return setlist ? { ...content, sl: setlist } : content;
}

const copyTune = (tune, [grid = null, ...otherGrids]) => ({
  id: String(tune.id),
  title: tune.title,
  ot: tune.ot || undefined,
  rhythm: tune.rhythm,
  key: tune.key,
  parts: tune.parts || 0,
  bars: tune.bars || 0,
  src: tune.src || "",
  sty: tune.sty || "",
  kl: tune.kl ? 1 : 0,
  comp: tune.comp || "",
  hist: tune.hist || undefined,
  vs: tune.vs || undefined,
  grid,
  galt: otherGrids,
  abc: tune.abc || "",
});
const copySet = (set, category) => ({
  name: set.name,
  cat: category,
  ids: set.ids.map(String),
  ctx: [],
  tr: set.tr || undefined,
  kb: set.kb || undefined,
  sp: set.sp || undefined,
  num: set.num || undefined,
  uid: set.uid || undefined,
});

/** Versions de plus en plus légères du même contenu, pour tenir dans un QR code. */
export function listLighterContents(content) {
  const removeFrom = (names) => ({
    ...content,
    tunes: content.tunes.map((tune) =>
      Object.fromEntries(Object.entries(tune).filter(([name]) => !names.includes(name))),
    ),
  });
  return [content, removeFrom(["hist", "galt"]), removeFrom(["hist", "galt", "grid"])];
}

const plural = (count, one, many = `${one}s`) => `${count} ${count > 1 ? many : one}`;

/** « 3 morceaux · 1 suite · la setlist · 2 grilles » */
export function describeContent({ tunes, sets, setlist }) {
  const gridCount = tunes.filter(({ grid }) => grid?.m?.length).length;
  return [
    plural(tunes.length, "morceau", "morceaux"),
    sets.length && plural(sets.length, "suite"),
    setlist && "la setlist",
    plural(gridCount, "grille"),
  ]
    .filter(Boolean)
    .join(" · ");
}
