/** Noms des titres dans le Live : entiers, sur une ligne, ou le premier morceau d'une suite. */
import { translate } from "../../../bridges/common.js";
import { DELETED_SET } from "../setlist-items.js";
import { liveSettings } from "./live-settings.js";

const FIRST_TUNE = "first";

const ONE_LINE = "line";
export const isOnOneLine = () => liveSettings.names === ONE_LINE;

/** Les autres morceaux ne s'écrivent pas non plus sous un set qui a son propre nom. */
export const hidesOtherTunes = ({ subParts }) =>
  liveSettings.names === FIRST_TUNE && Boolean(subParts);

/** `line` vient de `describeItems` ; `titleParts` : les morceaux dont son titre est fait. */
export function getFullName({ title }) {
  return title === DELETED_SET ? translate(title) : title;
}
export function getShownName(line) {
  const [first] = line.titleParts || [];
  return liveSettings.names === FIRST_TUNE && first ? first.title : getFullName(line);
}

/**
 * « Em (capo 2) / D », d'après ce que j'ai choisi de voir ; vide s'il n'y a rien à dire. Le capo
 * seul garde sa place : « – / capo 4 ».
 */
export function describePlayedKeys({ songKey, titleParts, subParts }) {
  const { showsKeys, showsCapos } = liveSettings;
  const parts = songKey ? [songKey] : titleParts || subParts || [];
  const texts = parts.map(({ key, capo }) => {
    const shownKey = showsKeys && key;
    const shownCapo = showsCapos && capo ? `capo ${capo}` : "";
    if (shownKey && shownCapo) return `${shownKey} (${shownCapo})`;
    return shownKey || shownCapo;
  });
  return texts.some(Boolean) ? texts.map((text) => text || "–").join(" / ") : "";
}
