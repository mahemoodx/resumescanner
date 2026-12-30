import React, { useState } from "react";
import { Download } from "lucide-react";
import { PDFDocument, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import regular from "./fonts/DejaVuSans.ttf";
import bold from "./fonts/DejaVuSans-Bold.ttf";

// Read the same analysis cards in both the results view and the draft editor.
function collect() {
  const blocks = [];
  const add = (text, type = "body") => {
    if (text.trim())
      blocks.push({ text: text.trim().replace(/\s+/g, " "), type });
  };
  for (const card of document.querySelectorAll(".auditPage > .auditCard")) {
    add(card.querySelector("h2").firstChild.textContent, "section");
    for (const el of card.querySelectorAll(
      "h3,p,li,tr,.field10,.tone11,.quote11,.loc11,.suggest10 > b",
    )) {
      if (el.closest(".checks14")) continue;
      if (el.matches("tr")) {
        add(
          Array.from(el.cells, (c) =>
            Array.from(c.childNodes, (x) =>
              x.nodeName === "DETAILS" ? "" : x.textContent.trim(),
            )
              .filter(Boolean)
              .join(" "),
          ).join("   |   "),
          el.querySelector("th") ? "label" : "body",
        );
      } else if (el.matches("h3,.field10,.tone11")) {
        add(
          Array.from(el.childNodes, (x) => x.textContent.trim())
            .filter(Boolean)
            .join("  ·  "),
          el.matches("h3") ? "label" : "body",
        );
      } else
        add(
          (el.matches("li") ? "• " : "") + el.textContent,
          el.matches("b,.loc11") ? "label" : "body",
        );
    }
    if (card.matches(".lead10")) {
      for (const el of document.querySelectorAll(
        ".audit .edits14 > p,.audit .tips h3,.audit .tips p,.audit .idea",
      )) {
        if (el.matches(".metric .summary"))
          add(el.firstChild.textContent + "   " + el.lastChild.textContent);
        else add(el.textContent, el.matches("h3") ? "label" : "body");
      }
    }
  }
  return blocks;
}
function updatedBlocks(report, comparison) {
  const { original, history, added, removed, remaining, pages } = comparison;
  const blocks = [];
  const row = (text, type = "body") => blocks.push({ text, type });
  row(
    "Original " +
      original.total +
      "/100    |    Updated " +
      report.total +
      "/100",
    "label",
  );
  row(
    "Based on the same target and scoring rules. This estimate is not a hiring decision.",
  );
  if (pages)
    row("Updated length · " + pages + (pages === 1 ? " page" : " pages"));
  row("Score breakdown", "section");
  report.match.parts.forEach((p, i) => {
    row(
      p.name +
        "   " +
        original.match.parts[i].points +
        " → " +
        p.points +
        " / " +
        p.max,
      "label",
    );
    row(p.detail);
  });
  row("Keywords added", "section");
  row(added.join(", ") || "None");
  if (removed.length) row("Removed matches · " + removed.join(", "));
  for (const [key, title] of [
    ["core", "Core skills"],
    ["other", "Other job keywords"],
  ]) {
    const terms = report.match[key];
    const hits = (a) => a.filter((t) => t.cv).length;
    row(title, "label");
    row(
      hits(original.match[key]) +
        " → " +
        hits(terms) +
        " of " +
        terms.length +
        " matched",
    );
    row(
      "Matched · " +
        (terms
          .filter((t) => t.cv)
          .map((t) => t.name)
          .join(", ") || "None"),
    );
    row(
      "Missing · " +
        (terms
          .filter((t) => !t.cv)
          .map((t) => t.name)
          .join(", ") || "None"),
    );
  }
  row(
    "Mistakes fixed · " +
      history.filter((h) => !h.field && h.type !== "Manual edit").length,
  );
  row("Accepted changes (" + history.length + ")", "section");
  if (!history.length) row("Original unchanged.");
  for (const h of history) {
    row(h.type + " · " + h.reason, "label");
    if (h.before) row("Before · " + h.before);
    row("After · " + (h.after || "Removed duplicate"));
  }
  row("Open checks (" + remaining.length + ")", "section");
  if (!remaining.length) row("Your resume looks good");
  for (const x of remaining)
    row([x.type, x.reason, x.term || x.before].filter(Boolean).join(" · "));
  row("Updated editing checklist", "section");
  for (const c of report.categories) {
    row(c.name + " · " + c.percent + "%", "label");
    for (const check of c.checks)
      row(
        check.name +
          " · " +
          check.points +
          "/" +
          check.max +
          (check.points < check.max ? "  " + check.tip : ""),
      );
  }
  return blocks;
}
async function exportReport(report, ai, comparison) {
  const blocks = comparison ? updatedBlocks(report, comparison) : collect();
  if (!blocks.length) throw Error();
  const doc = await PDFDocument.create();
  doc.setTitle("ResumeLens | Resume analysis");
  doc.registerFontkit(fontkit);
  const [normal, heavy] = await Promise.all(
    [regular, bold].map((f) =>
      doc.embedFont(f, {
        subset: true,
        features: { liga: false, clig: false },
      }),
    ),
  );
  const chars = new Set(normal.getCharacterSet());
  const purple = rgb(0.32, 0.21, 0.73),
    ink = rgb(0.11, 0.15, 0.25),
    muted = rgb(0.32, 0.36, 0.46);
  let p, y;
  function draw(text, x, y, size, font = normal, color = ink) {
    p.drawText(text, { x, y, size, font, color });
  }
  function page() {
    p = doc.addPage([595, 842]);
    y = 756;
    draw("ResumeLens", 42, 796, 15, heavy, purple);
    draw("RESUME ANALYSIS", 437, 798, 10, heavy, muted);
    p.drawRectangle({ x: 42, y: 780, width: 511, height: 1, color: purple });
    draw(
      comparison
        ? "Updated report  ·  Estimated results"
        : "Based on the original input  ·  Estimated results",
      42,
      28,
      9,
      normal,
      muted,
    );
  }
  page();
  const target =
    report.title || (report.general ? "Resume review" : "Job description");
  blocks.unshift({
    type: "section",
    text:
      target +
      (report.general ? "" : "   /   Match score " + report.total + "/100"),
  });
  if (!comparison && !report.general) {
    blocks.push({
      type: "section",
      text: "Editing checklist (separate from the match score)",
    });
    for (const c of report.categories) {
      blocks.push({
        type: "label",
        text: c.name + "  " + c.points + " / " + c.max,
      });
      for (const x of c.checks)
        blocks.push({ text: x.name + "  " + x.points + " / " + x.max });
    }
  }
  if (ai)
    blocks.push(
      { type: "section", text: "AI suggestions" },
      { text: ai.advice },
      ...(ai.rewrite
        ? [
            { text: "Original", type: "label" },
            { text: ai.source },
            { text: "Suggested rewrite", type: "label" },
            { text: ai.rewrite },
          ]
        : []),
    );
  if (ai)
    blocks.push({
      text: "AI suggestions can make mistakes. Verify every claim before using it.",
    });
  for (const { text, type } of blocks) {
    const section = type === "section",
      label = type === "label",
      font = section || label ? heavy : normal,
      size = section ? 16 : label ? 11 : 10,
      step = size + 5;
    if (y < (section ? 129 : label ? 97 : 65)) page();
    if (section) {
      y -= 9;
      p.drawLine({
        start: { x: 42, y: y + 19 },
        end: { x: 553, y: y + 19 },
        thickness: 1,
        color: rgb(0.76, 0.81, 0.85),
      });
    }
    if (label) y -= 4;
    let line = "";
    const flush = () => {
      if (y < 59) page();
      draw(line, 42, y, size, font, section ? purple : ink);
      y -= step;
      line = "";
    };
    for (let word of text.normalize("NFC").split(/\s+/)) {
      word = [...word]
        .map((c) =>
          chars.has(c.codePointAt(0))
            ? c
            : "[U+" + c.codePointAt(0).toString(16).toUpperCase() + "]",
        )
        .join("");
      if (line && font.widthOfTextAtSize(line + " " + word, size) > 509)
        flush();
      if (font.widthOfTextAtSize(word, size) > 509) {
        for (const c of word) {
          if (font.widthOfTextAtSize(line + c, size) > 509) flush();
          line += c;
        }
      } else line += (line ? " " : "") + word;
    }
    if (line) flush();
    y -= 4;
  }
  const pages = doc.getPages();
  pages.forEach((page, i) =>
    page.drawText(i + 1 + " / " + pages.length, {
      x: 502,
      y: 28,
      font: normal,
      size: 9,
      color: muted,
    }),
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([await doc.save()], { type: "application/pdf" }),
  );
  a.download = comparison
    ? "ResumeLens-Updated-Report.pdf"
    : "ResumeLens-Report.pdf";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export default function ReportDownload({ report, ai, busy, comparison }) {
  const [working, set] = useState(false),
    [error, fail] = useState(false);
  return (
    <>
      <button
        className="reportDownload"
        disabled={working || !!busy}
        onClick={async () => {
          set(true);
          fail(false);
          try {
            await exportReport(report, ai, comparison);
          } catch {
            fail(true);
          } finally {
            set(false);
          }
        }}
      >
        <Download />
        {working
          ? "Preparing report…"
          : comparison
            ? "Download updated report PDF"
            : "Download report PDF"}
      </button>
      {error && (
        <small role="alert">
          PDF export failed. Open the analysis and use Print report to save as
          PDF.
        </small>
      )}
    </>
  );
}
