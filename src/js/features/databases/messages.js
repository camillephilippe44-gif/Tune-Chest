import { render } from "./templates.js";

/** Les morceaux de phrase restent séparés : chacun est traduit à part. */
export function createMessage(...texts) {
  const { message } = render("message").refs;
  message.append(...texts);
  return message;
}

/** « morceau » → « morceaux », « disque » → « disques ». */
export function plural(word, count) {
  if (count <= 1) return word;
  return word.endsWith("eau") ? `${word}x` : `${word}s`;
}
