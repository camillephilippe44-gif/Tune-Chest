/** Réglages « Affichage », « Grilles et accords » et tablature. */
import { areSymbolsShown, showSymbols } from "../../shared/chord-notation.js";
import { toast } from "../../shared/legacy.js";
import {
  getGridSettings,
  getTablatureSettings,
  getTuneView,
  redrawScreen,
  setTuneView,
} from "../../shared/legacy-settings.js";
import { mountChoice } from "./choices.js";

const YES = "1";
const NO = "0";
const SYMBOLS = "symbols";
const TEXT = "text";

export function mountDisplayChoices() {
  mountChoice("abcvsel", {
    read: getTuneView,
    write(view, label) {
      setTuneView(view);
      toast("🎼 Affichage par défaut", label);
    },
  });
  mountGridChoices();
  mountTablatureChoices();
}

function mountGridChoices() {
  mountChoice("galtsel", {
    read: () => getGridSettings().getBarStyle(),
    write(style) {
      getGridSettings().setBarStyle(style);
      redrawScreen();
    },
  });
  mountChoice("gwidsel", {
    read: () => String(getGridSettings().getWidening()),
    write(widening) {
      getGridSettings().setWidening(Number(widening));
      redrawScreen();
    },
  });
  mountChoice("chnsel", {
    read: () => (areSymbolsShown() ? SYMBOLS : TEXT),
    write(notation) {
      showSymbols(notation === SYMBOLS);
      redrawScreen();
    },
  });
}

function mountTablatureChoices() {
  mountChoice("tabsel", {
    read: () => getTablatureSettings().getChoice(),
    write(instrument) {
      getTablatureSettings().setChoice(instrument);
      showTablatureOnlyRow();
      redrawScreen();
    },
  });
  mountChoice("tbosel", {
    read: () => (getTablatureSettings().wantsTablatureOnly() ? YES : NO),
    write(answer) {
      getTablatureSettings().setTablatureOnly(answer === YES);
      redrawScreen();
    },
  });
  showTablatureOnlyRow();
}

/** « Tablature seule » n'a de sens que pour un instrument à cordes. */
function showTablatureOnlyRow() {
  document.getElementById("tborow").hidden = !getTablatureSettings().getStringInstrument();
}
