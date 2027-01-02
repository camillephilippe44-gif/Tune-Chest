/** Musiciens, amis, membres des groupes, grilles et chansons d'un catalogue. */
import { app } from "./registry.js";
import { getInstrumentsText } from "../services/members.js";
import { getMyId, playTunes, toElement } from "./common.js";
export { getFirstName, getLastName } from "../services/members.js";

// Musiciens
/** « violon ; flûte » → `["Violon", "Flûte"]`. */
export const getInstruments = (userId) =>
  getInstrumentsText(userId)
    .split(/[,;/]/)
    .map((name) => name.trim())
    .filter(Boolean)
    .map((name) => name[0].toUpperCase() + name.slice(1));
export const isOnline = (userId) => app.presence.isOnline(userId);
/** `topic` : morceau dont on veut parler. */
export const openConversation = (userId, pseudo, topic) =>
  app.openConversation(userId, pseudo, topic);

// Amis (js/features/friends/)
export const areFriendsLoaded = () => app.friendships.ok;
/** `[{ user_id, pseudo, prenom, nom }]` ; échoue sans connexion. */
export const listFriends = () => app.listFriends();
export const loadFriends = () => app.loadFriends(true);
/** Voir les états dans js/features/friends/relations.js ; vide sans relation. */
export const getFriendStatus = (userId) => app.getFriendStatus(userId);
export const canSeeCatalogue = (userId) => app.canSeeCatalogue(userId);
export const countReceivedRequests = () => app.getReceivedRequests().length;
/** Boutons « ＋ Ami », « Accepter »… ; leur attribut `data-fr` est à donner à `changeFriend`. */
export const createFriendButtons = (userId) => toElement(app.createFriendButtons(userId));
export const changeFriend = (userId, action, pseudo) => app.actOnFriend(userId, action, pseudo);

// Groupes et fiches d'élèves
/** Fiches de cours, comme professeur ou comme élève. */
export const listCourseSheets = () => app.listTeachingSheets();
/** Revient à la liste des élèves. */
export const closeCourseSheet = () => app.closeTeachingSheet();
export const listTaughtSheets = () =>
  app.listTeachingSheets().filter((sheet) => app.isTeacherOf(sheet));
export const isMemberOf = ({ sh: sharing }, userId) =>
  Boolean(
    sharing && (app.knownBandMembers[sharing.id] || []).some((member) => member.user_id === userId),
  );
/** Pseudo de celui qui a créé le partage, seul à pouvoir inviter ; vide s'il n'est pas connu. */
export const getCreatorName = ({ sh: sharing }) =>
  (app.knownBandMembers[sharing?.id] || []).find(({ role }) => role === "owner")?.pseudo || "";
/** Créateur du partage, ou administrateur du groupe : peut inviter. */
export const canInviteTo = ({ sh: sharing }) =>
  Boolean(sharing?.own) ||
  (app.knownBandMembers[sharing?.id] || []).some(
    ({ user_id: userId, role }) => userId === getMyId() && role === "admin",
  );
export const reloadMembers = (shared) => app.loadBandMembers(shared);

// Morceaux d'un catalogue
/** Version de l'appli en clair : « tc-v610 » → « 6.9 β30 ». */
export const getVersionName = (code) => app.appUpdate.describeVersion(code);
export const getLevelName = (level) => app.LEVEL_NAMES[level];
export const getPopularityName = (popularity) => app.POPULARITIES[popularity];
export const getDifficultyName = (difficulty) => app.DIFFICULTIES[difficulty];
export const createValidatedBadge = () => toElement(app.createValidatedMark);
/** Partition telle que son propriétaire l'a écrite, avec les accords de sa grille. */
export const getWrittenAbc = (tune) => app.muteChords(tune, tune.abc);
export const playWrittenScore = (abc) => playTunes([abc]);

export const isFilledGrid = (grid) => app.grids.isFilled(grid);
export const createOriginBadge = (grid) => app.grids.createOriginBadge(grid);
/** `man` (à la main), `mod` (retouchée), `val` (gardée) ou `auto`. */
export const getGridOrigin = (grid) => app.grids.getOrigin(grid);
/** Étiquette « automatique » ou « validée » d'une grille ; `null` pour une grille faite à la main. */
export const createGridOrigin = (grid) =>
  app.grids.isByHand(grid) ? null : app.grids.createOriginBadge(grid);
export const createGridMark = (tune) => app.grids.createGridMark(tune);
/** `version` : numéro de la grille à montrer, à partir de 0. */
export const openGridOf = (tune, version) => app.grids.openGridViewer(tune, { version });
/** Chanson d'un autre musicien, prête à être affichée sans être ajoutée. */
export const prepareVisitedSong = (song) => app.visitSong(song);

/** Carte d'une de ses suites, avec ses partitions (js/features/sets/visited-set.js). */
export const showVisitedSet = (container, visited) => app.showVisitedSet(container, visited);

/** Suites rangées par rythme : des couples « rythme, éléments » ; et le titre d'un groupe. */
export const groupSetsByCategory = (entries, readCategory) =>
  app.groupSetsByCategory(entries, readCategory);
export const createSetGroupHeader = (category, count, isOpen, onToggle) =>
  app.createSetGroupHeader(category, count, isOpen, onToggle);

/** Ouvre la fenêtre d'import ; `onImported` est appelée quand elle a fini. */
export const openImport = (catalogue) => app.importCatalogue(catalogue);
