/**
 * Pages du Live pour un programme de céilí. Une ligne : `{ isHeading, title }` pour un set, ou
 * `{ number, title, tag, detail, remark, color, createBody() }` pour un titre ; `name` est écrit en haut
 * de sa page, sinon `title`.
 */
import { setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import * as heads from "../../../services/my-heads.js";
import { render } from "../templates.js";
import { createEnd } from "./live-pages.js";

const getPageName = ({ name, title }) => name || title;

export function createProgramPages(lines) {
  const titles = lines.filter(({ isHeading }) => !isHeading);
  return {
    titles,
    createLines: () =>
      lines.map((line) => (line.isHeading ? createHeading(line) : createLine(line))),
    createTitle: (index) => createPage(titles[index], titles[index + 1]),
  };
}

function createPage(line, next) {
  const { page, content } = render("live-page").refs;
  const { content: holder, refs } = render("live-body");
  refs.body.append(...line.createBody());
  content.append(createName(line), holder);
  if (heads.isInHead(heads.ON_PAGE, heads.NEXT)) content.append(createEnd(next?.title));
  return page;
}

function createName(line) {
  const { content, refs } = render("live-title");
  setCssVariables(refs.heading, { "--item-color": line.color });
  refs.number.textContent = line.number;
  refs.title.textContent = getPageName(line);
  setTextOrRemove(refs.tag, line.tag);
  for (const unused of [refs.duration, refs.artist, refs.keys, refs.instruments]) unused.remove();
  fillRemark(refs.remark, line.remark);
  return content;
}

function createHeading({ title }) {
  const { refs } = render("live-heading");
  refs.title.textContent = title;
  refs.remark.remove();
  return refs.title.parentElement;
}

function createLine(line) {
  const { refs } = render("live-line");
  setCssVariables(refs.line, { "--item-color": line.color });
  refs.number.textContent = line.number;
  refs.title.textContent = line.title;
  setTextOrRemove(refs.tag, line.tag);
  setTextOrRemove(refs.detail, line.detail);
  for (const unused of [refs.duration, refs.instruments, refs.keys]) unused.remove();
  fillRemark(refs.remark, line.remark);
  return refs.line;
}

function fillRemark(holder, text) {
  if (!text) {
    holder.remove();
    return;
  }
  const { content, refs } = render("live-remark");
  refs.remark.textContent = text;
  holder.replaceWith(content);
}
