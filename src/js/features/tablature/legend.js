/** Légende affichée sous une partition annotée de numéros de boutons. */
import { loadTemplates } from "../../shared/dom.js";
import html from "./legend.html";
import { ACCORDIONS, CONCERTINA } from "./model/buttons.js";
import { WHISTLES } from "./model/whistle.js";

const render = loadTemplates(html);

const ACCORDION_SIGNS =
  "1–10 = rang extérieur, 1'–10' = rang intérieur · chiffre seul = poussé, " +
  "(entre parenthèses) = tiré · ~ = à l’octave · ? = note absente";

/** Rend un fragment, vide si l'instrument n'a pas de boutons. */
export function createLegend(instrument) {
  if (instrument === CONCERTINA) return render("concertina").content;
  if (WHISTLES[instrument]) return render("whistle").content;
  const accordion = ACCORDIONS[instrument];
  if (!accordion) return document.createDocumentFragment();
  const { content, refs } = render("accordion");
  refs.legend.textContent = `${accordion.name} : ${ACCORDION_SIGNS}`;
  return content;
}
