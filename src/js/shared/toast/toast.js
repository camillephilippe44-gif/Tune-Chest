/** Petits messages qui s'effacent seuls : au milieu de l'écran, ou sur une ligne en haut. */
import { loadTemplates } from "../dom.js";
import template from "./toast.html";

const TOAST_DURATION_MS = 2400;
const NOTICE_DURATION_MS = 4000;
const SUCCESS = { icon: "✓", className: "show" };
const WARNING = { icon: "ℹ", className: "show warn" };

const render = loadTemplates(template);
let toastTimer = null;
let noticeTimer = null;

export const showSuccess = (message, detail) => showToast(message, detail, SUCCESS);
export const showWarning = (message, detail) => showToast(message, detail, WARNING);

/** Le cadre reste dans la page : il apparaît et disparaît en douceur. */
function showToast(message, detail, { icon, className }) {
  const box = document.getElementById("toast") || createBox();
  const title = document.createElement("b");
  title.textContent = message;
  box.querySelector(".ti").textContent = icon;
  box.lastElementChild.replaceChildren(title, ...(detail ? [createDetail(detail)] : []));
  box.className = className;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    box.className = "";
  }, TOAST_DURATION_MS);
}

function createBox() {
  document.body.append(render("toast").content);
  return document.getElementById("toast");
}

function createDetail(text) {
  const detail = document.createElement("small");
  detail.textContent = text;
  return detail;
}

/** Ligne d'information en haut de l'écran. */
export function showNotice(message) {
  const line = document.getElementById("msg");
  line.textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    line.textContent = "";
  }, NOTICE_DURATION_MS);
}
