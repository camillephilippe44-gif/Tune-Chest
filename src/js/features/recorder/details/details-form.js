/** Infos facultatives d'un enregistrement : contexte, lieu, musiciens, notes. */
import { listRecordingsSafely } from "../storage/recordings.js";
import { render } from "./templates.js";

const FIELDS = ["ctx", "where", "who", "note"];
const MAX_SUGGESTIONS = 60;

/** Rend `{ content, readInto(enregistrement) }`. */
export async function createDetailsForm(recording, { isOpen = false } = {}) {
  const musicians = await listKnownMusicians();
  const { content, refs } = render("details");
  refs.details.open = isOpen || FIELDS.some((name) => recording[name]);
  for (const name of FIELDS) refs[name].value = recording[name] || "";
  for (const name of musicians) refs.musicians.append(new Option("", name));

  function readInto(target) {
    for (const name of FIELDS) {
      const text = refs[name].value.trim();
      if (text) target[name] = text;
      else delete target[name];
    }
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

/** « Session · 📍 Port-Louis · 🎻 Marie » ; vide si rien n'est écrit. */
export function describeDetails({ ctx: context, where, who }) {
  const parts = [getContextLabel(context), where && `📍 ${where}`, who && `🎻 ${who}`];
  return parts.filter(Boolean).join(" · ");
}

/** « Session », « Répétition »… */
export function getContextLabel(context) {
  if (!context) return "";
  const options = [...render("details").refs.ctx.options];
  return options.find((option) => option.value === context)?.textContent.trim();
}
