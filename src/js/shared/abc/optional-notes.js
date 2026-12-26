/**
 * Notes entre parenthèses : on peut ne pas les jouer. Chacune porte `!opt!` devant elle, un signe que
 * les autres logiciels ignorent ; celles qui se suivent forment un seul groupe. Aucun accès à l'écran.
 */
const MARK = "!opt!";

export const isOptional = (text) => text.includes(MARK);
export const removeOptional = (text) => text.replaceAll(MARK, "");
/** `prefix` : ce qui est écrit devant la note. */
export const addOptional = (prefix) => removeOptional(prefix) + MARK;
