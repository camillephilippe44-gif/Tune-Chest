/** Corriger ou supprimer un message que l'on a envoyé. */
import { confirmAction, describeError, notify } from "../../bridges/common.js";
import { getConversation } from "../../bridges/messages.js";
import { openActionSheet } from "../../bridges/songs.js";
import { deleteMessage, editMessage } from "./store.js";
import { getMaxLength } from "./topic-bar.js";
import { readTopic, writeTopic } from "./topics.js";

/**
 * `refs` : la zone où l'on écrit ; `onChange` : la conversation est à relire.
 * Rend `{ isEditing, openMenu, save, cancel }`.
 */
export function createMessageEditing(refs, onChange) {
  const { text, editBar, cancelEdit, send } = refs;
  /** Message corrigé, et ce qui était en train d'être écrit. */
  let edited = null;
  let draft = "";
  cancelEdit.addEventListener("click", cancel);
  showState();
  return { isEditing: () => Boolean(edited), openMenu, save, cancel };

  function openMenu(message) {
    openActionSheet("Mon message", [
      { label: "✏️ Modifier", action: () => start(message) },
      { label: "🗑 Supprimer", isDanger: true, action: () => remove(message) },
    ]);
  }

  function start(message) {
    if (!edited) draft = text.value;
    edited = message;
    showState();
    text.value = readTopic(message.body).text;
    text.focus();
    text.setSelectionRange(text.value.length, text.value.length);
  }

  function cancel() {
    if (!edited) return;
    edited = null;
    text.value = draft;
    showState();
  }

  /** Un message garde le morceau dont il parle. */
  async function save(written) {
    const { id, body } = edited;
    const changed = writeTopic(readTopic(body).topic, written);
    if (changed !== body) await editMessage(id, changed);
    cancel();
  }

  async function remove({ id }) {
    const question = "Supprimer ce message ? Il disparaîtra aussi chez la personne qui l’a reçu.";
    if (!(await confirmAction(question))) return;
    try {
      await deleteMessage(id);
      if (edited?.id === id) cancel();
      await onChange();
    } catch (error) {
      notify(describeError(error));
    }
  }

  function showState() {
    editBar.hidden = !edited;
    send.textContent = edited ? "Enregistrer" : "Envoyer";
    const topic = edited ? readTopic(edited.body).topic : getConversation()?.topic;
    text.maxLength = getMaxLength(topic);
  }
}
