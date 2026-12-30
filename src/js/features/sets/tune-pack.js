/** Morceaux prêts à écrire dans un fichier. Un champ `undefined` n'y figure pas. */

/** Ce qui décrit le morceau lui-même. */
export const packReceivedTune = (tune) => ({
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
  vs: tune.vs || undefined,
  grid: tune.grid || null,
  galt: tune.galt || [],
  abc: tune.abc || "",
});

/** Avec aussi ce que la personne y a ajouté : niveau, notes, liens, versions… */
export const packWholeTune = (tune) => ({
  ...packReceivedTune(tune),
  stars: tune.stars || 0,
  lvl: tune.lvl || 0,
  pop: tune.pop || 0,
  diff: tune.diff || 0,
  alts: tune.alts || [],
  vlbl: tune.vlbl || "",
  from: tune.from || "",
  links: tune.links || [],
  wip: Boolean(tune.wip),
  av: tune.av || undefined,
  note: tune.note || "",
  hist: tune.hist || "",
  learn: Boolean(tune.learn),
  ctx: tune.ctx || [],
});
