/** Infos facultatives d'un enregistrement : contexte, lieu, musiciens, notes. */
import { addOptions } from "../../../shared/dom.js";
import { getPlace, getPlaceName, listPlaces } from "../place-of.js";
import { listRecordingsSafely } from "../storage/recordings.js";
import { render } from "./templates.js";

const FIELDS = ["ctx", "where", "who", "note"];
const MAX_SUGGESTIONS = 60;

/** Rend `{ content, readInto(enregistrement) }`. */
export async function createDetailsForm(recording, { isOpen = false } = {}) {
  const musicians = await listKnownMusicians();
  const { content, refs } = render("details");
  addOptions(refs.sp, listPlaces(getPlace(recording)));
  refs.details.open = isOpen || FIELDS.some((name) => recording[name]);
  for (const name of FIELDS) refs[name].value = recording[name] || "";
  refs.sp.value = getPlace(recording);
  for (const name of musicians) refs.musicians.append(new Option("", name));

  function readInto(target) {
    for (const name of FIELDS) {
      const text = refs[name].value.trim();
      if (text) target[name] = text;
      else delete target[name];
    }
    // Écrit même vide : « non rangé » a été choisi.
    target.sp = refs.sp.value;
  }
  return { content, readInto };
}

/** Musiciens déjà écrits sur d'autres enregistrements, proposés pendant la frappe. */
async function listKnownMusicians() {
  const recordings = await listRecordingsSafely();
  const written = recordings.flatMap(({ who, links = [] }) => [who, ...links.map((l) => l.who)]);
  const names = written.flatMap((text) => String(text || "").split(/\s*[,;]\s*/));
  const known = names.map((name) => name.trim()).filter(Boolean);
  return [...new Set(known)].slice(0, MAX_SUGGESTIONS);
}

/** « Poppy · Répétition · 📍 Port-Louis · 🎻 Marie » ; vide si rien n'est écrit. */
export function describeDetails(recording) {
  const { sp: place, ctx: context, where, who } = recording;
  const labels = new Set([place && getPlaceName(place), getContextLabel(context)]);
  const parts = [...labels, where && `📍 ${where}`, who && `🎻 ${who}`];
  return parts.filter(Boolean).join(" · ");
}

/** « Session », « Répétition »… */
export function getContextLabel(context) {
  if (!context) return "";
  const options = [...render("details").refs.ctx.options];
  return options.find((option) => option.value === context)?.textContent.trim();
}
