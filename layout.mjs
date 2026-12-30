import { heading } from "./tailor.mjs";
const bullet = /^[•▪●‣*–-]\s*/;
const summary =
  /^(?:professional |career |personal |executive )?(summary|profile|objective|about me)\s*:?$/i;
export const signature = (t) =>
  t.normalize("NFKC").replace(/[\s\u200b\ufeff\u00ad]/gu, "");
// Reflow wrapped text, without summarizing or removing words.
export function flow(text) {
  const out = [];
  let inSummary = false;
  for (const raw of text.split("\n")) {
    const t = raw.trim(),
      prev = out.at(-1) || "";
    if (heading.test(t)) inSummary = summary.test(t);
    const wrap =
      prev &&
      !heading.test(prev) &&
      t &&
      !heading.test(t) &&
      !bullet.test(t) &&
      !/^.{1,30}:\s/.test(t) &&
      (inSummary ||
        (bullet.test(prev) &&
          !/[.!?]$/.test(prev) &&
          (/^[a-z]/.test(t) ||
            /\b(and|for|using|with|to|the|in|of|on|by|a|an|from|through|via|at)$/i.test(
              prev,
            ))));
    if (wrap) out[out.length - 1] += " " + t;
    else if (t || prev) out.push(t);
  }
  return out;
}
export const styles = [
  [10.8, 1.38, 42, 9, 2, 5],
  [10.5, 1.3, 36, 7, 1.6, 3],
  [10, 1.25, 34, 6, 1, 2],
  [9.8, 1.21, 31, 5, 0.7, 1],
  [9.5, 1.18, 28, 4, 0.4, 0],
  [9.25, 1.16, 26, 3, 0.2, 0],
];
export function compose(blocks, style) {
  const [body, spacing, margin, gap, after, blank] = style;
  const width = 595.28 - margin * 2,
    limit = 841.89 - margin * 2;
  let y = 0;
  const drawn = [],
    long = [];
  for (const { line, title, head, font } of blocks) {
    if (!line) {
      y += blank;
      continue;
    }
    const size = title ? body + 7 : head ? body + 1 : body;
    const step = size * spacing,
      indent = bullet.test(line) ? 10 : 0;
    const rows = [];
    let current = "";
    const fits = (t) =>
      font.widthOfTextAtSize(t, size) <= width - (rows.length ? indent : 0);
    for (const token of line.split(/\s+/)) {
      if (current && !fits(current + " " + token)) {
        rows.push(current);
        current = "";
      }
      if (fits(token)) current += (current ? " " : "") + token;
      else
        for (const char of token) {
          if (!fits(current + char)) {
            rows.push(current);
            current = "";
          }
          current += char;
        }
    }
    if (current) rows.push(current);
    if (rows.length > 2 && bullet.test(line)) long.push(line);
    if (head) y += gap;
    for (const [k, row] of rows.entries()) {
      drawn.push({
        x: margin + (k ? indent : 0),
        offset: y,
        step,
        row,
        font,
        size,
        head,
        rule: head && k === rows.length - 1,
        keep: head
          ? step + body * spacing + 4
          : k === 0 && rows.length <= 4
            ? rows.length * step
            : step,
      });
      y += step;
    }
    y += head ? gap / 2 + 1 : title ? 3 : after;
  }
  const height = drawn.length ? drawn.at(-1).offset + drawn.at(-1).step : 0;
  return {
    drawn,
    long,
    body,
    margin,
    limit,
    height,
    overflow: Math.max(0, Math.ceil((height - limit) / (body * spacing))),
  };
}
