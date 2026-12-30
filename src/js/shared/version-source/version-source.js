/**
 * D'où vient une version : `vs`, dans un morceau ou dans l'une de ses autres versions (`alts`).
 *
 * `k` nature ; `a` artiste, `t` album et `n` piste d'un disque ; `u` lien ; `w` musicien, chaîne ou
 * autre source ; `i` précision. Calcul pur, testé par tests/unit/version-source.test.mjs.
 */
import { describeLink } from "../links.js";

export const DISC = "d";
export const LINK = "v";
export const MUSICIAN = "m";
export const OWN = "o";
export const OTHER = "x";

const MAX_LENGTH = 120;
const MAX_LINK_LENGTH = 500;
/** `needed` : il faut au moins l'un de ces champs. */
const KINDS = {
  [DISC]: { icon: "💿", fields: ["a", "t", "n"], needed: ["a", "t"] },
  [LINK]: { icon: "🎬", fields: ["u", "w"], needed: ["u"] },
  [MUSICIAN]: { icon: "👤", fields: ["w"], needed: ["w"] },
  [OWN]: { icon: "🎻", fields: [], needed: [] },
  [OTHER]: { icon: "📖", fields: ["w"], needed: ["w"] },
};

const cleanText = (value) => String(value ?? "").trim();

/** Garde les champs utiles ; `undefined` s'il manque l'essentiel, ou si le lien n'en est pas un. */
export function cleanSource(raw) {
  const kind = Object.hasOwn(KINDS, raw?.k) && KINDS[raw.k];
  if (!kind) return undefined;
  const source = { k: raw.k };
  for (const name of [...kind.fields, "i"]) {
    const text = cleanText(raw[name]).slice(0, name === "u" ? MAX_LINK_LENGTH : MAX_LENGTH);
    if (text) source[name] = text;
  }
  if (kind.needed.length && !kind.needed.some((name) => source[name])) return undefined;
  return source.u && !describeLink(source.u) ? undefined : source;
}

/** `{ icon, name, isOwn, track, detail }`. `channel` : nom de la chaîne d'un lien, si on le connaît. */
export function describeSource(source, channel = "") {
  const { k: kind, a: artist, t: album, n: track, u: link, w: who, i: detail } = source;
  const names = {
    [DISC]: [artist, album].filter(Boolean).join(" – "),
    [LINK]: who || channel || describeLink(link)?.site,
  };
  const { icon } = KINDS[kind];
  return { icon, name: names[kind] ?? who ?? "", isOwn: kind === OWN, track, detail };
}
