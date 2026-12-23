/** Mes morceaux et À apprendre, et la carte de morceau commune à tous les écrans. */
import { toHtml } from "../../shared/dom.js";
import { exposeToLegacy, getTunes } from "../../shared/legacy.js";
import { findOutsideCatalog } from "../../shared/legacy-catalog.js";
import { openSections } from "./card-state.js";
import {
  DIFFICULTIES,
  KEY_NOTES,
  LEVEL_NAMES,
  LEVEL_SYMBOLS,
  MODES,
  POPULARITIES,
} from "./labels.js";
import { drawList } from "./list.js";
import { setDrawings } from "./redraw.js";
import { drawCatalog } from "./screen.js";
import { drawSelectionBar } from "./selection.js";
import { hasStyle, listStyles } from "./styles.js";
import { render } from "./templates.js";
import { createTuneRow, drawTuneRows, handleTuneRowClick } from "./tune-row.js";

setDrawings({ list: drawList, screen: drawCatalog });

exposeToLegacy({
  vCat: drawCatalog,
  list: drawList,
  selBar: drawSelectionBar,
  find: (id) =>
    getTunes().find((tune) => String(tune.id) === String(id)) ?? findOutsideCatalog(String(id)),

  // Rubriques dépliées, retrouvées après une mise à jour (js/legacy/99-demarrage.js).
  LZ: openSections.links,
  VZ: openSections.versions,

  // Carte de morceau des autres écrans.
  createTuneRow,
  trRender: drawTuneRows,
  trClick: handleTuneRowClick,
  tRow: (tune) => createTuneRow(tune).outerHTML,
  FINB: toHtml(render("validated").content),

  // Mots communs.
  DIFL: DIFFICULTIES,
  POPL: POPULARITIES,
  LV: LEVEL_SYMBOLS,
  NM: LEVEL_NAMES,
  MODES,
  TON: KEY_NOTES,
  hasSty: hasStyle,
  styList: listStyles,
});
