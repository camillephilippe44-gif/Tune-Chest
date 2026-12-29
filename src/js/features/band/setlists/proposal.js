/** Proposition de changement : l'écrire à l'abri, puis en décider ensemble. */
import { getFirstName } from "../first-names.js";
import { formatTimeAgo } from "../../../shared/dates.js";
import { setTextOrRemove } from "../../../shared/dom.js";
import { askText, confirmAction, saveData, toast, toastWarning } from "../../../bridges/common.js";
import { getMyPseudo } from "../../../bridges/sharing.js";
import { CHANGE_ADOPTED, CHANGE_PROPOSED, CREATED, logActivity } from "../activity.js";
import { SETLIST } from "../bin.js";
import { render } from "../templates.js";
import { createChanges } from "./changes.js";
import { hasChanges } from "./compare.js";
import { createFields } from "./fields.js";
import { showSetlist } from "./open-setlist.js";
import {
  ADOPTED,
  adoptProposal,
  applyProposal,
  closeProposal,
  createSetlist,
  DISMISSED,
  isDraft,
  KEPT_APART,
  removeProposal,
  reopenProposal,
  reply,
  sendProposal,
  toggleAgreement,
} from "./versions.js";

const OUTCOMES = {
  [ADOPTED]: "✅ Adoptée",
  [KEPT_APART]: "📋 Gardée comme une autre setlist",
  [DISMISSED]: "Écartée",
};

export function createProposalPage(band, setlist, proposal, refresh) {
  if (isDraft(proposal)) return createDraftPage(band, setlist, proposal, refresh);
  return createSentPage(band, setlist, proposal, refresh);
}

function createDraftPage(band, setlist, proposal, refresh) {
  const { content, refs } = render("proposal-draft");
  const goBack = () => showSetlist(setlist.id, refresh);
  refs.back.addEventListener("click", goBack);
  refs.original.textContent = setlist.name;
  refs.fields.append(createFields(band, proposal, refresh));
  refs.message.value = proposal.msg || "";
  refs.message.addEventListener("input", () => {
    proposal.msg = refs.message.value;
    saveData();
  });
  refs.send.addEventListener("click", () => {
    if (!hasChanges(setlist, applyProposal(setlist, proposal))) {
      toastWarning("Tu n’as encore rien changé dans cette proposition.");
      return;
    }
    sendProposal(proposal, refs.message.value.trim());
    logActivity(band, { action: CHANGE_PROPOSED, kind: SETLIST, name: setlist.name });
    saveData();
    toast("💡 Proposition envoyée au groupe", "La setlist n’a pas changé.");
    goBack();
  });
  refs.remove.addEventListener("click", async () => {
    if (!(await confirmAction("Abandonner cette proposition ?"))) return;
    removeProposal(setlist, proposal);
    saveData();
    goBack();
  });
  return content;
}

function createSentPage(band, setlist, proposal, refresh) {
  const { content, refs } = render("proposal");
  const me = getMyPseudo() || "";
  const isMine = proposal.by === me;
  refs.back.addEventListener("click", () => showSetlist(setlist.id, refresh));
  refs.original.textContent = setlist.name;
  setTextOrRemove(refs.author, proposal.by && `· ${getFirstName(proposal.by)}`);
  refs.date.textContent = formatTimeAgo(proposal.at);
  setTextOrRemove(refs.message, proposal.msg && `« ${proposal.msg} »`);
  const agreements = Object.keys(proposal.yes || {});
  setTextOrRemove(
    refs.agreements,
    agreements.length && `👍 ${agreements.map(getFirstName).join(", ")}`,
  );
  refs.replies.append(...(proposal.rep || []).map(createReply));

  const update = (change) => () => {
    change();
    saveData();
    refresh();
  };
  if (proposal.st) {
    refs.decision.remove();
    refs.changes.append(createChanges(proposal.base, proposal));
    refs.outcome.textContent = OUTCOMES[proposal.st];
    refs.decider.textContent = describeSignature(proposal.cl);
    refs.reopen.addEventListener(
      "click",
      update(() => reopenProposal(proposal)),
    );
    return content;
  }
  refs.closed.remove();
  refs.changes.append(createChanges(setlist, applyProposal(setlist, proposal)));
  refs.adopt.addEventListener("click", () => {
    adoptProposal(setlist, proposal, me);
    logActivity(band, { action: CHANGE_ADOPTED, kind: SETLIST, name: setlist.name });
    saveData();
    toast("✅ Changement adopté", "L’ancienne version est dans « Anciennes versions ».");
    showSetlist(setlist.id, refresh);
  });
  mountDiscussion(refs, proposal, me, update);
  refs.keepApart.addEventListener("click", () => keepApart(band, setlist, proposal, refresh));
  if (isMine) refs.dismiss.textContent = "Retirer ma proposition";
  else refs.edit.remove();
  refs.edit.addEventListener(
    "click",
    update(() => {
      proposal.dr = 1;
    }),
  );
  refs.dismiss.addEventListener("click", () => {
    closeProposal(setlist, proposal, DISMISSED, me);
    saveData();
    showSetlist(setlist.id, refresh);
  });
  return content;
}

/** « D'accord » et les réponses demandent un pseudo, pour savoir qui parle. */
function mountDiscussion(refs, proposal, me, update) {
  if (!me) {
    refs.discussion.remove();
    return;
  }
  refs.agree.classList.toggle("sf", Boolean(proposal.yes?.[me]));
  refs.agree.setAttribute("aria-pressed", Boolean(proposal.yes?.[me]));
  refs.agree.addEventListener(
    "click",
    update(() => toggleAgreement(proposal, me)),
  );
  refs.reply.addEventListener("click", async () => {
    const text = (await askText("Ta réponse :"))?.trim();
    if (text) update(() => reply(proposal, text, me))();
  });
}

/** Elle devient une autre setlist du groupe, en préparation ; l'originale ne change pas. */
function keepApart(band, setlist, proposal, refresh) {
  const me = getMyPseudo();
  const isSameName = proposal.name === setlist.name;
  const name = isSameName ? `${setlist.name} (${getFirstName(proposal.by) || "2"})` : proposal.name;
  const copy = createSetlist({ ...applyProposal(setlist, proposal), name }, me);
  band.sls.push(copy);
  closeProposal(setlist, proposal, KEPT_APART, me);
  logActivity(band, { action: CREATED, kind: SETLIST, name });
  saveData();
  showSetlist(copy.id, refresh);
}

const describeSignature = ({ by: author, at: date }) =>
  [getFirstName(author), formatTimeAgo(date)].filter(Boolean).join(" · ");

function createReply({ by: author, at: date, tx: text }) {
  const { content, refs } = render("proposal-reply");
  setTextOrRemove(refs.author, getFirstName(author));
  refs.date.textContent = formatTimeAgo(date);
  refs.text.textContent = text;
  return content;
}
