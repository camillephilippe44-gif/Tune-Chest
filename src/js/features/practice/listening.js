/** Enregistrements d'un titre : le lecteur du bas s'ouvre tout prêt, sans jouer. */
import {
  closeBottomPlayer,
  findKnownAttachment,
  openLink,
  openRecording,
} from "../../bridges/practice.js";
import { AUDIO, describeLink, EXTERNAL, YOUTUBE } from "../../shared/links.js";
import { chooseRecording, getChosenRecording } from "../../services/my-practice.js";

const ON_DEVICE = "file";

/** Un lecteur de site (SoundCloud…) prend de la place : il ne s'ouvre qu'au toucher. */
function describeSource({ u: url, n: name }, title) {
  const link = describeLink(url);
  if (!link || link.kind === EXTERNAL || link.site === YOUTUBE) return null;
  return {
    id: url,
    name: name || link.site,
    isLight: link.kind === AUDIO || Boolean(link.direct),
    open: (isPaused) => openLink(url, title, { isPaused }),
  };
}

/** `[{ id, name, isLight, open(isPaused) }]` : liens lus dans l'appli, puis fichier joint. */
export async function listSources({ links, attachments }, title) {
  const sources = links.map((link) => describeSource(link, title)).filter(Boolean);
  const recording = attachments && (await findKnownAttachment(attachments));
  if (!recording) return sources;
  const open = (isPaused) => openRecording(recording, !isPaused);
  return [...sources, { id: ON_DEVICE, name: recording.name, isLight: true, open }];
}

/** Liens qui s'ouvrent ailleurs : YouTube, Apple Music… */
export const listOutsideLinks = ({ links }) =>
  links.filter(({ u: url }) => {
    const { kind, site } = describeLink(url) || {};
    return kind === EXTERNAL || site === YOUTUBE;
  });

export const pickSource = (key, sources) =>
  sources.find(({ id }) => id === getChosenRecording(key)) || sources[0];

export function changeSource(key, id) {
  chooseRecording(key, id);
}

/** Remplace le lecteur du titre d'avant ; `isStillWanted` : on n'a pas encore changé de titre. */
export async function prepareListening({ key, name }, material, isStillWanted) {
  const source = pickSource(key, await listSources(material, name));
  if (!isStillWanted()) return;
  closeBottomPlayer();
  if (source?.isLight) source.open(true);
}
