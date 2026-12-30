/** Réglages d'une lettre, écrits en JSON pour être comparés d'un coup. Texte vide : aucun. */
import { LETTER_FORMATS } from "./formats.js";

export const parseFormat = (json) => (json ? JSON.parse(json) : {});

/** Change un réglage d'une lettre. Les réglages restent dans le même ordre, pour être comparés. */
export function changeFormat(json, name, value) {
  const format = { ...parseFormat(json), [name]: value };
  const kept = LETTER_FORMATS.filter((key) => format[key] != null);
  if (!kept.length) return "";
  return JSON.stringify(Object.fromEntries(kept.map((key) => [key, format[key]])));
}
