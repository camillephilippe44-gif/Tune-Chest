/** Bloc « Notifications sur cet appareil » de la fenêtre du compte. */
import { describeError, notify, requestServer, toast } from "../../bridges/common.js";
import {
  disablePush,
  enablePush,
  getPushSupport,
  isPushAllowed,
  isPushOn,
  NEEDS_INSTALLATION,
  registerDevice,
} from "./push.js";
import { describeTestFailure, describeTestResult, readReport } from "./push-test.js";
import { render } from "./templates.js";

const RESULT_CHECKS = 12;
const RESULT_CHECK_DELAY_MS = 1000;

export async function drawPushPanel(container) {
  const isOn = await isPushOn();
  const { content, refs } = render("push");
  const needsInstallation = getPushSupport() === NEEDS_INSTALLATION;
  (needsInstallation ? refs.explanation : refs.installFirst).remove();
  refs.state.textContent = isOn ? "· activées" : "";
  refs.toggle.textContent = isOn ? "Désactiver" : "Activer";
  refs.toggle.classList.toggle("p", !isOn);
  refs.toggle.addEventListener("click", async () => {
    refs.toggle.disabled = true;
    try {
      await (isOn ? turnOff() : turnOn());
    } catch (error) {
      notify(describeError(error));
    }
    drawPushPanel(container);
  });
  if (isOn) refs.test.addEventListener("click", () => runTest(refs));
  else refs.testBlock.remove();
  container.replaceChildren(content);
}

async function turnOn() {
  await enablePush();
  toast("🔔 Notifications activées", "Tu seras prévenu des messages, partages et invitations");
}

async function turnOff() {
  await disablePush();
  toast("🔕 Notifications désactivées", "");
}

async function runTest({ test, testResult }) {
  const label = test.textContent;
  test.disabled = true;
  test.textContent = "⏳ Test en cours…";
  testResult.hidden = true;
  testResult.textContent = await sendTest();
  testResult.hidden = false;
  test.textContent = label;
  test.disabled = false;
}

/** Envoie une vraie notification à la personne. Rend l'explication à afficher. */
async function sendTest() {
  if (!isPushAllowed()) {
    return "🧪 Les notifications ne sont pas autorisées sur cet appareil : touche « Activer ».";
  }
  try {
    await registerDevice();
  } catch (error) {
    return `🧪 L’appareil n’a pas pu être enregistré pour ce compte : ${describeError(error)}`;
  }
  try {
    const answer = await waitForAnswer(await callServer("/rest/v1/rpc/tc_push_test", {}));
    await forgetExpiredDevices(answer);
    return describeTestResult(answer);
  } catch (error) {
    return describeTestFailure(error, describeError(error));
  }
}

/** Le serveur envoie la notification à part : on lui redemande le résultat chaque seconde. */
async function waitForAnswer(requestId) {
  for (let check = 0; check < RESULT_CHECKS; check++) {
    await new Promise((resolve) => setTimeout(resolve, RESULT_CHECK_DELAY_MS));
    const answer = await callServer("/rest/v1/rpc/tc_push_test_result", { rid: requestId }).catch(
      () => null,
    );
    if (answer) return answer;
  }
  return null;
}

async function forgetExpiredDevices(answer) {
  const { gone } = readReport(answer);
  if (!gone?.length) return;
  await callServer("/rest/v1/rpc/tc_push_gone", { eps: gone }).catch(() => {});
}

const callServer = (path, parameters) =>
  requestServer(path, { method: "POST", body: JSON.stringify(parameters) });
