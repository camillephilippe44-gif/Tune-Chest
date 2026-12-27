/** Chiffres tapés l'un après l'autre : « 1 » puis vite « 2 » donnent la case 12. Calcul seul. */
const NEXT_DIGIT_DELAY = 900;
export const LAST_FRET = 24;

export function createFretTyping() {
  let typed = null;
  return {
    /** `place` : où le chiffre est écrit. Rend `{ fret, isNext }` ; `isNext` : 2ᵉ chiffre. */
    read(digit, place, time = Date.now()) {
      const isNext = typed?.place === place && time - typed.time < NEXT_DIGIT_DELAY;
      const both = isNext ? typed.fret * 10 + digit : LAST_FRET + 1;
      const isValid = typed?.fret > 0 && both <= LAST_FRET;
      typed = { fret: isValid ? both : digit, time, place };
      return { fret: typed.fret, isNext: isValid };
    },
    /** Le chiffre écrit a changé le texte : la suite est attendue à la même note. */
    follow(place) {
      if (typed) typed.place = place;
    },
    forget: () => (typed = null),
  };
}
