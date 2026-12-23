/**
 * Écriture d'une position : la case de chaque corde, de la plus grave à la plus aiguë.
 * 0 : corde à vide ; -1 : corde étouffée. En texte : « x32010 », « 8(10)(10)988 ».
 */
const MUTED = -1;

export const writeFrets = (frets) =>
  frets
    .map((fret) => {
      if (fret < 0) return "x";
      return fret > 9 ? `(${fret})` : String(fret);
    })
    .join("");

/** Rend `null` si le texte n'a pas le bon nombre de cordes. */
export function readFrets(text, stringCount = 6) {
  const frets = (String(text).match(/\(\d+\)|x|\d/g) || []).map((fret) =>
    fret === "x" ? MUTED : Number(fret.replace(/[()]/g, "")),
  );
  return frets.length === stringCount ? frets : null;
}
