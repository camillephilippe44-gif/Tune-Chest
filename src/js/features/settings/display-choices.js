/** Réglages « Affichage », « Grilles et accords » et tablature. */
import {
  areSymbolsShown,
  isBassBelow,
  isMinusShown,
  showBassBelow,
  showMinus,
  showSymbols,
} from "../../shared/chord-notation.js";
import { isPumped, setPumped } from "../../shared/playback/settings.js";
import { areBarNumbersShown, showBarNumbers } from "../../shared/score-view/bar-numbers.js";
import { getTheme, setTheme } from "../../shared/theme.js";
import { toast } from "../../bridges/common.js";
import {
  getGridSettings,
  getTablatureSettings,
  getTuneView,
  redrawScreen,
  setTuneView,
} from "../../bridges/settings.js";
import { mountChoice } from "./choices.js";

const YES = "1";
const NO = "0";
const SYMBOLS = "symbols";
const TEXT = "text";
const LETTER = "letter";
const MINUS = "minus";
const ABOVE = "above";
const BELOW = "below";
const BLOCK = "block";
const PUMP = "pump";

export function mountDisplayChoices() {
  mountChoice("themesel", { read: getTheme, write: setTheme });
  mountChoice("abcvsel", {
    read: getTuneView,
    write(view, label) {
      setTuneView(view);
      toast("🎼 Affichage par défaut", label);
    },
  });
  mountChoice("barnbsel", {
    read: () => (areBarNumbersShown() ? YES : NO),
    write(answer) {
      showBarNumbers(answer === YES);
      redrawScreen();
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
  mountChoice("gdirsel", {
    read: () => getGridSettings().getDirection(),
    write(direction) {
      getGridSettings().setDirection(direction);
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
  mountChoice("chmsel", {
    read: () => (isMinusShown() ? MINUS : LETTER),
    write(sign) {
      showMinus(sign === MINUS);
      redrawScreen();
    },
  });
  mountChoice("chbsel", {
    read: () => (isBassBelow() ? BELOW : ABOVE),
    write(place) {
      showBassBelow(place === BELOW);
      redrawScreen();
    },
  });
  mountChoice("accsel", {
    read: () => (isPumped() ? PUMP : BLOCK),
    write(style, label) {
      setPumped(style === PUMP);
      toast("🎹 Accompagnement", label);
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
