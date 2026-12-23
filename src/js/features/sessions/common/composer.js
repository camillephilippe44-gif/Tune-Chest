/** Créer une suite avec des morceaux en commun, touchés dans l'ordre. */
import { displayTitle } from "../../../shared/legacy.js";
import { importTunes } from "../../../shared/legacy-sessions.js";
import { copyTuneForSharing } from "../../../shared/legacy-sharing.js";
import { common } from "../state.js";
import { render } from "../templates.js";

export function createComposer(context) {
  const { card, ...refs } = render("composer").refs;
  const chosen = [...common.chosen]
    .map((key) => common.repertoire.tunes.find((tune) => tune.key === key))
    .filter(Boolean);
  if (chosen.length) refs.titles.textContent = chosen.map(({ title }) => title).join(" → ");
  else refs.titles.removeAttribute("translate");
  refs.create.disabled = !chosen.length;
  refs.create.addEventListener("click", () => {
    createSet(chosen, refs.name.value.trim(), context);
  });
  refs.clear.addEventListener("click", () => {
    common.chosen.clear();
    context.redraw();
  });
  return card;
}

/** Mes propres versions d'abord ; les autres morceaux sont importés avec la suite. */
function createSet(chosen, name, { findOwnTune, redraw }) {
  const tunes = chosen.map(({ title, best }) => {
    const ownTune = findOwnTune(title);
    const isKnown = ownTune && !ownTune.learn;
    return isKnown ? { ...copyTuneForSharing(ownTune), id: String(ownTune.id) } : { ...best.tune };
  });
  const titles = tunes.map(({ title }) => displayTitle(title)).join(" / ");
  const ids = tunes.map(({ id }) => String(id));
  // D'abord quitter ce mode : l'import redessine l'écran lui-même.
  common.chosen.clear();
  common.isComposing = false;
  redraw();
  importTunes(tunes, [{ name: name || titles, ids, cat: "" }]);
}
