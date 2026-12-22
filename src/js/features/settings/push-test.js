/** Explique le résultat d'un test de notification : calculs seulement. */

/** Compte rendu de la fonction serveur tc-push : `{ subs, sent, errors, gone }`. */
export function readReport(answer) {
  try {
    return JSON.parse(answer.content) || {};
  } catch {
    return {};
  }
}

/** `answer` : `{ status, content, error }`, ou rien si le serveur n'a pas répondu à temps. */
export function describeTestResult(answer) {
  if (!answer) {
    return "🧪 Le serveur n’a pas répondu en 12 s. L’appel est peut-être bloqué côté Supabase.";
  }
  if (answer.status !== 200) return describeServerError(answer);
  const { subs: deviceCount, sent = 0, errors = [] } = readReport(answer);
  const reasons = errors.join(" ; ");
  if (!deviceCount) {
    return (
      "🧪 Aucun appareil abonné pour ce compte. " +
      "Touche « Désactiver » puis « Activer » et réessaie."
    );
  }
  return sent ? describeSuccess(sent, deviceCount, reasons) : describeRefusal(deviceCount, reasons);
}

function describeServerError({ status, error, content }) {
  const advice = {
    401: " → désactive « Verify JWT » sur la fonction tc-push dans Supabase.",
    404: " → la fonction tc-push n’est pas déployée.",
  };
  const detail = error || content || "";
  return `🧪 Erreur ${status || ""} de la fonction tc-push : ${detail}${advice[status] || ""}`;
}

function describeSuccess(sent, deviceCount, reasons) {
  const refused = reasons ? ` Appareils refusés : ${reasons}` : "";
  return (
    `🧪 Notification envoyée à ${sent} appareil${sent > 1 ? "s" : ""} sur ${deviceCount}. ` +
    "Elle doit apparaître dans quelques secondes " +
    `(verrouille l’écran si tu ne la vois pas).${refused}`
  );
}

function describeRefusal(deviceCount, reasons) {
  const plural = deviceCount > 1 ? "s" : "";
  let advice = "";
  if (/403|BadJwt|Vapid/i.test(reasons)) {
    advice = " → les clés VAPID de la fonction ne correspondent pas à celles de l’appli.";
  } else if (/410|404/.test(reasons)) {
    advice = " → abonnement périmé, touche « Désactiver » puis « Activer ».";
  }
  return (
    `🧪 ${deviceCount} appareil${plural} trouvé${plural}, ` +
    `mais Apple a refusé l’envoi : ${reasons || "raison inconnue"}${advice}`
  );
}

/** Le serveur n'a même pas pu lancer le test. `explanation` : l'erreur, en clair. */
export function describeTestFailure({ message = "" }, explanation) {
  return /tc_push_test|404|PGRST202/.test(message)
    ? "🧪 Le test de notification n’existe pas sur le serveur (fonction tc_push_test)."
    : `Test impossible : ${explanation}`;
}
