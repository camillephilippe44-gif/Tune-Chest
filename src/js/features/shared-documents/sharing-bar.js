/** Bandeau d'une setlist ou d'un programme : « Travailler à plusieurs », ou qui l'a modifié. */
import { setTextOrRemove } from "../../shared/dom.js";
import { formatTimeAgo } from "../../shared/dates.js";

import { getMusicianFirstName } from "../../bridges/band-names.js";
import { agree, getWords } from "./kinds.js";
import { render } from "./templates.js";

/** `label` : ce que dit le bouton tant que rien n'est partagé. */
export function createSharingBar(shared, { label, onStart, onMembers }) {
  const { title, this: thisOne } = getWords(shared);
  if (!shared.sh) {
    const { content, refs } = render("not-shared");
    refs.start.textContent = label || `👥 Travailler à plusieurs sur ${thisOne}`;
    refs.start.addEventListener("click", onStart);
    return content;
  }
  const { by: author, at: date } = shared.sh;
  const { content, refs } = render("shared");
  refs.title.textContent = `👥 ${title} ${agree(shared, "partagé")}`;
  const name = author && getMusicianFirstName(author);
  const change = `${agree(shared, "modifié")} par ${name} ${date ? formatTimeAgo(date) : ""}`;
  setTextOrRemove(refs.change, author && ` · ${change}`);
  refs.members.addEventListener("click", onMembers);
  return content;
}
