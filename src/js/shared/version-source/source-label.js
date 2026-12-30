/** Une ligne qui dit d'où vient une version, pour le catalogue et celui des autres musiciens. */
import { loadTemplates } from "../dom.js";
import template from "./source-label.html";
import { cleanSource, describeSource } from "./version-source.js";

const render = loadTemplates(template);

/** Rend `null` si la source est absente ou illisible. */
export function createSourceLabel(raw, channel) {
  const source = cleanSource(raw);
  if (!source) return null;
  const { icon, name, isOwn, track, detail } = describeSource(source, channel);
  const { label, ...refs } = render("source-label").refs;
  refs.icon.textContent = icon;
  refs.name.textContent = name;
  if (!isOwn) refs.own.remove();
  if (track) refs.track.textContent = `Piste ${track}`;
  else refs.trackBox.remove();
  if (detail) refs.detail.textContent = detail;
  else refs.detailBox.remove();
  return label;
}
