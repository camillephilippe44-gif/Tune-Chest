/** Cocher ce qui accompagne le nom d'un titre dans le Live : pour tous, ou pour un seul. */
import { saveData, translate } from "../../bridges/live-view.js";
import * as heads from "../../services/my-heads.js";
import { SETS, SONGS } from "../../services/my-live.js";
import { render } from "./templates.js";

const PLACES = {
  [heads.IN_SETLIST]: "📋 Nom dans la setlist",
  [heads.ON_PAGE]: "📄 Titre en haut de la page",
};
const NAMES = {
  [heads.NUMBER]: "Numéro",
  [heads.RHYTHM]: "Rythme",
  [heads.TUNES]: "Morceaux",
  [heads.SINGER]: "Qui chante",
  [heads.ARTIST]: "Artiste",
  [heads.KEYS]: "Tonalités",
  [heads.CAPOS]: "Capos",
  [heads.INSTRUMENTS]: "Instruments",
  [heads.DURATION]: "Durée",
  [heads.CHAINED]: "Enchaînements",
  [heads.PRESENTER]: "Qui présente",
  [heads.REMARK]: "Remarque",
  [heads.REMINDER]: "Mes rappels",
  [heads.NEXT]: "Titre suivant",
};

/** Ce qu'une suite, ou une chanson, n'a jamais. */
const MISSING = { [SETS]: [heads.SINGER, heads.ARTIST], [SONGS]: [heads.TUNES] };

/** `{ key, kind }` : un titre réglé à part ; sans eux, tous les titres. */
export function createHeadKinds(onChange = () => {}, { key, kind } = {}) {
  const missing = MISSING[kind] || [];
  return Object.keys(PLACES).map((place) => {
    const { group, title, parts } = render("live-defaults-kind").refs;
    title.textContent = PLACES[place];
    group.ariaLabel = translate(PLACES[place]);
    const names = heads.HEAD_PARTS[place].filter((part) => !missing.includes(part));
    parts.append(...names.map((part) => createBox(place, part)));
    return group;
  });

  function createBox(place, part) {
    const { content, refs } = render("live-default");
    refs.name.textContent = NAMES[part];
    refs.box.checked = heads.isInHead(place, part, key);
    refs.box.addEventListener("change", () => {
      heads.showInHead(place, part, refs.box.checked, key);
      saveData();
      onChange();
    });
    return content;
  }
}
