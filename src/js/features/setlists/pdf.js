/** Setlist en PDF. Mise en page seulement ; l'écriture du fichier est dans pdf-writer.js. */
import { writeInstruments } from "../../shared/instruments/instruments.js";
import { NOTE } from "./items.js";
import { PdfPages } from "./pdf-writer.js";

const TITLE = { size: 17, bold: true };
const ITEM = { size: 12.5, bold: true };
const NUMBER = { size: 12.5, bold: false };
const EVENT = { size: 10.5, bold: false };
const PRESENTER = { size: 10.5, bold: false, blue: true };

/** La flèche de l'écran n'existe pas dans les polices du PDF. */
const CHAINED = "» Enchaîner";
const ON_INTRO = "Présentation sur l’intro";

const TEXT_INDENT = 34;
const NUMBER_GAP = 8;
const SPACE_AFTER_HEADER = 16;
const SPACE_BEFORE_NOTE = 8;
const SPACE_AFTER_ITEM = 11;
const SPACE_AFTER_TRANSITION = 4;

/** « » Enchaîner + Rémi / pense-bête », avant le titre. */
const describeTransition = ({ isChained, isOnIntro, speaker, txt }) =>
  [[isChained && CHAINED, speaker, isOnIntro && ON_INTRO].filter(Boolean).join(" + "), txt]
    .filter(Boolean)
    .join(" / ");

/** `lines` : éléments décrits par `describeItems`. Rend les octets du fichier. */
export function createSetlistPdf({ name, event, lines }) {
  const pages = new PdfPages();
  pages.writeParagraph(name, TITLE);
  if (event) pages.writeParagraph(event, EVENT);
  pages.skip(SPACE_AFTER_HEADER);

  for (const line of lines) {
    const transition = describeTransition(line);
    if (transition) {
      pages.writeParagraph(transition, PRESENTER, { indent: TEXT_INDENT });
      pages.skip(SPACE_AFTER_TRANSITION);
    }
    if (line.k === NOTE) {
      pages.skip(SPACE_BEFORE_NOTE);
      pages.writeParagraph(line.title, ITEM, { indent: TEXT_INDENT });
    } else {
      const label = { text: `${line.num}.`, font: NUMBER, gap: NUMBER_GAP };
      const instruments = line.musicians ? `   [${writeInstruments(line.musicians)}]` : "";
      pages.writeParagraph(line.title + instruments, ITEM, { indent: TEXT_INDENT, label });
    }
    pages.skip(SPACE_AFTER_ITEM);
  }
  return pages.toBytes();
}
