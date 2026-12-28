/**
 * Notes d'une partition, prêtes à coller sur The Session : sans en-tête, accords, paroles ni noms
 * de parties, et avec la croche pour durée de référence. Aucun accès à l'écran.
 */
import { fromFraction, getUnit, isSameLength, toFraction } from "../../shared/abc/lengths.js";
import { getHeadEnd } from "../../shared/abc/measures.js";

const EIGHTH = [1, 8];
const FIELD = /^\s*([A-Za-z]):(?![|:])\s*(.*)$/;
const COMMENT = /(^|[^\\])%.*$/;
const QUOTED = /"[^"]*"/g;
/** À laisser tel quel (ornement, champ, n-olet, numéro de fin) | note, silence ou accord, durée. */
const TOKEN = new RegExp(
  [
    "![^!\\s|]*!|\\{[^}]*\\}|\\[[A-Za-z]:[^\\]]*\\]|\\(\\d(?::\\d*){0,2}|[|\\[]\\d[\\d,.-]*",
    "(\\[[^\\]\\d|:][^\\]]*\\]|[\\^_=]*[A-Ga-gxz][,']*)(\\d*(?:/\\d*)*)",
  ].join("|"),
  "g",
);

export function writeSessionAbc(abc) {
  const text = String(abc || "").replace(/\r/g, "");
  const unit = getUnit(text);
  return text
    .slice(getHeadEnd(text))
    .split("\n")
    .map((line) => useEighths(cleanLine(line), unit))
    .filter(Boolean)
    .join("\n");
}

/** Un changement de tonalité ou de mesure en cours de morceau reste, écrit parmi les notes. */
function cleanLine(line) {
  const music = line.replace(COMMENT, "$1");
  const [, field, value] = FIELD.exec(music) || [];
  if (field) return /[KM]/.test(field) ? `[${field}:${value.trim()}]` : "";
  return music
    .replace(QUOTED, "")
    .replace(/\\\s*$/, "")
    .replace(/ {2,}/g, " ")
    .trim();
}

function useEighths(line, unit) {
  if (isSameLength(unit[0] / unit[1], EIGHTH[0] / EIGHTH[1])) return line;
  return line.replace(TOKEN, (text, note, length) =>
    note ? note + fromFraction(toFraction(length, unit), EIGHTH) : text,
  );
}
