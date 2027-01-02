/**
 * « Page interactive » du menu « 📤 Exporter » : une page web à garder ou à envoyer, qui s'ouvre sans
 * l'appli.
 */
import { describeGridCheck } from "../model/grid-check.js";
import { notify } from "../../../bridges/common.js";
import { listAccompaniment } from "../../../shared/playback/player.js";
import { countItemBars, describeItem, describeTimes, getTourBars } from "../model/items.js";
import { render } from "../templates.js";
import style from "./ceilidh.page.css";
import script from "./ceilidh.page.js";

/** La même que celle de l'appli (src/index.html). */
const SCORE_LIBRARY = "https://cdnjs.cloudflare.com/ajax/libs/abcjs/6.2.3/abcjs-basic-min.js";
const NOT_IN_FILE_NAMES = /[^\p{L}\p{N} ._-]/gu;
const DOWNLOAD_DELAY_MS = 4000;

export async function exportProgram(program) {
  const name = `${program.name.replace(NOT_IN_FILE_NAMES, "").trim() || "Programme Céilí"}.html`;
  const file = new File([createPage(program)], name, { type: "text/html" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if (error.name === "AbortError") return;
      console.warn("Partage refusé", error);
    }
  }
  download(file);
  notify(`Page exportée : ${name}`);
}

export function describeProgram({ name, sets }) {
  return {
    name,
    sets: sets.map((set) => ({
      name: set.name,
      figures: set.figs.map(({ r: rhythm, bars, items }) => ({
        rhythm,
        bars,
        tunes: items.flatMap(describeTune),
      })),
    })),
  };
}
function describeTune(item) {
  const tune = describeItem(item);
  if (!tune) return [];
  const { title, key, abc = "" } = tune;
  const details = [
    key,
    getTourBars(item) && `${getTourBars(item)} mes. ${describeTimes(item)}`,
    item.b && `${countItemBars(item)} mesures en tout`,
    item.n,
    describeGridCheck(item),
  ];
  return {
    title,
    details: details.filter(Boolean).join(", "),
    abc,
    chords: abc ? listChords(abc) : [],
  };
}
function listChords(abc) {
  try {
    return listAccompaniment(abc);
  } catch (error) {
    console.warn("Accompagnement impossible", error);
    return [];
  }
}

function createPage(program) {
  const page = document.implementation.createHTMLDocument(program.name);
  page.documentElement.lang = "fr";
  const { content, refs } = render("exported-page");
  refs.title.textContent = program.name;
  const add = (parent, name, properties) =>
    parent.append(Object.assign(page.createElement(name), properties));

  const charset = page.createElement("meta");
  charset.setAttribute("charset", "utf-8");
  page.head.prepend(charset);
  add(page.head, "meta", { name: "viewport", content: "width=device-width, initial-scale=1" });
  add(page.head, "style", { textContent: style });
  page.body.append(content);
  // « < » écrit autrement : un titre de morceau ne peut pas fermer la balise.
  const data = JSON.stringify(describeProgram(program)).replace(/</g, "\\u003c");
  add(page.body, "script", { type: "application/json", id: "data", textContent: data });
  add(page.body, "script", { src: SCORE_LIBRARY });
  add(page.body, "script", { type: "module", textContent: script });
  return `<!DOCTYPE html>${page.documentElement.outerHTML}`;
}

function download(file) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), DOWNLOAD_DELAY_MS);
}
