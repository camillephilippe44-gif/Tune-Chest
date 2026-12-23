/** Fenêtre « Versions de la communauté » ou « Grilles de la communauté » d'un morceau. */
import { openDialog } from "../../shared/dom.js";
import { createAvatar } from "../../shared/avatar/avatar.js";
import {
  describeError,
  displayTitle,
  findTune,
  redrawTuneList,
  stopPlayback,
} from "../../shared/legacy.js";
import { fetchFriendCatalogs, isSameTune } from "../../shared/legacy-tune.js";
import { removeDuplicates, sortItems } from "./find.js";
import { render } from "./templates.js";

const PHOTO_SIZE = 30;
/** Un message plus court vient du navigateur et n'explique rien. */
const MIN_EXPLANATION_LENGTH = 20;

/** `kind` : VERSIONS ou GRIDS (kinds.js) ; `onAdded` : après un ajout, sinon la liste est redessinée. */
export async function openOtherVersions(id, kind, onAdded = redrawTuneList) {
  const tune = findTune(id);
  if (!tune) return;
  stopPlayback();
  document.querySelector(".other-versions")?.remove();
  const { refs } = render("dialog");
  refs.title.textContent = `${kind.title} de la communauté · ${displayTitle(tune.title)}`;
  const close = openDialog(refs.dialog, stopPlayback);
  refs.close.addEventListener("click", close);
  const onDone = () => {
    close();
    onAdded();
  };

  try {
    const items = await findItems(tune, kind);
    if (refs.dialog.isConnected) drawList(refs.content, items, { tune, kind, onDone });
  } catch (error) {
    const isExplained = error.message?.length > MIN_EXPLANATION_LENGTH;
    showMessage(refs.content, isExplained ? error.message : describeError(error));
  }
}

async function findItems(tune, kind) {
  const catalogs = await fetchFriendCatalogs();
  const found = kind.find(catalogs, (other) => isSameTune(other, tune));
  const ownKeys = kind.listOwnKeys(tune);
  const items = removeDuplicates(found, kind.getKey);
  return sortItems(items, {
    isOwned: (item) => ownKeys.includes(kind.getKey(item)),
    getOrigin: kind.getOrigin,
  });
}

function showMessage(container, text) {
  const { content, refs } = render("message");
  refs.text.textContent = text;
  container.replaceChildren(content);
}

/** Une seule ligne est ouverte à la fois. */
function drawList(container, items, { tune, kind, onDone }) {
  if (!items.length) {
    showMessage(container, kind.none);
    return;
  }
  const ownKeys = kind.listOwnKeys(tune);
  let openItem = null;

  function draw() {
    stopPlayback();
    const { content, refs } = render("count");
    const plural = items.length > 1 ? "s" : "";
    const count = `${items.length} ${kind.noun}${plural} trouvée${plural}`;
    refs.text.textContent = `${count}. ${kind.hint}`;
    container.replaceChildren(content);
    for (const item of items) drawItem(item);
  }

  function drawItem(item) {
    const isOwned = ownKeys.includes(kind.getKey(item));
    const { refs } = createItem(item, kind, isOwned);
    container.append(refs.item);
    refs.head.addEventListener("click", () => {
      openItem = item === openItem ? null : item;
      draw();
    });
    if (item !== openItem) return;
    refs.item.classList.add("is-open");
    refs.arrow.textContent = "▾";
    kind.show(refs.item, item);
    if (!isOwned) refs.item.append(createAddButton(item));
  }

  function createAddButton(item) {
    const { content, refs } = render("add");
    refs.add.textContent = kind.addLabel;
    refs.add.addEventListener("click", () => {
      if (kind.add(tune, item)) onDone();
    });
    return content;
  }

  draw();
}

function createItem(item, kind, isOwned) {
  const { refs } = render("item");
  const { key, bars } = item.tune;
  refs.photo.replaceWith(createAvatar(item.userId, item.pseudo, PHOTO_SIZE));
  refs.name.textContent = item.name;
  refs.details.textContent = `${key || "?"}${bars ? ` · ${bars} mes.` : ""}`;
  kind.describe?.(refs.details, item);
  if (!isOwned) refs.owned.remove();
  return { refs };
}
