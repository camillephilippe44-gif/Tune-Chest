/** Espaces Groupe et Enseignement : ajouter un musicien à un groupe, à un atelier ou à un élève. */
import {
  describeError,
  getBands,
  getCollection,
  getSpace,
  notify,
  saveData,
  toast,
  translate,
} from "../../bridges/common.js";
import {
  canInviteTo,
  getCreatorName,
  isMemberOf,
  listTaughtSheets,
  reloadMembers,
} from "../../bridges/musicians.js";
import { startSharing } from "../../bridges/sharing.js";
import { openActionSheet } from "../../bridges/songs.js";
import { inviteTo } from "./store.js";
import { render } from "./templates.js";

const ALREADY_INVITED = "Déjà membre ou déjà invité(e).";

const isTeaching = () => getSpace() === "e";
const listSheets = () => (isTeaching() ? listTaughtSheets() : getBands());

/** Le bouton porte `data-member` ; la liste s'en sert pour ouvrir le choix du groupe. */
export function createMemberButton({ user_id: userId }) {
  const { button } = render("member-button").refs;
  const isMember = listSheets().some((sheet) => isMemberOf(sheet, userId));
  const label = isMember ? "Membre" : "Au groupe";
  button.classList.toggle("sgok", isMember);
  button.textContent = `${isMember ? "✓" : "＋"} ${isTeaching() ? "Élève" : label}`;
  return button;
}

export function chooseSheetFor(musician, onChange) {
  const sheets = listSheets();
  if (!isTeaching() && !sheets.length) {
    notify("Crée d’abord ton groupe dans l’Agenda.");
    return;
  }
  const choices = sheets.map((sheet) => createChoice(sheet, musician, onChange));
  if (isTeaching()) {
    choices.push({
      label: `＋ ${translate("Nouvelle fiche élève pour")} ${musician.pseudo || ""}`,
      action: () => inviteNewStudent(musician, onChange),
    });
  }
  const title = translate(isTeaching() ? "Ajouter à une fiche" : "Ajouter au groupe");
  openActionSheet(`${title} : ${musician.pseudo || ""}`, choices);
}

function createChoice(sheet, musician, onChange) {
  const isMember = isMemberOf(sheet, musician.user_id);
  const symbol = isTeaching() && !sheet.grp ? "🎓" : "👥";
  return {
    label: `${isMember ? "✓" : symbol} ${sheet.name || "?"}`,
    detail: translate(describeSharing(sheet, isMember)),
    action: async () => {
      if (isMember) return;
      await invite(sheet, musician);
      onChange();
    },
  };
}

function describeSharing(sheet, isMember) {
  if (isMember) return isTeaching() ? "Déjà dans cette fiche" : "Déjà membre ou invité(e)";
  if (sheet.sh) {
    const creator = !sheet.sh.own && getCreatorName(sheet);
    return creator ? `Créé par ${creator}` : "";
  }
  return isTeaching() ? "La fiche sera partagée" : "Le groupe sera partagé";
}

async function inviteNewStudent(musician, onChange) {
  const student = { cours: 1, name: musician.pseudo || "?", les: [], qa: [], pool: { t: {} } };
  getCollection("studs").push(student);
  saveData();
  await invite(student, musician);
  onChange();
}

async function invite(sheet, musician) {
  if (!sheet.sh && !(await startSharing(sheet))) return;
  // Le rôle a pu changer depuis la dernière ouverture du groupe.
  if (!canInviteTo(sheet)) await reloadMembers(sheet);
  if (!canInviteTo(sheet)) {
    const creator = getCreatorName(sheet);
    notify(
      creator
        ? `${creator} a créé ce groupe : demande-lui d’inviter ce musicien, ou de te nommer administrateur.`
        : "Seul le créateur du groupe peut inviter. Demande-lui, ou propose-lui ce musicien.",
    );
    return;
  }
  if (isMemberOf(sheet, musician.user_id)) {
    notify(ALREADY_INVITED);
    return;
  }
  try {
    await inviteTo(sheet.sh.id, musician.user_id);
  } catch (error) {
    const isDuplicate = /duplicate|23505/.test(`${error.message}${error.code}`);
    notify(isDuplicate ? ALREADY_INVITED : describeError(error));
    return;
  }
  toast("👥 Invitation envoyée", `${musician.pseudo || ""} → ${sheet.name || ""}`);
  await reloadMembers(sheet).catch((error) => console.warn("Membres non chargés", error));
}
