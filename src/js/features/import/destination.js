/** Fenêtre d'import, « Où le ranger » : avec les miens, à apprendre ou en brouillon ; répertoires. */
import { createRepertoireButtons, isKnownRepertoire } from "../../shared/repertoires.js";

const MINE = "mine";
const LEARN = "learn";
const DRAFT = "draft";
/** Derniers choix, proposés d'avance : on importe souvent plusieurs suites de suite. */
const last = { setPlace: MINE, isTuneDraft: false, contexts: [] };

const LEARN_HINT =
  "Le morceau va dans 📚 À apprendre. Il passera dans Mes morceaux quand tu le connaîtras.";
const LEARN_SET_HINT =
  "La suite s’affiche dans 📚 À apprendre, sans entrer dans Mes suites. Les morceaux que tu n’as" +
  " pas y vont aussi ; chacun passe dans Mes morceaux quand tu le connais.";
const DRAFT_HINT =
  "Toi seul le vois. Tu le retrouves avec le bouton 📝 Brouillons, et tu le valides quand tu" +
  " veux. Les morceaux que tu as déjà ne bougent pas.";

/** Une setlist, une chanson ou un programme de ceilidh ne s'apprend pas : il faut ses suites. */
const canLearn = ({ sl, setlists, songs, kelly }) =>
  ![sl, setlists, songs, kelly].some((items) => items?.length);

/**
 * Rend `{ isDraft, isToLearn, contexts }`, qui suit les choix de la fenêtre.
 * `onChange(isToLearn)` : l'endroit choisi change.
 */
export function fillDestination(refs, received, onChange) {
  const hasSets = Boolean(received.sets?.length);
  const options = { contexts: last.contexts.filter(isKnownRepertoire) };
  const choices = { [MINE]: refs.ready, [LEARN]: refs.toLearn, [DRAFT]: refs.draft };
  const isOffered = canLearn(received);
  if (isOffered) refs.ready.textContent = hasSets ? "📑 Mes suites" : "🎶 Mes morceaux";
  else refs.toLearn.remove();

  const choose = (place) => {
    options.isDraft = place === DRAFT;
    options.isToLearn = place === LEARN;
    if (hasSets) last.setPlace = place;
    else last.isTuneDraft = options.isDraft;
    for (const [name, button] of Object.entries(choices)) {
      button.classList.toggle("p", name === place);
    }
    refs.placeHint.hidden = place === MINE;
    const learnHint = hasSets ? LEARN_SET_HINT : LEARN_HINT;
    refs.placeHint.textContent = options.isToLearn ? learnHint : DRAFT_HINT;
    onChange(options.isToLearn);
  };
  for (const [place, button] of Object.entries(choices)) {
    button.addEventListener("click", () => choose(place));
  }
  const first = getFirstPlace(received, hasSets);
  choose(first === LEARN && !isOffered ? MINE : first);
  drawContexts(refs.contexts, options);
  return options;
}

function getFirstPlace({ tunes }, hasSets) {
  if (hasSets) return last.setPlace;
  if (tunes.length && tunes.every(({ learn }) => learn)) return LEARN;
  return last.isTuneDraft ? DRAFT : MINE;
}

function drawContexts(container, options) {
  const buttons = createRepertoireButtons(options.contexts, (chosen) => {
    options.contexts = chosen;
    last.contexts = chosen;
    drawContexts(container, options);
  });
  container.replaceChildren(...buttons);
}
