/**
 * Qui a droit à quelle appli. ReelMate est ouverte à tous. Band et Teach s'ouvrent au cas par cas,
 * dans la Modération, ou à qui a accepté l'invitation d'un groupe, d'un céilí ou d'un professeur.
 */
import { areRolesLoaded, getRole, isRoleKnown, isTester } from "../../bridges/roles.js";
import { getBands, getCeilidhPrograms, getData, getMyId } from "../../bridges/common.js";
import { hasJoined } from "../../bridges/sharing.js";
import { listSeparateRepertoires } from "../../shared/ceilidh-groups.js";
import { BAND, getCurrentApp, SESSION, TEACHING } from "../../shared/apps.js";
import { keepRights, readRights } from "./kept-rights.js";

export const APPS = [
  { id: SESSION, icon: "🎻", name: "ReelMate", summary: "Répertoire, suites, sessions" },
  { id: BAND, icon: "👥", name: "Band", summary: "Agenda, répertoire, tâches, live" },
  { id: TEACHING, icon: "🎓", name: "Teach", summary: "Cours donnés et reçus" },
];

/** Un musicien seulement invité joue dans son groupe ; en créer un autre demande l'accès. */
export const canCreateBand = () => isTester() || Boolean(getRole(getMyId()).plus);
/** De même, un élève invité voit ses cours, sans créer de fiches. */
export function canTeach() {
  const { plus: hasBand, teach: hasTeaching } = getRole(getMyId());
  // Sur une base ancienne, sans la colonne « teach », un seul rôle ouvre les deux applis.
  return isTester() || Boolean(isRoleKnown("teach") ? hasTeaching : hasBand);
}

const RIGHTS = {
  [SESSION]: () => true,
  // Un remplaçant peut n'être invité qu'à un programme de céilí, sans entrer dans le groupe.
  [BAND]: () =>
    canCreateBand() ||
    [...getBands(), ...getCeilidhPrograms(), ...listSeparateRepertoires()].some(hasJoined),
  [TEACHING]: () => canTeach() || (getData().studs || []).some(hasJoined),
};

/** Sans connexion, le serveur ne dit rien : le dernier droit connu sur cet appareil compte. */
export const canOpenApp = (app) =>
  RIGHTS[app]() || (!areRolesLoaded() && readRights(getMyId()).includes(app));

export const listApps = () => APPS.filter(({ id }) => canOpenApp(id));
export const hasSeveralApps = () => listApps().length > 1;

/** L'appli ouverte montre ses propres écrans, et eux seuls. */
export const canUseSpace = (space) => space === getCurrentApp() && canOpenApp(space);
/** Band ou Teach, ouverte par quelqu'un qui n'y a pas droit : la page d'accès (features/access/). */
export const isClosed = () => !canOpenApp(getCurrentApp());

export function rememberRights() {
  if (areRolesLoaded() && getMyId()) {
    keepRights(
      getMyId(),
      listApps().map(({ id }) => id),
    );
  }
}
