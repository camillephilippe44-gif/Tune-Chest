/** Fenêtre de l'éditeur de grille : ouverture, changement de version, enregistrement et fermeture. */
import { displayTitle, findTune, saveData, stopPlayback, toast } from "../../../bridges/common.js";
import {
  countUse,
  followTime,
  redrawCurrentScreen,
  saveAndSync,
  setDiagramKey,
} from "../../../bridges/grids.js";
import { getKeyLabel } from "../../../shared/music/tune-keys.js";
import { hasFreeGrid, setFreeGridFavorite } from "../../../shared/free-grids.js";
import { createBlankGrid } from "../model/structure.js";
import { applyMeter, listGrids, removeEmptyGrids, setGrids } from "../model/tune-grids.js";
import { render } from "../templates.js";
import { mountAutomaticActions } from "./automatic/actions.js";
import { mountBarLine } from "./bar-line.js";
import { mountBarTools } from "./bar-tools.js";
import { createEditor } from "./editor.js";
import { mountGrid } from "./grid-view.js";
import { watchKeyboard } from "./keyboard.js";
import { askBeforeLeaving } from "./leave-dialog.js";
import { mountOptions, toggleHandwriting } from "./options.js";
import { mountPanel } from "./panels/panel.js";
import { mountPlayer } from "./player.js";
import { preferences, toggleOptions } from "./preferences.js";
import { openSession } from "./session.js";
import { mountSplits } from "./split-buttons.js";
import { drawStatus } from "./status.js";
import { mountVersions } from "./versions.js";
import { readGridFromScore } from "../score/read-chords.js";

/** Éditeur ouvert : `{ tune, showVersion, close }`. */
let current = null;

/** `index` : version à modifier. Un morceau sans grille en reçoit une, vierge ou lue dans la partition. */
export function openGridEditor(id, index = 0) {
  countUse("a:grid");
  const tune = findTune(id);
  if (!tune) return;
  if (current?.tune === tune) {
    current.showVersion(index);
    return;
  }
  current?.close();
  prepareGrid(tune);
  current = createWindow(tune);
  current.showVersion(index);
}

/** Une grille de plus ; la première est lue dans la partition. */
export function addGrid(id) {
  const tune = findTune(id);
  const isFirst = !listGrids(tune).length;
  openGridEditor(id);
  if (!isFirst) current.addVersion(createBlankGrid(tune));
}

function prepareGrid(tune) {
  if (!Array.isArray(tune.grid?.m)) {
    // L'étoile reste sur la grille libre déjà écrite.
    if (hasFreeGrid(tune)) setFreeGridFavorite(tune, true);
    tune.grid = readGridFromScore(tune.abc) || createBlankGrid(tune);
    saveData();
  }
  applyMeter(tune);
}

function createWindow(tune) {
  const session = openSession(tune);
  /** Version affichée : `{ index, editor, showSaving, remove }`. */
  let shown = null;

  const editorWindow = {
    tune,
    showVersion,
    reopen,
    restart,
    addVersion,
    propose,
    save,
    close,
    leave,
  };
  return editorWindow;

  function isOpen() {
    return current === editorWindow;
  }

  function showVersion(index) {
    shown?.remove();
    applyMeter(tune);
    const grids = listGrids(tune);
    const version = Math.max(0, Math.min(index, grids.length - 1));
    shown = drawVersion(editorWindow, session, { tune, grid: grids[version], index: version });
  }

  /** Après « Annuler », la fenêtre a pu être fermée. */
  function reopen(index) {
    if (isOpen()) showVersion(index);
    else redrawCurrentScreen();
  }

  /** Comme à l'ouverture : la dernière version a pu être retirée. */
  function restart(index) {
    prepareGrid(tune);
    showVersion(index);
  }

  function propose() {
    shown.editor.propose();
  }

  function addVersion(grid) {
    const grids = [...listGrids(tune), grid];
    setGrids(tune, grids);
    saveData();
    showVersion(grids.length - 1);
  }

  async function save() {
    session.accept();
    const isSynced = await saveAndSync();
    toast("💾 Grille enregistrée", describeSaving(isSynced));
    if (!isOpen()) return;
    // La synchronisation a pu remplacer le morceau par une nouvelle copie.
    if (findTune(tune.id) === tune) shown.showSaving();
    else openGridEditor(tune.id, shown.index);
  }

  function close() {
    shown.remove();
    current = null;
    setDiagramKey(null);
    if (removeEmptyGrids(tune)) saveData();
    redrawCurrentScreen();
  }

  /** `onLeft` : ce qu'il faut ouvrir ensuite. */
  function leave(onLeft = () => {}) {
    if (!session.isChanged()) {
      close();
      onLeft();
      return;
    }
    askBeforeLeaving({
      onSave: async () => {
        await save();
        if (isOpen()) close();
        onLeft();
      },
      onLeave: () => {
        session.cancel();
        saveData();
        close();
        toast("↩︎ Modifications annulées", "La grille est revenue à son état d’ouverture.");
        onLeft();
      },
    });
  }
}

function describeSaving(isSynced) {
  if (isSynced) return "Synchronisée avec ton compte : tes autres appareils la recevront.";
  if (isSynced === false) {
    return "Enregistrée sur cet appareil · la synchro en ligne réessaiera toute seule.";
  }
  return "Enregistrée sur cet appareil.";
}

/** Dessine la fenêtre pour une version. Rend `{ index, editor, showSaving, remove }`. */
function drawVersion(editorWindow, session, { tune, grid, index }) {
  const { dialog, ...refs } = render("editor").refs;
  const listeners = new AbortController();
  const { signal } = listeners;
  const showSaving = () => {
    refs.save.hidden = !session.isChanged();
  };
  const draws = [];
  const editor = createEditor(
    { tune, grid, index },
    {
      onRedraw: () => draws.forEach((draw) => draw()),
      onRecord: showSaving,
      onAdvance: () => setTimeout(() => editor.scrollToSelection()),
    },
  );
  Object.assign(editor, mountAutomaticActions(editor, editorWindow));

  refs.title.textContent = displayTitle(tune.title);
  const showKey = () => {
    refs.keyLabel.textContent = getKeyLabel(tune);
  };
  showKey();
  const showOptions = () => {
    dialog.classList.toggle("has-options", preferences.areOptionsOpen);
    refs.options.classList.toggle("p", preferences.areOptionsOpen);
  };
  showOptions();
  refs.options.addEventListener("click", () => {
    toggleOptions();
    showOptions();
  });
  refs.save.addEventListener("click", editorWindow.save);
  refs.close.addEventListener("click", () => editorWindow.leave());

  mountVersions(refs.versions, editor, editorWindow);
  const showOptionChoices = mountOptions(refs.optionPanel, editor, {
    editorWindow,
    onKeyChange: showKey,
  });
  refs.recognition.addEventListener("click", () => toggleHandwriting(editor));
  const player = mountPlayer(refs, editor);
  const view = mountGrid({ dialog, ...refs }, editor);
  editor.scrollToSelection = view.scrollToSelection;
  const barLine = mountBarLine(refs, editor, { onType: view.drawBars });
  player.followWith((time, score) => {
    if (view.follow(time, score)) barLine.show();
  });
  editor.showCurrentBar = () => {
    view.markSelected();
    barLine.show();
  };
  const barTools = mountBarTools(refs.barTools, editor);
  draws.push(
    () => drawStatus(refs, editor),
    showOptionChoices,
    () => refs.recognition.classList.toggle("p", preferences.isHandwriting),
    barTools.draw,
    view.draw,
    barLine.draw,
    mountSplits(refs.splits, editor),
    mountPanel(refs, editor),
    player.showLabel,
  );
  watchKeyboard({ dialog, ...refs }, editor, {
    signal,
    player,
    useBarTool: barTools.use,
    save: editorWindow.save,
  });

  document.body.append(dialog);
  editor.redraw();
  showSaving();
  return {
    index,
    editor,
    showSaving,
    remove() {
      listeners.abort();
      stopPlayback();
      followTime(null);
      dialog.remove();
    },
  };
}
