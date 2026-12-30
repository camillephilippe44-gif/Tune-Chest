/**
 * Une seule police et une seule taille dans une chanson : celles de la plupart de ses lettres.
 * Des paroles collées de plusieurs endroits en mélangent souvent. Calcul pur : rien n'est enregistré
 * ici, les paroles ne changent que si on les modifie.
 */
import { DEFAULTS } from "./formats.js";
import { changeFormat, parseFormat } from "./letter-format.js";

export const WHOLE_SONG_FORMATS = ["f", "z"];
/** Ni les titres de partie, ni les accords ne disent la taille du texte chanté. */
const NOT_SUNG = /^[^\S\n]*##.*$|\[[^[\]\n]*\]|\s+/gm;

/** `songFormat` : réglages de toute la chanson. Rend `{ model, songFormat }`. */
export function evenOutLetters(model, songFormat) {
  if (!model.formats.some(Boolean)) return { model, songFormat };
  const positions = listSungLetters(model.text);
  const format = { ...songFormat };
  let { formats } = model;
  for (const name of WHOLE_SONG_FORMATS) {
    const wanted = songFormat?.[name] ?? DEFAULTS[name];
    const value = findMostUsed(positions.map((i) => parseFormat(model.formats[i])[name] ?? wanted));
    if ((value ?? wanted) === DEFAULTS[name]) delete format[name];
    else format[name] = value ?? wanted;
    formats = formats.map((json) => changeFormat(json, name, undefined));
  }
  return { model: { ...model, formats }, songFormat: format };
}

function listSungLetters(text) {
  const isSung = new Array(text.length).fill(true);
  for (const { index, 0: found } of text.matchAll(NOT_SUNG)) {
    isSung.fill(false, index, index + found.length);
  }
  return isSung.flatMap((sung, index) => (sung ? [index] : []));
}

function findMostUsed(values) {
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) || 0) + 1);
  return [...counts].sort(([, a], [, b]) => b - a)[0]?.[0];
}
