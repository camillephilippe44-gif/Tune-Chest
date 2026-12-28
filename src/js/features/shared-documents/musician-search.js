/** Recherche d'un musicien à inviter, dans l'ordre que l'on veut : « dupont marie », « Marie D ». */

const removeAccents = (text) =>
  String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/** Mots cherchés, sans les signes qui ont un sens pour le serveur. Le plus long d'abord. */
export const splitQuery = (query) =>
  query
    .replace(/[*,()."']/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);

/** Lettres qui portent des accents : pour le serveur, « _ » vaut n'importe quelle lettre. */
export const allowAccents = (word) => removeAccents(word).replace(/[aceinouy]/g, "_");

/** Garde les musiciens qui ont tous les mots, sans ceux qui sont déjà membres. */
export function filterMusicians(musicians, words, members) {
  const memberIds = new Set(members.map(({ user_id: userId }) => userId));
  return musicians.filter(({ user_id: userId, pseudo, prenom: firstName, nom: lastName }) => {
    const fullName = removeAccents([pseudo, firstName, lastName].join(" "));
    const hasAllWords = words.every((word) => fullName.includes(removeAccents(word)));
    return pseudo && !memberIds.has(userId) && hasAllWords;
  });
}
