/** Mes morceaux et À apprendre, et la carte de morceau commune à tous les écrans. */
import { provide } from "../../bridges/registry.js";
import { openLink } from "./open-link.js";
import { toHtml } from "../../shared/dom.js";
import { getTunes } from "../../bridges/common.js";
import { findOutsideCatalog } from "../../bridges/catalog.js";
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
import { setSource } from "./source.js";
import { drawSelectionBar } from "./selection.js";
import { hasStyle, listStyles } from "./styles.js";
import { render } from "./templates.js";
import { createTuneRow, drawTuneRows, handleTuneRowClick } from "./tune-row.js";

setDrawings({ list: drawList, screen: drawCatalog });

provide({
  showCatalog: drawCatalog,
  drawTuneList: drawList,
  // La même liste, avec les morceaux d'un autre écran (source.js).
  showTuneBrowser(source) {
    setSource(source);
    drawCatalog();
  },
  leaveTuneBrowser() {
    setSource(null);
    drawSelectionBar();
  },
  drawSelectionBar,
  findTune: (id) =>
    getTunes().find((tune) => String(tune.id) === String(id)) ?? findOutsideCatalog(String(id)),

  // Rubriques dépliées, retrouvées après une mise à jour (js/features/startup/).
  openLinkSections: openSections.links,
  openSiteLink: openLink,
  openVersionSections: openSections.versions,

  // Carte de morceau des autres écrans.
  createTuneRow,
  drawTuneRows,
  handleTuneRowClick,
  createValidatedMark: toHtml(render("validated").content),

  // Mots communs.
  DIFFICULTIES,
  POPULARITIES,
  LEVEL_SYMBOLS,
  LEVEL_NAMES,
  MODES,
  KEY_NOTES,
  hasStyle,
  listStyles,
});
