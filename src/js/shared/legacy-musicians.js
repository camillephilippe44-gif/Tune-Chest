/** Pont vers l'ancien code : musiciens, amis, membres des groupes, grilles et chansons d'un catalogue. */
/* global MINS, MNOM, MPRE, Presence, FR, frLoad, frSt, frOk, frIn, frAct, frBtn,
   CRS, crMine, crClose, BDM, bdMem, AppUpdate, NM, POPL, DIFL, FINB, pAbc, play, Grids,
   sgTmp, importCatalogue, msgOpen */
import { toElement } from "./legacy.js";

// Musiciens
/** « violon ; flûte » → `["Violon", "Flûte"]`. */
export const getInstruments = (userId) =>
  String(MINS[userId] || "")
    .split(/[,;/]/)
    .map((name) => name.trim())
    .filter(Boolean)
    .map((name) => name[0].toUpperCase() + name.slice(1));
export const getLastName = (userId) => (MNOM[userId] || "").trim();
export const getFirstName = (userId) => (MPRE[userId] || "").trim();
export const isOnline = (userId) => Presence.isOnline(userId);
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
/** Fiches de cours, comme professeur ou comme élève. */
export const listCourseSheets = () => CRS();
/** Revient à la liste des élèves. */
export const closeCourseSheet = () => crClose();
export const listTaughtSheets = () => CRS().filter((sheet) => crMine(sheet));
export const isMemberOf = ({ sh: sharing }, userId) =>
  Boolean(sharing && (BDM[sharing.id] || []).some((member) => member.user_id === userId));
export const reloadMembers = (shared) => bdMem(shared);

// Morceaux d'un catalogue
/** Version de l'appli en clair : « tc-v610 » → « 6.9 β30 ». */
export const getVersionName = (code) => AppUpdate.describeVersion(code);
export const getLevelName = (level) => NM[level];
export const getPopularityName = (popularity) => POPL[popularity];
export const getDifficultyName = (difficulty) => DIFL[difficulty];
export const createValidatedBadge = () => toElement(FINB);
/** Partition telle que son propriétaire l'a écrite, avec les accords de sa grille. */
export const getWrittenAbc = (tune) => pAbc(tune, tune.abc);
export const playWrittenScore = (abc) => play([abc]);

export const isFilledGrid = (grid) => Grids.isFilled(grid);
export const createOriginBadge = (grid) => Grids.createOriginBadge(grid);
/** `man` (à la main), `mod` (retouchée), `val` (gardée) ou `auto`. */
export const getGridOrigin = (grid) => Grids.getOrigin(grid);
/** Étiquette « automatique » ou « validée » d'une grille ; `null` pour une grille faite à la main. */
export const createGridOrigin = (grid) =>
  Grids.isByHand(grid) ? null : Grids.createOriginBadge(grid);
export const createGridMark = (tune) => Grids.createGridMark(tune);
/** `version` : numéro de la grille à montrer, à partir de 0. */
export const openGridOf = (tune, version) => Grids.openGridViewer(tune, { version });
/** Chanson d'un autre musicien, prête à être affichée sans être ajoutée. */
export const prepareVisitedSong = (song) => sgTmp(song);

/** Ouvre la fenêtre d'import ; `onImported` est appelée quand elle a fini. */
export const openImport = (catalogue) => importCatalogue(catalogue);
