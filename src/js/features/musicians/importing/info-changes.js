/** Infos d'un morceau (compositeur, style…) qu'un autre musicien a et que je n'ai pas. Logique pure. */
import { splitStyles } from "../catalogue/filters.js";

const NOTHING = "—";
const MAX_STORY_LENGTH = 200;

const shorten = (text) =>
  text.length > MAX_STORY_LENGTH ? `${text.slice(0, MAX_STORY_LENGTH)}…` : text;

function listNewStyles(theirs, mine) {
  const known = splitStyles(mine.sty);
  return splitStyles(theirs.sty).filter((style) => !known.includes(style));
}
const isNewStory = (theirs, mine) =>
  Boolean(theirs.hist) && !String(mine.hist || "").includes(String(theirs.hist).trim());

/**
 * Rend `[{ id, name, value, current }]`.
 * `names` : `{ popularity(numéro), difficulty(numéro) }`, pour les mots de l'appli.
 */
export function listInfoChanges(theirs, mine, names = {}) {
  const { popularity = String, difficulty = String } = names;
  const changes = [];
  const add = (id, name, value, current) => {
    changes.push({ id, name, value, current: current || NOTHING });
  };
  if (theirs.comp && theirs.comp !== mine.comp) {
    add("comp", "✍ Compositeur", theirs.comp, mine.comp);
  }
  const styles = listNewStyles(theirs, mine);
  if (styles.length) {
    const current = splitStyles(mine.sty).join(", ");
    add("sty", "🎨 Style", `${styles.join(", ")} (ajouté)`, current);
  }
  if (theirs.pop && theirs.pop !== mine.pop) {
    add("pop", "🌍 Notoriété", popularity(theirs.pop), mine.pop && popularity(mine.pop));
  }
  if (theirs.diff && theirs.diff !== mine.diff) {
    add("diff", "🎯 Difficulté", difficulty(theirs.diff), mine.diff && difficulty(mine.diff));
  }
  if (isNewStory(theirs, mine)) {
    const current = mine.hist && "(ajoutée à la suite de la tienne)";
    add("hist", "📖 Histoire du morceau", shorten(String(theirs.hist)), current);
  }
  return changes;
}

/** Recopie dans mon morceau les infos choisies (`ids`). Mon histoire et mes styles sont gardés. */
export function applyInfoChanges(theirs, mine, ids, owner) {
  if (ids.includes("comp")) mine.comp = theirs.comp;
  if (ids.includes("sty")) {
    mine.sty = [...splitStyles(mine.sty), ...listNewStyles(theirs, mine)].join(", ");
  }
  if (ids.includes("pop")) mine.pop = theirs.pop;
  if (ids.includes("diff")) mine.diff = theirs.diff;
  if (ids.includes("hist")) {
    const story = String(theirs.hist).trim();
    mine.hist = mine.hist ? `${String(mine.hist).trim()}\n\n— ${owner} : ${story}` : story;
  }
}
