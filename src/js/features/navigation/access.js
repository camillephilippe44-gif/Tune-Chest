/**
 * Trois espaces : Session, Groupe et Enseignement ; même compte, une barre du bas pour chacun.
 * Session est ouvert à tous. Les deux autres s'ouvrent au cas par cas, dans la Modération.
 */
import { getRole, isRoleKnown, isTester } from "../../shared/legacy-roles.js";
import { getMyId } from "../../shared/legacy.js";

export const SESSION = "s";
export const BAND_SPACE = "b";
export const TEACHING_SPACE = "e";

export const SPACES = [
  { id: SESSION, icon: "🎻", name: "Session", summary: "Répertoire, suites, sessions" },
  { id: BAND_SPACE, icon: "👥", name: "Groupe", summary: "Agenda, répertoire, tâches, live" },
  { id: TEACHING_SPACE, icon: "🎓", name: "Enseignement", summary: "Élèves, cours, questions" },
];

export function canUseSpace(space) {
  if (space === SESSION || isTester()) return true;
  const { plus: hasBand, teach: hasTeaching } = getRole(getMyId());
  // Sur une base ancienne, sans la colonne « teach », un seul rôle ouvre les deux espaces.
  if (space === TEACHING_SPACE) return Boolean(isRoleKnown("teach") ? hasTeaching : hasBand);
  return space === BAND_SPACE && Boolean(hasBand);
}

export const listSpaces = () => SPACES.filter(({ id }) => canUseSpace(id));
/** Sans autre espace que Session, on ne parle pas d'espaces. */
export const hasSeveralSpaces = () => listSpaces().length > 1;
