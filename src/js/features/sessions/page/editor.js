/** Fiche d'une session ou d'un concert : ajouter, modifier, supprimer. */
import { addOptions, openDialog, selectValue } from "../../../shared/dom.js";
import {
  confirmAction,
  describeError,
  getActiveTab,
  getLanguage,
  getMyId,
  isAdministrator,
  notify,
  openTab,
} from "../../../bridges/common.js";
import { isConcert as isConcertSession } from "../agenda/agenda-items.js";
import { hasPseudo, joinSession } from "../join.js";
import { COUNTRIES, FRANCE, getCountry, getDivision } from "../places.js";
import { listRanks, listWeekdays } from "../schedule.js";
import { agenda, closeSessions } from "../state.js";
import { createSession, deleteSession, updateSession } from "../store.js";
import { render } from "../templates.js";
import { watchAddress } from "./address-field.js";
import { buildSession, findProblem } from "./session-form.js";

const FREQUENCIES = [
  { value: "weekly", label: "Chaque semaine" },
  { value: "monthly", label: "Une fois par mois (ex. 1er jeudi)" },
  { value: "once", label: "Session ponctuelle (une date)" },
  { value: "other", label: "Autre (préciser dans les infos)" },
];
const FIRST_SESSION = { freq: "weekly", weekday: 4, nth: 1 };
/** Laisse la fenêtre s'afficher avant d'ouvrir le calendrier. */
const FOCUS_DELAY_MS = 80;

const TEXTS = {
  session: {
    new: "📍 Nouvelle session",
    edit: "📍 Modifier la session",
    name: "Nom de la session",
    nameExample: "ex. Session de Port-Louis",
    infoExample: "ex. Session ouverte à tous, niveau intermédiaire",
    add: "Ajouter la session",
  },
  concert: {
    new: "🎤 Annoncer un concert",
    edit: "🎤 Modifier le concert",
    name: "Titre (groupe, spectacle…)",
    nameExample: "ex. Poppy Seeds en concert",
    infoExample: "ex. Poppy Seeds (musique irlandaise) · entrée 8 € · réservation conseillée",
    add: "Annoncer le concert",
  },
};

/** `session` : à modifier ; sinon on en ajoute une. `needsNewDate` : pour la reprogrammer. */
export function openSessionEditor({ session, isConcert = false, needsNewDate = false }) {
  const isForConcert = session ? isConcertSession(session) : isConcert;
  const { dialog, ...refs } = render("session-editor").refs;
  const close = openDialog(dialog);
  refs.close.addEventListener("click", close);
  fillTexts(refs, TEXTS[isForConcert ? "concert" : "session"], Boolean(session));
  fillValues(refs, session || { ...FIRST_SESSION, departement: guessRegion() });
  if (isForConcert) refs.frequencyRow.remove();
  else refs.linkRow.remove();
  if (session || isForConcert) refs.repertoireRow.remove();
  if (needsNewDate || isForConcert) refs.frequency.value = "once";
  if (needsNewDate) askNewDate(refs.date);
  refs.frequency.addEventListener("change", () => showDateFields(refs));
  showDateFields(refs);
  const getPosition = watchAddress(refs, session, (region) => fillRegions(refs, region));

  refs.save.addEventListener("click", async () => {
    const changes = buildSession(readValues(refs), getPosition(), isForConcert);
    const problem = findProblem(changes, refs.country.value);
    if (problem) {
      notify(problem);
      return;
    }
    if (!(await hasPseudo())) return;
    refs.save.disabled = true;
    try {
      if (session) await saveChanges(session, changes);
      else await saveNew(changes, !isForConcert && refs.repertoire.checked);
    } catch (error) {
      refs.save.disabled = false;
      notify(describeError(error));
      return;
    }
    close();
    openTab(session ? getActiveTab() : "agd");
  });
  const canDelete = session && (session.created_by === getMyId() || isAdministrator());
  if (!canDelete) refs.delete.remove();
  refs.delete.addEventListener("click", () => remove(session, close));
}

/** Le pays et la région qu'on regardait dans l'agenda. */
function guessRegion() {
  const { country, region } = agenda;
  return region || (getDivision(country) ? "" : country);
}

function fillTexts(refs, texts, isEditing) {
  refs.title.textContent = isEditing ? texts.edit : texts.new;
  refs.nameLabel.textContent = texts.name;
  refs.name.placeholder = texts.nameExample;
  refs.info.placeholder = texts.infoExample;
  refs.save.textContent = isEditing ? "Enregistrer" : texts.add;
}

function fillValues(refs, session) {
  refs.name.value = session.name || "";
  refs.venue.value = session.lieu || "";
  refs.address.value = session.adresse || "";
  refs.town.value = session.ville || "";
  refs.date.value = session.date || "";
  refs.time.value = session.heure || "";
  refs.info.value = session.info || "";
  refs.link.value = session.link || "";
  addOptions(refs.frequency, FREQUENCIES);
  selectValue(refs.frequency, session.freq);
  addOptions(refs.rank, listRanks(getLanguage()));
  selectValue(refs.rank, session.nth || FIRST_SESSION.nth);
  const weekdays = listWeekdays(getLanguage());
  addOptions(
    refs.weekday,
    weekdays.map((label, value) => ({ value, label })),
  );
  selectValue(refs.weekday, session.weekday ?? FIRST_SESSION.weekday);
  addOptions(refs.country, COUNTRIES);
  selectValue(refs.country, getCountry(session.departement) || agenda.country || FRANCE);
  refs.country.addEventListener("change", () => fillRegions(refs, ""));
  fillRegions(refs, session.departement);
}

function fillRegions({ country, region, regionRow }, wanted) {
  const division = getDivision(country.value);
  regionRow.hidden = !division;
  region.replaceChildren();
  if (!division) return;
  addOptions(region, [{ value: "", label: division.choose }, ...division.regions]);
  selectValue(region, wanted);
}

function showDateFields({ frequency, weekdayRow, rank, dateRow }) {
  const isMonthly = frequency.value === "monthly";
  weekdayRow.hidden = !isMonthly && frequency.value !== "weekly";
  rank.hidden = !isMonthly;
  dateRow.hidden = frequency.value !== "once";
}

function askNewDate(date) {
  date.value = "";
  setTimeout(() => {
    date.scrollIntoView({ block: "center" });
    date.focus();
  }, FOCUS_DELAY_MS);
}

const VALUE_NAMES =
  "name venue address town country region frequency weekday rank date time info link".split(" ");

const readValues = (refs) =>
  Object.fromEntries(VALUE_NAMES.map((name) => [name, refs[name].value.trim()]));

async function saveChanges(session, changes) {
  await updateSession(session.id, changes);
  Object.assign(session, changes);
}

async function saveNew(session, hasRepertoire) {
  const created = await createSession({ ...session, rep: hasRepertoire });
  if (!created) return;
  if (hasRepertoire) await joinSession(created.id);
  agenda.session = created;
}

async function remove(session, close) {
  const question = `Supprimer la session « ${session.name} » (et son répertoire)`;
  if (!(await confirmAction(`${question} pour tout le monde ?`))) return;
  try {
    await deleteSession(session.id);
  } catch (error) {
    notify(describeError(error));
    return;
  }
  close();
  closeSessions();
  openTab("agd");
}
