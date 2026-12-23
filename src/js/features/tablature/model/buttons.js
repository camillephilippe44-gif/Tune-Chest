/**
 * Boutons des accordéons diatoniques et du concertina anglo : chaque bouton donne deux notes,
 * une en poussant et une en tirant. Une note est un numéro MIDI (60 = do du milieu).
 */

export const CONCERTINA = "cg";

/** `rows` : tonique de chaque rang, du rang extérieur au rang intérieur. */
export const ACCORDIONS = {
  dg: { name: "Accordéon diatonique Ré/Sol", rows: [62, 67] },
  gc: { name: "Accordéon diatonique Sol/Do", rows: [67, 72] },
  cs: { name: "Accordéon diatonique Do♯/Ré", rows: [61, 62] },
  bc: { name: "Accordéon diatonique Si/Do", rows: [59, 60] },
};
const ROW_SIGNS = ["", "'"];
/** Écart entre la tonique du rang et chacun de ses dix boutons. */
const PUSHED = [-5, 0, 4, 7, 12, 16, 19, 24, 28, 31];
const PULLED = [-1, 2, 5, 9, 11, 14, 17, 21, 23, 26];

/** Vingt boutons : cinq par main et par rang. */
const CONCERTINA_ROWS = [
  {
    sign: "c",
    left: { pushed: [48, 52, 55, 60, 64], pulled: [55, 59, 62, 65, 69] },
    right: { pushed: [67, 72, 76, 79, 84], pulled: [71, 74, 77, 81, 83] },
  },
  {
    sign: "g",
    left: { pushed: [55, 59, 62, 67, 71], pulled: [62, 66, 69, 72, 76] },
    right: { pushed: [74, 79, 83, 86, 91], pulled: [78, 81, 84, 88, 90] },
  },
];

/** Rend `[{ pitch, label, isPulled, row }]`, ou une liste vide si l'instrument n'a pas de boutons. */
export function listButtons(instrument) {
  if (instrument === CONCERTINA) return CONCERTINA_ROWS.flatMap(listConcertinaRow);
  const accordion = ACCORDIONS[instrument];
  return accordion ? accordion.rows.flatMap(listAccordionRow) : [];
}

function listAccordionRow(tonic, row) {
  return PUSHED.flatMap((pushed, index) => {
    const label = `${index + 1}${ROW_SIGNS[row]}`;
    return createButton(tonic + pushed, tonic + PULLED[index], label, row);
  });
}

function listConcertinaRow({ sign, left, right }, row) {
  const pushed = [...left.pushed, ...right.pushed];
  const pulled = [...left.pulled, ...right.pulled];
  return pushed.flatMap((pitch, index) =>
    createButton(pitch, pulled[index], `${sign}${index + 1}`, row),
  );
}

const createButton = (pushed, pulled, label, row) => [
  { pitch: pushed, label, isPulled: false, row },
  { pitch: pulled, label, isPulled: true, row },
];
