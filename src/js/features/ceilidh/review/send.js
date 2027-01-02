/** Messages du parcours d'un programme : aux musiciens, ou à celui qui l'a créé. */
import { getMusicianFirstName, loadNamesOfPseudos } from "../../../bridges/band-names.js";
import { displayTitle, getMyId, notify, saveData } from "../../../bridges/common.js";
import { sendMessageToFriend } from "../../../bridges/messages.js";
import { reloadMembers } from "../../../bridges/musicians.js";
import { getMyPseudo } from "../../../bridges/sharing.js";
import { listGridChecks } from "../model/grid-check.js";
import { countAnswers, getNews, markTold } from "../model/review.js";

const WHERE = "Dans ReelMate Band : Setlists → 💃 Céilí";

/** Les autres musiciens du programme : `[{ user_id, pseudo, role, status, name }]`. */
export async function loadMusicians(program) {
  const members = (await reloadMembers(program)) || [];
  const others = members.filter(({ user_id: userId }) => userId !== getMyId());
  await loadNamesOfPseudos(others.map(({ pseudo }) => pseudo)).catch(() => false);
  return others.map((member) => ({ ...member, name: getMusicianFirstName(member.pseudo) }));
}

export const isWaitingInvitation = ({ status }) => status === "invited";

export const writeRequest = (program) =>
  `💃 « ${program.name} » : le programme est prêt. Dis-moi quels morceaux tu connais, et propose-en ` +
  `d’autres si besoin. ${WHERE}, ouvre le programme, puis « 🎧 Je connais ? ».` +
  writeGridChecks(program);
/** Les accompagnateurs savent par quoi commencer. */
function writeGridChecks(program) {
  const titles = listGridChecks(program).map(({ tune }) => displayTitle(tune.title));
  return titles.length ? ` 🎸 Grilles à vérifier : ${titles.join(", ")}.` : "";
}
export const writeValidation = ({ name }) =>
  `✅ « ${name} » : le programme est validé. ${WHERE} pour le réviser.`;

/** Rend les prénoms, selon que le message est parti ou non. */
export async function sendToMusicians(program, text) {
  const musicians = (await loadMusicians(program)).filter((one) => !isWaitingInvitation(one));
  const results = await Promise.all(
    musicians.map(({ user_id: userId }) => sendMessageToFriend(userId, text)),
  );
  return {
    reached: musicians.filter((_, index) => results[index]).map(({ name }) => name),
    missed: musicians.filter((_, index) => !results[index]).map(({ name }) => name),
  };
}

/** Le serveur ne laisse s'écrire que les amis ; les autres voient la demande dans le programme. */
export function announceSending({ reached, missed }) {
  const parts = [
    reached.length && `Message envoyé : ${reached.join(", ")}.`,
    missed.length && `Sans message, à voir dans le programme : ${missed.join(", ")}.`,
  ];
  notify(parts.filter(Boolean).join(" ") || "Personne n’a encore rejoint ce programme.");
}

/** Une fois tout répondu, le créateur est prévenu tout seul ; ensuite, seulement sur demande. */
export async function reportWhenDone(program, redraw) {
  const news = getNews(program, getMyPseudo());
  if (news === "first") await tellCreator(program);
  if (news) redraw();
}

export async function tellCreator(program) {
  const pseudo = getMyPseudo();
  const answers = countAnswers(program, pseudo);
  markTold(program, pseudo);
  saveData();
  const musicians = await loadMusicians(program).catch(() => []);
  const creator = musicians.find(({ role }) => role === "owner");
  const isReached =
    creator && (await sendMessageToFriend(creator.user_id, write(program, answers)));
  notify(
    isReached
      ? `Tes réponses sont envoyées à ${creator.name}.`
      : "Tes réponses sont enregistrées dans le programme.",
  );
}

function write({ name }, { known, learning, unknown, proposals }) {
  const titles = unknown.map(({ tune }) => displayTitle(tune.title)).join(", ");
  return [
    `💃 « ${name} », mes réponses : connus ${known}`,
    learning && `à apprendre ${learning}`,
    titles && `pas connus : ${titles}`,
    proposals && `remplacements proposés : ${proposals}`,
  ]
    .filter(Boolean)
    .join(" · ");
}
