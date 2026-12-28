/**
 * Carte d'un titre de setlist, la même en préparation et une fois validée : le titre à gauche, sur
 * deux lignes ; à droite le type, les instruments et la durée, au-dessus des boutons.
 */
import { formatDuration } from "../duration/duration.js";
import { createInstrumentBadges } from "../instruments/badges.js";
import { createTitleParts } from "../title-parts/title-parts.js";
import { keepTitleFitted } from "./fit-title.js";

/** `refs` : `{ number, text, facts }` ; `line` : l'élément décrit (js/bridges/setlists.js). */
export function fillTitleCard({ number, text, facts }, line) {
  number.textContent = line.num || "•";
  text.append(createTitle(line));
  facts.append(...createFacts(line));
  keepTitleFitted(text);
}

function createTitle({ title, titleParts, sub, subParts }) {
  const block = createPart("title-card-title");
  const name = createPart("title-card-name");
  name.append(titleParts ? createTitleParts(titleParts) : title);
  block.append(name);
  if (titleParts || !(sub || subParts)) return block;
  const detail = createPart("title-card-detail");
  detail.append(subParts ? createTitleParts(subParts) : sub);
  block.append(detail);
  return block;
}

/** Type et durée, puis les instruments seuls sur leur ligne : ils ne passent jamais dessous. */
function createFacts({ tag, musicians, duration }) {
  const type = createPart("title-card-type", tag || "");
  if (duration) type.append(tag ? " · " : "", createDuration(duration));
  const instruments = createPart("title-card-instruments");
  if (musicians) instruments.append(createInstrumentBadges(musicians));
  return [type, instruments];
}

function createDuration(duration) {
  const time = document.createElement("b");
  time.className = "title-card-duration";
  time.translate = false;
  time.textContent = formatDuration(duration);
  return time;
}

function createPart(className, text = "") {
  const part = document.createElement("div");
  part.className = className;
  part.textContent = text;
  return part;
}
