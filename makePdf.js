import { inspectText } from "./cleanup.mjs";
import { compose, flow, signature, styles } from "./layout.mjs";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import regular from "./fonts/DejaVuSans.ttf";
import bold from "./fonts/DejaVuSans-Bold.ttf";
import { heading } from "./tailor.mjs";

export async function makePdf(text, job, selected, single = true) {
  const issue = inspectText(text).issues.find((x) => x.raw === x.fix);
  if (issue)
    throw Error(
      "Replace " +
        issue.code +
        " on draft line " +
        issue.line +
        " in Edit resume. Check the original before replacing any text.",
    );
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle("Resume");
  const clean = text
    .normalize("NFC")
    .replace(/\t/g, " ")
    .replace(/[\u200b\ufeff\u00ad]/g, "")
    .replace(/\u00a0/g, " ");
  let normal = await doc.embedFont(StandardFonts.Helvetica),
    heavy = await doc.embedFont(StandardFonts.HelveticaBold);
  const latin = new Set(normal.getCharacterSet());
  if ([...clean].some((c) => c !== "\n" && !latin.has(c.codePointAt(0)))) {
    [normal, heavy] = await Promise.all(
      [regular, bold].map((data) =>
        doc.embedFont(data, {
          subset: true,
          features: { liga: false, clig: false },
        }),
      ),
    );
  }
  const glyphs = new Set(heavy.getCharacterSet()),
    supported = new Set(normal.getCharacterSet().filter((c) => glyphs.has(c)));
  const missing = [
    ...new Set(
      [...clean].filter((x) => x !== "\n" && !supported.has(x.codePointAt(0))),
    ),
  ];
  if (missing.length)
    throw Error(
      "Replace unsupported characters before exporting: " +
        missing.slice(0, 6).join(" "),
    );
  const navy = rgb(0.08, 0.14, 0.24),
    blue = rgb(0.08, 0.26, 0.46);
  const logical = flow(clean.trim());
  const blocks = logical.map((line, index) => {
    const head = heading.test(line),
      title = index === 0 && !head && line.length <= 55 && !line.includes("@");
    const emphasis =
      selected?.trim() && line.includes(selected.trim()) && line.length < 200;
    const project =
      /^.{1,85}$/.test(line) &&
      /^(tech(?: stack)?|technologies|tools used)\s*:/i.test(
        logical[index + 1] || "",
      );
    const font = head || title || emphasis || project ? heavy : normal;
    return { line, head, title, font };
  });
  let layout;
  for (const style of styles) {
    layout = compose(blocks, style);
    if (!single || !layout.overflow) break;
  }
  const { drawn, margin, body, overflow } = layout;
  if (
    !drawn.length ||
    signature(drawn.map((x) => x.row).join("")) !== signature(text)
  )
    throw Error("Incomplete layout");
  const add = () => doc.addPage([595.28, 841.89]);
  let page = add(),
    start = 0;
  for (const line of drawn) {
    const { x, row, offset, font, size, rule, head, keep } = line;
    if (
      offset - start + keep > layout.limit &&
      offset > start &&
      (overflow || !single)
    ) {
      page = add();
      start = offset;
    }
    const y = 841.89 - margin - (offset - start);
    page.drawText(row, {
      x,
      y: y - size,
      size,
      font,
      color: head ? blue : navy,
    });
    if (rule)
      page.drawLine({
        start: { x: margin, y: y - size - 1.6 },
        end: { x: 595.28 - margin, y: y - size - 1.6 },
        thickness: 0.5,
        color: rgb(0.68, 0.76, 0.84),
      });
  }
  return {
    bytes: await doc.save(),
    pages: doc.getPageCount(),
    long: layout.long,
    body,
    overflow: single ? overflow : 0,
  };
}
