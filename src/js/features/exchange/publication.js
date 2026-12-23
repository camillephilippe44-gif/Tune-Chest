/** Répertoire à publier pour un groupe : les morceaux et les suites, sans rien de personnel. */

/**
 * `context` : le répertoire choisi, ou "" pour tout. Les morceaux privés ou à apprendre ne partent
 * pas, ni les suites qui en contiennent. `getCategory(set)` rend le rythme d'une suite.
 */
export function createPublication({ tunes, sets }, context, getCategory) {
  const isChosen = ({ ctx = [] }) => !context || ctx.includes(context);
  const chosen = tunes.filter((tune) => !tune.learn && !tune.priv && isChosen(tune));
  const ids = new Set(chosen.map(({ id }) => String(id)));
  const isComplete = (set) => set.ids.every((id) => ids.has(String(id)));
  return {
    app: "tune-chest",
    v: 2,
    name: context || "Répertoire",
    tunes: chosen.map(copyTune),
    sets: sets
      .filter((set) => isChosen(set) && isComplete(set))
      .map((set) => copySet(set, getCategory(set))),
  };
}

/** Les notes, les étoiles et le niveau restent personnels. */
const copyTune = (tune) => {
  const [grid = null, ...others] = [tune.grid, ...(tune.galt || [])].filter(
    (candidate) => candidate && !candidate.priv,
  );
  return {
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
    grid,
    galt: others,
    alts: tune.alts || [],
    vlbl: tune.vlbl || "",
    from: tune.from || "",
    links: tune.links || [],
    abc: tune.abc || "",
    pop: tune.pop || 0,
    diff: tune.diff || 0,
    hist: tune.hist || "",
    added: tune.added || 0,
    ctx: tune.ctx || [],
  };
};
const copySet = (set, category) => ({
  name: set.name,
  cat: category,
  ids: set.ids.map(String),
  ctx: set.ctx || [],
  tr: set.tr || undefined,
  num: set.num || undefined,
});
