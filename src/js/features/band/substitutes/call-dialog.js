/** Fenêtre « Appeler un remplaçant » pour une date : à qui demander, et ce qu'ils ont répondu. */
import { getAppUrl, SESSION } from "../../../shared/apps.js";
import { getFirstName } from "../first-names.js";
import { openDialog, setTextOrRemove } from "../../../shared/dom.js";
import { completeLink, describeLink } from "../../../shared/links.js";
import {
  confirmAction,
  describeError,
  formatLongDay,
  saveData,
  toast,
  toastWarning,
} from "../../../bridges/common.js";
import { packSong } from "../../../bridges/setlists.js";
import { sendMessageToFriend } from "../../../bridges/messages.js";
import { openMessage } from "../agenda/option-message.js";
import { listMemberPseudos } from "../members.js";
import { render } from "../templates.js";
import { writeCallMessage } from "./call-message.js";
import { buildConcertCopy } from "./concert-copy.js";
import { getCalls, loadCalls } from "./known-calls.js";
import { mountSubstituteSearch } from "./search.js";
import { cancelCall, invite, isNotReady } from "./server.js";
import {
  AVAILABLE,
  INVITED,
  listCalls,
  listSubstitutes,
  noteCall,
  removeNotedCall,
  UNAVAILABLE,
} from "./substitutes.js";

const NOT_READY =
  "Les invitations ne sont pas encore ouvertes sur le serveur. En attendant, envoie-lui le message.";
const STATES = {
  [INVITED]: "⏳ Pas encore répondu",
  [AVAILABLE]: "✅ Disponible",
  [UNAVAILABLE]: "❌ Pas disponible",
};

/** `getTarget()` : la date, relue à chaque fois car la synchro peut la remplacer. */
export function openCallDialog(band, getTarget, refresh) {
  const { refs } = render("call-dialog");
  const close = openDialog(refs.dialog, refresh);
  refs.close.addEventListener("click", close);
  const { event, absent } = getTarget();
  const hour = event.h ? ` · ${event.h}` : "";
  refs.event.textContent = [`${formatLongDay(event.d)}${hour}`, event.ti, event.lieu]
    .filter(Boolean)
    .join(" · ");
  if (absent.length) refs.absent.textContent = absent.map(getFirstName).join(", ");
  else refs.absentLine.remove();
  mountFolder(refs, getTarget);
  mountSubstituteSearch(refs, band, draw);
  draw();
  loadCalls(band).then((hasChanged) => hasChanged && draw(), ignoreOffline);

  function draw() {
    const calls = listCalls(getTarget(), getCalls(band));
    const isCalled = ({ id, uid }) =>
      calls.some(({ row, note }) => (row ? row.guest === uid : note.n === id));
    const others = listSubstitutes(band).filter((musician) => !isCalled(musician));
    refs.calls.replaceChildren(...calls.map(createCall));
    refs.others.replaceChildren(...others.map(createSubstitute));
  }

  function createCall({ name, status, row, note }) {
    const { content, refs: line } = render("call");
    line.name.textContent = getFirstName(name);
    line.state.textContent = STATES[status];
    if (row) line.noted.remove();
    for (const button of line.noted.querySelectorAll("[data-answer]")) {
      button.addEventListener("click", () => {
        note.st = Number(button.dataset.answer);
        saveData();
        draw();
      });
    }
    line.write.addEventListener("click", () => openCallMessage(Boolean(row)));
    line.cancel.addEventListener("click", async () => {
      const question = "Annuler cet appel ? Le remplaçant ne verra plus ce concert.";
      if (!(await confirmAction(question))) return;
      if (note) {
        removeNotedCall(getTarget(), note);
        saveData();
      } else if (!(await tryTo(() => cancelCall(row.id)))) return;
      if (row) await loadCalls(band).catch(ignoreOffline);
      draw();
    });
    return content;
  }

  function createSubstitute(musician) {
    const { content, refs: line } = render("substitute");
    const canInvite = Boolean(musician.uid && band.sh);
    line.name.textContent = getFirstName(musician.id);
    setTextOrRemove(line.details, musician.ins);
    line.call.textContent = canInvite ? "📨 Inviter" : "📤 Envoyer un message";
    line.call.addEventListener("click", async () => {
      line.call.disabled = true;
      if (canInvite) await inviteOnline(musician);
      else noteAndWrite(musician);
      line.call.disabled = false;
    });
    return content;
  }

  async function inviteOnline({ id: name, uid }) {
    const target = getTarget();
    const copy = buildConcertCopy(band, target, packSong, listMemberPseudos(band));
    const send = () => invite(band.sh.id, target.event.id, uid, copy);
    if (!(await tryTo(send))) return;
    sendMessageToFriend(uid, writeMessage(true));
    await loadCalls(band).catch(ignoreOffline);
    draw();
    toast("📨 Invitation envoyée", getFirstName(name));
  }

  function noteAndWrite({ id: name }) {
    noteCall(getTarget(), name);
    saveData();
    draw();
    openCallMessage(false);
  }

  function writeMessage(hasAccount) {
    const target = getTarget();
    return writeCallMessage({
      copy: buildConcertCopy(band, target, packSong),
      day: formatLongDay(target.event.d) + (target.event.h ? ` · ${target.event.h}` : ""),
      replaced: target.absent.map(getFirstName),
      address: hasAccount && getAppUrl(SESSION),
    });
  }
  const openCallMessage = (hasAccount) =>
    openMessage(writeMessage(hasAccount), {
      title: "📤 Écrire au remplaçant",
      help: "Envoie ce message par SMS, WhatsApp ou e-mail. Tu peux le modifier avant.",
    });
}

/** Lien du dossier des enregistrements : un seul pour tout le concert. */
function mountFolder({ folder }, getTarget) {
  folder.value = getTarget().event.fol || "";
  folder.addEventListener("change", () => {
    const { holder } = getTarget();
    const text = folder.value.trim();
    const link = text && completeLink(text);
    if (link && !describeLink(link)) {
      toastWarning("Ce n’est pas un lien valable : copie l’adresse complète du dossier.");
      return;
    }
    if (link) holder.fol = link;
    else delete holder.fol;
    saveData();
  });
}

async function tryTo(action) {
  try {
    await action();
    return true;
  } catch (error) {
    toastWarning(isNotReady(error) ? NOT_READY : describeError(error));
    return false;
  }
}
const ignoreOffline = (error) => console.warn("Remplaçants non relus", error);
