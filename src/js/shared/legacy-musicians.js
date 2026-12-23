/** Pont vers l'ancien code : musiciens, amis, membres des groupes, grilles et chansons d'un catalogue. */
/* global ROK, rolesLoad, isBlk, insList, MNOM, MPRE, ONL, FR, frLoad, frSt, frOk, frIn, frAct, frBtn,
   CRS, crMine, BDM, bdMem, vlabel, NM, POPL, DIFL, FINB, pAbc, play, gFull, gSt, gBadge, gIcoT,
   openGridView, sgTmp, importCatalogue, msgOpen */
import { getMyId, toElement } from "./legacy.js";

// Musiciens
/** Charge les rôles (musiciens bloqués…) s'ils ne le sont pas encore. */
export function loadMissingRoles() {
  if (!ROK && getMyId()) rolesLoad();
}
export const isBannedByAdmin = (userId) => isBlk(userId);
export const getInstruments = (userId) => insList(userId);
export const getLastName = (userId) => (MNOM[userId] || "").trim();
export const getFirstName = (userId) => (MPRE[userId] || "").trim();
export const isOnline = (userId) => ONL.set.has(userId);
export const openConversation = (userId, pseudo) => msgOpen(userId, pseudo);

// Amis (js/features/friends/)
export const areFriendsLoaded = () => FR.ok;
export const loadFriends = () => frLoad(true);
/** Voir les états dans js/features/friends/relations.js ; vide sans relation. */
export const getFriendStatus = (userId) => frSt(userId);
export const canSeeCatalogue = (userId) => frOk(userId);
export const countReceivedRequests = () => frIn().length;
/** Boutons « ＋ Ami », « Accepter »… ; leur attribut `data-fr` est à donner à `changeFriend`. */
export const createFriendButtons = (userId) => toElement(frBtn(userId));
export const changeFriend = (userId, action, pseudo) => frAct(userId, action, pseudo);

// Groupes et fiches d'élèves
export const listTaughtSheets = () => CRS().filter((sheet) => crMine(sheet));
export const isMemberOf = ({ sh: sharing }, userId) =>
  Boolean(sharing && (BDM[sharing.id] || []).some((member) => member.user_id === userId));
export const reloadMembers = (shared) => bdMem(shared);

// Morceaux d'un catalogue
/** Version de l'appli en clair : « tc-v610 » → « 6.9 β30 ». */
export const getVersionName = (code) => vlabel(code);
export const getLevelName = (level) => NM[level];
export const getPopularityName = (popularity) => POPL[popularity];
export const getDifficultyName = (difficulty) => DIFL[difficulty];
export const createValidatedBadge = () => toElement(FINB);
/** Partition telle que son propriétaire l'a écrite, avec les accords de sa grille. */
export const getWrittenAbc = (tune) => pAbc(tune, tune.abc);
export const playWrittenScore = (abc) => play([abc]);

export const isFilledGrid = (grid) => gFull(grid);
/** Étiquette « automatique » ou « validée » d'une grille ; `null` pour une grille faite à la main. */
export const createGridOrigin = (grid) => (gSt(grid) === "man" ? null : toElement(gBadge(grid)));
export const createGridMark = (tune) => toElement(gIcoT(tune));
export const openGridOf = (tune) => openGridView(tune);
/** Chanson d'un autre musicien, prête à être affichée sans être ajoutée. */
export const prepareVisitedSong = (song) => sgTmp(song);

/** Ouvre la fenêtre d'import ; `onImported` est appelée quand elle a fini. */
export const openImport = (catalogue) => importCatalogue(catalogue);
