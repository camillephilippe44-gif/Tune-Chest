/** Une setlist du groupe : libre pendant la préparation, protégée une fois validée. */
import { setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { createChangeCount, createInstrumentBadges } from "../../../shared/instruments/badges.js";
import { createTitleParts } from "../../../shared/title-parts/title-parts.js";
import { formatDuration } from "../../../shared/duration/duration.js";
import { createTransition, hasTransition } from "../../../shared/transition/transition.js";
import { formatTimeAgo } from "../../../shared/dates.js";
import {
  createSetlistDuration,
  exportSetlistPdf,
  mountSetlistPreview,
  openSetlistFullScreen,
  resetSetlistItems,
  sendSetlistToApp,
  shareSetlistText,
} from "../../../bridges/band.js";
import { saveData, toast, toastWarning } from "../../../bridges/common.js";
import {
  describeEvent,
  describeItems,
  getItemColor,
  getPresenterColors,
  openLive,
  rewindLive,
} from "../../../bridges/setlists.js";
import { getMyPseudo } from "../../../bridges/sharing.js";
import { openActionSheet } from "../../../bridges/songs.js";
import { CREATED, logActivity, VALIDATED } from "../activity.js";
import { moveToBin, SETLIST } from "../bin.js";
import { render } from "../templates.js";
import { stopWatching, watchEdits } from "./edits.js";
import { createFields } from "./fields.js";
import { openHistory } from "./history.js";
import {
  getOpenProposal,
  getOpenSetlist,
  showList,
  showProposal,
  showSetlist,
} from "./open-setlist.js";
import { createProposalPage } from "./proposal.js";
import {
  createSetlist,
  findDraft,
  identifyItems,
  isValidated,
  listOpenProposals,
  reopen,
  startProposal,
  takeContent,
  validate,
} from "./versions.js";

const NOTE = "t";

/** Écran de la setlist ouverte, ou de la proposition ouverte ; `null` s'il n'y en a pas. */
export function showOpenSetlist(band, refresh) {
  const setlist = getOpenSetlist(band);
  if (!setlist) return null;
  const proposal = getOpenProposal(band);
  // Les titres viennent d'être ajoutés par les fenêtres de choix.
  identifyItems(setlist);
  if (proposal) identifyItems(proposal);
  if (proposal || isValidated(setlist)) stopWatching();
  else watchEdits(() => getOpenSetlist(band));
  if (proposal) return createProposalPage(band, setlist, proposal, refresh);
  return createPage(band, setlist, refresh);
}

function createPage(band, setlist, refresh) {
  const { content, refs } = render("band-setlist");
  refs.back.addEventListener("click", () => showList(refresh));
  refs.options.addEventListener("click", () => openOptions(band, setlist, refresh));
  refs.live.addEventListener("click", () => {
    rewindLive();
    openLive(setlist);
  });
  refs.fullScreen.addEventListener("click", () => openSetlistFullScreen(setlist));
  refs.proposals.append(
    ...listOpenProposals(setlist).map((proposal) => createProposalCard(proposal, refresh)),
  );
  if (isValidated(setlist)) mountValidated(refs, setlist, refresh);
  else mountPreparation(refs, band, setlist, refresh);
  return content;
}

function mountPreparation(refs, band, setlist, refresh) {
  refs.summary.remove();
  refs.validated.remove();
  refs.propose.remove();
  refs.fields.append(createFields(band, setlist, refresh));
  refs.validate.addEventListener("click", () => {
    if (!setlist.items.length) {
      toastWarning("Ajoute d’abord des titres à la setlist.");
      return;
    }
    validate(setlist, getMyPseudo());
    logActivity(band, { action: VALIDATED, kind: SETLIST, name: setlist.name });
    resetSetlistItems();
    saveData();
    toast("✅ Setlist validée", "Pour la changer, chacun peut faire une proposition.");
    refresh();
  });
}

function mountValidated(refs, setlist, refresh) {
  const { by: author, at: date } = setlist.ok;
  refs.preparing.remove();
  refs.validation.remove();
  refs.name.textContent = setlist.name;
  setTextOrRemove(refs.event, describeEvent(setlist));
  refs.validator.textContent = [author, formatTimeAgo(date)].filter(Boolean).join(" · ");
  const draft = findDraft(setlist, getMyPseudo());
  if (draft) refs.propose.textContent = "✏️ Continuer ma proposition";
  refs.propose.addEventListener("click", () => {
    const proposal = draft || startProposal(setlist, getMyPseudo());
    saveData();
    showProposal(proposal.id, refresh);
  });
  const lines = describeItems(setlist);
  const getColor = getPresenterColors(setlist);
  refs.fields.append(
    ...createSetlistDuration(setlist),
    ...createChangeCount(lines),
    ...lines.map((line, index) =>
      createLine(line, setlist.items[index], { setlist, index, getColor, refresh }),
    ),
  );
}

/** Titre de la setlist : elle se lit seulement ; le toucher déplie son aperçu. */
function createLine(line, item, { setlist, index, getColor, refresh }) {
  const { content, refs } = render("setlist-line");
  setCssVariables(refs.line, { "--rc": getItemColor(item) });
  refs.line.classList.toggle("is-note", line.k === NOTE);
  refs.number.textContent = line.num || "•";
  if (hasTransition(line)) refs.transition.replaceWith(createTransition(line, getColor));
  else refs.transition.remove();
  if (line.titleParts) refs.title.append(createTitleParts(line.titleParts));
  else refs.title.textContent = line.title;
  if (line.musicians) refs.instruments.append(createInstrumentBadges(line.musicians));
  else refs.instruments.remove();
  setTextOrRemove(refs.duration, formatDuration(line.duration));
  setTextOrRemove(refs.capo, line.capo && `Capo ${line.capo}`);
  if (line.subParts) refs.details.append(createTitleParts(line.subParts));
  else setTextOrRemove(refs.details, line.sub);
  if (line.k === NOTE) refs.toggle.remove();
  else {
    const { text: trigger, toggle } = refs;
    const itemKey = item.uid || index;
    mountSetlistPreview(trigger, { trigger, toggle, item, itemKey, setlist, refresh });
  }
  return content;
}

function createProposalCard(proposal, refresh) {
  const { content, refs } = render("proposal-card");
  const agreements = Object.keys(proposal.yes || {});
  setTextOrRemove(refs.author, proposal.by && `· ${proposal.by}`);
  refs.date.textContent = formatTimeAgo(proposal.at);
  setTextOrRemove(refs.message, proposal.msg && `« ${proposal.msg} »`);
  setTextOrRemove(refs.agreements, agreements.length && `👍 ${agreements.join(", ")}`);
  refs.open.addEventListener("click", () => showProposal(proposal.id, refresh));
  return content;
}

function openOptions(band, setlist, refresh) {
  const duplicate = () => {
    const name = `${setlist.name} (copie)`;
    const copy = createSetlist({ ...takeContent(setlist), name, ev: "" }, getMyPseudo());
    band.sls.push(copy);
    logActivity(band, { action: CREATED, kind: SETLIST, name });
    saveData();
    showSetlist(copy.id, refresh);
  };
  const prepareAgain = {
    label: "✏️ Remettre en préparation",
    detail: "Tout le monde pourra de nouveau la modifier directement",
    action: () => {
      reopen(setlist);
      saveData();
      refresh();
    },
  };
  openActionSheet(setlist.name, [
    {
      label: "🕘 Anciennes versions",
      detail: "Voir ce qui a été changé, et revenir en arrière",
      action: () => openHistory(band, setlist, refresh),
    },
    { label: "⧉ Dupliquer", detail: "Pour préparer un autre concert", action: duplicate },
    ...(isValidated(setlist) ? [prepareAgain] : []),
    { label: "📄 Exporter / Imprimer (PDF)", action: () => exportSetlistPdf(setlist) },
    { label: "📤 Partager le texte", action: () => shareSetlistText(setlist) },
    { label: "📲 Envoyer à un autre musicien", action: () => sendSetlistToApp(setlist) },
    {
      label: "🗑 Mettre à la corbeille",
      detail: "Chaque membre peut la restaurer pendant 90 jours",
      isDanger: true,
      action: () => {
        moveToBin(band, SETLIST, setlist);
        showList(refresh);
      },
    },
  ]);
}
