/** Fenêtre « Source de la version » : un disque, une vidéo, un musicien, moi, ou autre chose. */
import { displayTitle, toastWarning } from "../../../bridges/common.js";
import { openDialog } from "../../../shared/dom.js";
import {
  cleanSource,
  DISC,
  LINK,
  MUSICIAN,
  OTHER,
  OWN,
} from "../../../shared/version-source/version-source.js";
import { findLinkAuthors } from "../link-authors.js";
import { redrawList } from "../redraw.js";
import { render } from "../templates.js";
import { createDiscPanel } from "./disc-panel.js";
import { bindField } from "./fields.js";
import { createLinkPanel } from "./link-panel.js";
import { getShownHolder, listKnownNames, setSource } from "./source-of-tune.js";

const KINDS = [
  { kind: DISC, label: "💿 Disque", missing: "Indique au moins l’artiste ou l’album." },
  { kind: LINK, label: "🎬 Vidéo ou lien", missing: "Colle un lien qui commence par https://" },
  { kind: MUSICIAN, label: "👤 Musicien", missing: "Indique le nom du musicien." },
  { kind: OWN, label: "🎻 Ma version" },
  { kind: OTHER, label: "📖 Autre", missing: "Indique la source." },
];
const NAME_LABELS = {
  [MUSICIAN]: "Nom du musicien",
  [OTHER]: "Livre, stage, session…",
};

export function openSourceWindow(tune) {
  const holder = getShownHolder(tune);
  const saved = cleanSource(holder.vs);
  const draft = { k: DISC, ...saved };
  const { dialog, title, kinds, panel, detail, save, remove, close } = render("source-window").refs;
  const closeWindow = openDialog(dialog);

  title.textContent = [displayTitle(tune.title), holder.lbl].filter(Boolean).join(" · ");
  bindField(detail, draft, "i");
  kinds.append(...KINDS.map(createKindButton));
  showKind();
  close.addEventListener("click", closeWindow);
  if (!saved) remove.remove();
  remove.addEventListener("click", () => apply(undefined));
  save.addEventListener("click", () => {
    const source = cleanSource(draft);
    if (source) apply(source);
    else toastWarning(KINDS.find(({ kind }) => kind === draft.k).missing);
  });

  function createKindButton({ kind, label }) {
    const button = document.createElement("button");
    button.textContent = label;
    button.dataset.kind = kind;
    button.addEventListener("click", () => {
      if (draft.k === kind) return;
      // Le nom d'un musicien n'est pas celui d'un livre.
      delete draft.w;
      draft.k = kind;
      showKind();
    });
    return button;
  }
  function showKind() {
    for (const button of kinds.children) {
      const isChosen = button.dataset.kind === draft.k;
      button.classList.toggle("p", isChosen);
      button.ariaPressed = String(isChosen);
    }
    panel.replaceChildren(createPanel(tune, draft));
  }
  function apply(source) {
    setSource(tune, holder, source);
    closeWindow();
    redrawList();
    if (source?.u) findLinkAuthors(tune);
  }
}

function createPanel(tune, draft) {
  if (draft.k === DISC) return createDiscPanel(tune, draft);
  if (draft.k === LINK) return createLinkPanel(tune, draft);
  return draft.k === OWN ? "" : createNamePanel(draft);
}

function createNamePanel(draft) {
  const { content, refs } = render("source-name");
  refs.label.textContent = NAME_LABELS[draft.k];
  refs.names.append(...listKnownNames(draft.k).map((name) => new Option("", name)));
  bindField(refs.who, draft, "w");
  return content;
}
