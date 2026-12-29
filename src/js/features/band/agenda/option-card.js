/** Ce qu'une option montre en plus d'un sondage : lieu, contact, et la validation du concert. */
import { getFirstName } from "../first-names.js";
import { setTextOrRemove } from "../../../shared/dom.js";
import { confirmAction, saveData, toast, translate } from "../../../bridges/common.js";
import { getMyPseudo } from "../../../bridges/sharing.js";
import { openActionSheet } from "../../../bridges/songs.js";
import { describeWhere } from "../../../core/concerts.js";
import { DATE_CHOSEN, logActivity, OPTION } from "../activity.js";
import { findEventContact } from "../contacts/send-sheet.js";
import { listHolders } from "../members.js";
import { showCalls } from "../substitutes/call-line.js";
import { describeOptionTarget, findTarget } from "../substitutes/substitutes.js";
import { openOptionEditor } from "./option-editor.js";
import { announceOption } from "./option-message.js";
import { canValidate, listUnsure, toConcert } from "./options.js";
import { describePollDate } from "./poll-dates.js";
import { deletePoll } from "./poll-menu.js";

export function showOptionDetails(refs, band, option) {
  const contact = findEventContact(band, option);
  const place = describeWhere(option) && `📍 ${describeWhere(option)}`;
  setTextOrRemove(refs.where, [place, contact && `📇 ${contact.n}`].filter(Boolean).join(" · "));
  setTextOrRemove(refs.info, option.info);
  if (option.rem) refs.substitutes.textContent = option.rem;
  else refs.substitutesLine.remove();
}

/** « Tout le monde est disponible », et le bouton qui valide le concert à cette date. */
export function mountValidation(parts, band, option, date, refresh) {
  const names = listHolders(band);
  const unsure = listUnsure(option, date.id, names);
  if (unsure.length || !names.length) parts.everyone.remove();
  parts.validate.classList.toggle("p", Boolean(names.length) && !unsure.length);
  if (!canValidate(option, getMyPseudo(), names)) parts.validation.remove();
  const getTarget = () => findTarget(band, date.id) || describeOptionTarget(option, date);
  showCalls(parts, band, getTarget, refresh);
  parts.validate.addEventListener("click", async () => {
    const missing = unsure.map(getFirstName).join(", ");
    const question = missing
      ? `Sans « Oui » pour l’instant : ${missing}. Valider ce concert quand même ?`
      : "L’organisateur a confirmé ? Le concert entre dans l’agenda du groupe.";
    if (!(await confirmAction(question))) return;
    band.ev.push(toConcert(option, date));
    option.done = date.id;
    logActivity(band, { action: DATE_CHOSEN, kind: OPTION, name: describePollDate(date) });
    saveData();
    refresh();
    toast("🎤 Concert validé", describePollDate(date));
  });
}

export function openOptionMenu(band, option, refresh) {
  openActionSheet(translate("Concert en option"), [
    {
      label: `📣 ${translate("Prévenir les musiciens")}`,
      action: () => announceOption(band, option),
    },
    {
      label: `✏️ ${translate("Modifier")}`,
      action: () => openOptionEditor(band, option, refresh),
    },
    {
      label: `🗑 ${translate("Supprimer cette option")}`,
      isDanger: true,
      action: async () => {
        if (!(await confirmAction("Supprimer cette option ? Les réponses seront perdues."))) return;
        deletePoll(band, option);
        refresh();
      },
    },
  ]);
}
