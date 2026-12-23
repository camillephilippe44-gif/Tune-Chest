/** Sous un enregistrement : ses morceaux, et où en est la reconnaissance. */
import { formatDuration } from "../format.js";
import { DONE, getScan, PAUSED, RUNNING } from "../recognition/scan-store.js";
import { isScanning, onScanChange } from "../recognition/scan.js";
import { countRecognized } from "../recognition/segments.js";
import { render } from "./templates.js";

const formatPercent = (part) => `${Math.round((part || 0) * 100)} %`;
const plural = (count, ending = "s") => (count > 1 ? ending : "");

/** Pourcentages affichés, par enregistrement. */
const shownPercents = new Map();

export function watchScans(redraw) {
  onScanChange({
    progress: (id, part) => {
      const element = shownPercents.get(id);
      if (element) element.textContent = formatPercent(part);
    },
    end: redraw,
  });
}

/** `actions` : `{ scan, link, review }`. */
export function createRecognitionRow({ id, links = [] }, actions) {
  const scan = getScan(id);
  if (isScanning(id)) {
    const { content, refs } = render("scan-running");
    refs.percent.textContent = formatPercent(scan?.p);
    shownPercents.set(id, refs.percent);
    return content;
  }
  const { content, refs } = render(chooseTemplate(scan, links));
  if (refs.percent) refs.percent.textContent = formatPercent(scan.p);
  if (scan?.st === DONE && !scan.ok) refs.review.textContent = describeTracks(scan.items || []);
  for (const [name, action] of Object.entries(actions)) {
    refs[name]?.addEventListener("click", action);
  }
  return content;
}

function chooseTemplate(scan, links) {
  if (scan?.st === DONE && !scan.ok) return "scan-done";
  if (scan?.st === PAUSED || scan?.st === RUNNING) return "scan-paused";
  return links.length || scan?.ok ? "scan-reviewed" : "scan-none";
}

function describeTracks(tracks) {
  const count = countRecognized(tracks);
  if (!count) return "✨ Voir les pistes détectées";
  return `✨ ${count} morceau${plural(count, "x")} reconnu${plural(count)} · vérifier`;
}

/** Un bouton par morceau, qui lance la lecture à son début : `listen(seconde)`. */
export function createLinkedTunes(links, listen) {
  return links.map(({ a: start, title, who }) => {
    const { refs } = render("linked-tune");
    refs.time.textContent = formatDuration(start);
    refs.title.textContent = title;
    if (who) refs.who.textContent = `· ${who}`;
    else refs.who.remove();
    refs.open.addEventListener("click", () => listen(start));
    return refs.open;
  });
}
