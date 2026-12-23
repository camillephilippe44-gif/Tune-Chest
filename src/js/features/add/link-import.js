/** Importe d'un coup les morceaux d'une liste de liens thesession.org. */
import { setTextOrRemove } from "../../shared/dom.js";
import {
  getTunes,
  normalizeTitle,
  refreshNavigation,
  saveData,
  toast,
} from "../../shared/legacy.js";
import { downloadTheSession, loadTuneDatabases, parseAbc } from "../../shared/legacy-search.js";
import { getSheetCsvUrl, parseTuneLinks } from "./links.js";
import { render } from "./templates.js";
import { THE_SESSION } from "./thesession-tunes.js";
import { addOrComplete, complete, findWaitingTune } from "../../shared/catalog-tunes.js";

const MAX_LISTED = { known: 12, missing: 15 };

class ImportError extends Error {}

export function mountLinkImport(refs) {
  const say = (text) => {
    refs.linksReport.textContent = text;
  };
  refs.importLinks.addEventListener("click", async () => {
    try {
      const report = await importLinks(refs.links.value, refs.linksToLearn.checked, say);
      refs.linksReport.replaceChildren(createReport(report));
      if (report.added) toast("📥 Import terminé", `${report.added} morceaux ajoutés`);
    } catch (error) {
      if (!(error instanceof ImportError)) throw error;
      say(error.message);
    }
  });
}

async function importLinks(text, isToLearn, say) {
  const links = parseTuneLinks(await withSheetContent(text, say));
  if (!links.length) throw new ImportError("Aucun lien thesession.org/tunes/… trouvé.");
  say(`Recherche de ${links.length} morceaux dans la base The Session…`);
  const records = await loadTheSessionRecords(say);

  const report = { added: 0, known: [], missing: [] };
  for (const link of links) importTune(link, records.get(link.tuneId), isToLearn, report);
  saveData();
  refreshNavigation();
  return report;
}

/** Ajoute au texte le contenu du tableau Google Sheets, si le texte en cite un. */
async function withSheetContent(text, say) {
  const url = getSheetCsvUrl(text);
  if (!url) return text;
  say("Lecture du tableau Google Sheets…");
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return `${text}\n${await response.text()}`;
  } catch {
    throw new ImportError(
      "⚠ Impossible de lire ce tableau directement (il doit être partagé " +
        "« tous les utilisateurs disposant du lien »). Sinon, sélectionne la colonne des liens " +
        "dans le tableur, copie-la et colle-la ici.",
    );
  }
}

/** Base The Session, rangée par numéro de morceau. Téléchargée si elle manque. */
async function loadTheSessionRecords(say) {
  let records = await listTheSessionRecords();
  if (!records.length) {
    say("Téléchargement de la base The Session (une seule fois)…");
    try {
      await downloadTheSession();
      records = await listTheSessionRecords();
    } catch {
      throw new ImportError(
        "⚠ La base The Session n’est pas disponible : réessaie avec une connexion internet.",
      );
    }
  }
  return new Map(records.map((record) => [String(record.tid), record]));
}

const listTheSessionRecords = async () =>
  (await loadTuneDatabases()).filter((record) => record.src === THE_SESSION);

function importTune({ tuneId, settingId }, record, isToLearn, report) {
  if (record && getTunes().some((tune) => String(tune.tsid) === tuneId)) {
    report.known.push(record.title);
    return;
  }
  const version = record?.alts?.find((other) => settingId && other.sid === settingId);
  const [tune] = record ? parseAbc((version ?? record).abc) : [];
  if (!tune) {
    report.missing.push(tuneId);
    return;
  }
  Object.assign(tune, { src: THE_SESSION, tsid: record.tid });

  const sameTitle = findWaitingTune(tune) ? null : findUnlinkedTune(tune.title);
  if (sameTitle) {
    report.known.push(tune.title);
    if (!sameTitle.abc) complete(sameTitle, { ...tune, rhythm: "?", src: sameTitle.src });
    return;
  }
  addOrComplete(tune, { isToLearn });
  report.added += 1;
}

/** Morceau du même titre qui ne vient pas de The Session. */
const findUnlinkedTune = (title) =>
  getTunes().find((tune) => normalizeTitle(tune.title) === normalizeTitle(title) && !tune.tsid);

function createReport({ added, known, missing }) {
  const { content, refs } = render("links-report");
  const plural = added > 1;
  refs.count.textContent = added;
  refs.added.textContent = ` morceau${plural ? "x" : ""} importé${plural ? "s" : ""}.`;
  setTextOrRemove(refs.known, known.length && describeKnown(known));
  setTextOrRemove(refs.missing, missing.length && describeMissing(missing));
  return content;
}

const describeKnown = (titles) =>
  `↩ ${titles.length} déjà dans ta collection : ${shorten(titles, MAX_LISTED.known)}`;

const describeMissing = (ids) =>
  `⚠ ${ids.length} introuvable${ids.length > 1 ? "s" : ""} dans la base ` +
  `(n° ${shorten(ids, MAX_LISTED.missing)}).`;

const shorten = (list, max) => list.slice(0, max).join(", ") + (list.length > max ? "…" : "");
