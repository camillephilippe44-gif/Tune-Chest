/** Retours des musiciens : types, états et mise en texte. Calculs seulement. */

export const BUG = "bug";
export const IDEA = "idee";
export const OTHER = "autre";
export const KINDS = {
  [BUG]: { icon: "🐞", label: "Un bug" },
  [IDEA]: { icon: "💡", label: "Une idée" },
  [OTHER]: { icon: "💬", label: "Autre chose" },
};

export const NEW = "nouveau";
export const SEEN = "vu";
export const STATUSES = {
  [NEW]: "🆕 Nouveau",
  [SEEN]: "👀 Vu",
  fait: "✅ Réglé",
  rejete: "✖ Mis de côté",
};

export const OPEN = "open";
export const ALL = "all";

export const getKind = (feedback) => KINDS[feedback.kind] || KINDS[OTHER];
export const getAuthor = (feedback) => feedback.name || "anonyme";

/** `filter` : `open` (nouveaux et vus), `all`, ou un type de retour. */
export function filterFeedback(list, filter) {
  if (filter === ALL) return list;
  if (filter === OPEN) return list.filter(({ status }) => status === NEW || status === SEEN);
  return list.filter(({ kind }) => kind === filter);
}

/** Texte à copier : un retour par paragraphe, avec sa date, sa version et son appareil. */
export function toText(list) {
  const texts = list.map((feedback) => `${describe(feedback)}\n${feedback.body}`);
  return `Retours ReelMate (${list.length})\n\n${texts.join("\n\n---\n\n")}`;
}

function describe(feedback) {
  return [
    `#${feedback.id}`,
    new Date(feedback.created_at).toLocaleDateString("fr-FR"),
    getKind(feedback).label,
    getAuthor(feedback),
    `v${feedback.app_version || "?"}`,
    feedback.device || "",
    STATUSES[feedback.status] || feedback.status,
  ].join(" · ");
}
