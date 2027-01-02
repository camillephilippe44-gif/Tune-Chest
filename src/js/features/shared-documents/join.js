/** Accepte une invitation à travailler à plusieurs. */
import {
  describeError,
  getBands,
  getCeilidhPrograms,
  getMyId,
  getSetlists,
  goToTab,
  normalizeTitle,
  notify,
  saveData,
} from "../../bridges/common.js";
import { updateBandView } from "../../bridges/band.js";
import { showCeilidhRepertoire } from "../../bridges/ceilidh.js";
import { closeCourseSheet, listCourseSheets, openImport } from "../../bridges/musicians.js";
import { indexOwnTunes } from "../../bridges/sessions.js";
import { chooseTeachingSide } from "../../bridges/teaching.js";
import { LEARN } from "../../shared/teaching-sides.js";
import { copyData } from "../../shared/lists.js";
import { writeContent } from "./content.js";
import { askWhatToDo, KEEP_ALL } from "./join-dialog.js";
import { BAND, CEILIDH, COURSE, SETLIST } from "./kinds.js";
import { settleInvitations } from "./linked-programs.js";
import { acceptInvitation, fetchDocument, fetchInvitations } from "./server.js";

/** `onDone` est appelée si l'invitation a été acceptée. */
export async function joinSharing(invitation, onDone) {
  let document;
  try {
    document = await fetchDocument(invitation.doc_id);
  } catch (error) {
    notify(describeError(error));
    return;
  }
  if (!document) {
    notify("Ce partage n’existe plus.");
    return;
  }
  const kind = getJoinedKind(document.data, invitation);
  const isSpace = kind === BAND || kind === COURSE || Boolean(document.data.rep);
  const missing = isSpace ? [] : listMissingTunes(document.data);
  const choice = isSpace || (await askWhatToDo(kind, document.data, invitation, missing));
  if (!choice) return;
  try {
    await acceptInvitation(invitation.doc_id, getMyId());
  } catch (error) {
    notify(describeError(error));
    return;
  }
  const shared = addShared(kind, document, invitation.doc_id);
  if (choice === KEEP_ALL && missing.length) importTunes(missing);
  else notify(describeJoined(kind, shared));
  // Les programmes du groupe suivent, sans autre question.
  if (shared.rep)
    await settleInvitations(await fetchInvitations(getMyId()).catch(() => []), addProgram);
  onDone();
  if (kind === BAND) showBand(shared);
  if (kind === COURSE) showCourses();
  if (kind === CEILIDH) {
    if (shared.rep) showCeilidhRepertoire(shared);
    goToTab("kelly");
  }
}

/** On entre directement dans le groupe rejoint, dans ReelMate Band. */
function showBand(band) {
  updateBandView({ c: getBands().indexOf(band), s: null, l: null, lp: null });
  goToTab("bda");
}

/** Dans ReelMate Teach, du côté « J'apprends ». */
function showCourses() {
  chooseTeachingSide(LEARN);
  goToTab("crs");
}

/** Un groupe ou un cours se reconnaît à son contenu : le serveur a pu le ranger ailleurs. */
function getJoinedKind(data, { shared_docs: document }) {
  if (data?.band) return BAND;
  if (data?.cours) return COURSE;
  return document?.kind === CEILIDH ? CEILIDH : SETLIST;
}

function listMissingTunes({ pool }) {
  const ownTunes = indexOwnTunes();
  return Object.values(pool?.t || {}).filter(({ title }) => !ownTunes.has(normalizeTitle(title)));
}

/** Ce qu'il faut de départ pour que le contenu reçu soit rangé comme il faut. */
const NEW_CONTENT = {
  [BAND]: () => ({ band: 1 }),
  [COURSE]: () => ({ cours: 1 }),
  [CEILIDH]: () => ({ sets: [] }),
};
const createSetlist = () => ({ id: Date.now(), t: Date.now(), items: [] });
const LISTS = {
  [BAND]: getBands,
  [COURSE]: listCourseSheets,
  [CEILIDH]: getCeilidhPrograms,
};

function addShared(kind, { rev, data, updated_by: author, updated_at: date }, id) {
  const shared = (NEW_CONTENT[kind] || createSetlist)();
  writeContent(shared, data);
  shared.sh = { id, own: false, by: author, at: date };
  shared.shb = { rev, data: copyData(data) };
  (LISTS[kind] || getSetlists)().push(shared);
  saveData();
  if (kind === COURSE) closeCourseSheet();
  return shared;
}

/** Un programme venu avec son groupe. */
export const addProgram = (document, id) => addShared(CEILIDH, document, id);

function importTunes(tunes) {
  openImport({ app: "tune-chest", v: 2, tunes: tunes.map((tune) => ({ ...tune })), sets: [] });
}

function describeJoined(kind, { name, prof: teacher, rep: isRepertoire }) {
  if (kind === COURSE) {
    return `Tu as rejoint les cours de ${teacher || "ton professeur"}.`;
  }
  if (kind === BAND) {
    return `Tu as rejoint le groupe « ${name} ».`;
  }
  if (isRepertoire) return `Répertoire céilí « ${name} » ajouté.`;
  if (kind === CEILIDH) return `Programme « ${name} » ajouté.`;
  return `Setlist « ${name} » ajoutée.`;
}
