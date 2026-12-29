/**
 * Trois espaces : Session, Groupe et Enseignement ; même compte, une barre du bas pour chacun.
 * Session est ouvert à tous. Les deux autres s'ouvrent au cas par cas, dans la Modération ; Groupe
 * s'ouvre aussi à qui a accepté l'invitation d'un groupe.
 */
import { getRole, isRoleKnown, isTester } from "../../bridges/roles.js";
import { getBands, getMyId } from "../../bridges/common.js";
import { hasJoined } from "../../bridges/sharing.js";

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
  if (space === BAND_SPACE) return canCreateBand() || getBands().some(hasJoined);
  const { plus: hasBand, teach: hasTeaching } = getRole(getMyId());
  // Sur une base ancienne, sans la colonne « teach », un seul rôle ouvre les deux espaces.
  return space === TEACHING_SPACE && Boolean(isRoleKnown("teach") ? hasTeaching : hasBand);
}

/** Un musicien seulement invité joue dans son groupe ; en créer un autre demande l'accès. */
export const canCreateBand = () => isTester() || Boolean(getRole(getMyId()).plus);

export const listSpaces = () => SPACES.filter(({ id }) => canUseSpace(id));
/** Sans autre espace que Session, on ne parle pas d'espaces. */
export const hasSeveralSpaces = () => listSpaces().length > 1;
