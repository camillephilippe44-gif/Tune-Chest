/**
 * Un ornement écrit après la note — `(B {c})` — reçoit une seule liaison, pas une seconde vers la
 * note suivante. abcjs est chargé après l'appli : on attend qu'il soit là.
 */
const WAIT_MS = 400;
const GRACE_BEFORE_SLUR_END = /\{[^}]*\}\)/;
const OPTION = "%%graceslurs";

export function fixGraceSlurs() {
  const library = window.ABCJS;
  if (!library?.renderAbc) {
    setTimeout(fixGraceSlurs, WAIT_MS);
    return;
  }
  const { renderAbc } = library;
  library.renderAbc = (element, abc, ...others) =>
    renderAbc.call(library, element, withoutSecondSlur(abc), ...others);
}

function withoutSecondSlur(abc) {
  const isConcerned = GRACE_BEFORE_SLUR_END.test(abc) && !abc.includes(OPTION);
  return isConcerned ? `${abc.trimEnd()}\n${OPTION} 0\n` : abc;
}
