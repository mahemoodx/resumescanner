import { metric } from "./score.mjs";
const marker = /^[•▪●‣*–-]\s+/;
const action =
  /^(?:independently |successfully )?(?:gained|used|completed|conducted|tracked|digitized|built|managed|developed|designed|optimized|integrated|created|improved|implemented|reduced|analyzed|analysed|automated|tested|worked|led|delivered|maintained|supported|increased|wrote|added|collaborated|assisted|coordinated|produced|deployed|shipped|applied|identified|resolved|launched|configured|performed|published|verified|achieved|streamlined|processed|prepared|helped|executed|presented|contributed|monitored|documented|researched)\b/i;
const markerWords =
  /\b(?:strong communicator|passion(?:ate)? (?:for|about)|go[- ]getter|hard[- ]working|team player|results[- ]driven|self[- ]starter|think outside the box|highly motivated|motivated|eager|grow in a professional environment|detail[- ]oriented|dynamic individual|fast learner|quick learner|go above and beyond)\b/gi;
const work =
  /experience|employment|project|internship|achievement|volunteer|leadership/;
const sentences = (s) => s.split(/(?<=[.!?])\s+(?=[A-Z•])/).filter(Boolean);
function datesIn(s) {
  const rx =
    /\b(?:(?:\d{1,2}[./-]){2}(?:19|20)\d\d|(?:19|20)\d\d[-/]\d{1,2}[-/]\d{1,2}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?[ ,]+(?:19|20)\d\d|(?:0?[1-9]|1[0-2])[\/-](?:19|20)\d\d|(?:19|20)\d\d[\/-](?:0[1-9]|1[0-2])|(?:19|20)\d\d|present|current)\b/gi;
  return [...s.matchAll(rx)].map(([raw]) => {
    const year = +(raw.match(/(?:19|20)\d\d/)?.[0] || 0);
    const exact = raw.split(/[.\/-]/).length === 3;
    const named = /^[a-z]/i.test(raw);
    const kind = !year
      ? "ongoing"
      : exact
        ? "day"
        : raw.length === 4
          ? "year"
          : named
            ? "named"
            : raw.startsWith(String(year))
              ? "iso"
              : "numeric";
    const month = named
      ? 1 +
        "janfebmaraprmayjunjulaugsepoctnovdec".indexOf(
          raw.slice(0, 3).toLowerCase(),
        ) /
          3
      : +raw.replace(String(year), "").match(/\d+/)?.[0] || 0;
    return { raw, kind, order: year ? year * 12 + month : Infinity };
  });
}
export function inspect(blocks, job) {
  const dateIssues = [],
    bulletIssues = [],
    actions = [],
    dates = [],
    buzz = [],
    passive = [],
    bullets = [],
    tone = [];
  let format = "";
  for (const [section, lines] of Object.entries(blocks)) {
    let previous = Infinity;
    for (const line of lines) {
      const relevant = work.test(section) || section === "header";
      const list = sentences(line);
      if (relevant) {
        const marked = marker.test(line);
        if (marked) bullets.push(line);
        const statements = list.filter(
          (s, i) => action.test(s.replace(marker, "")) || (marked && !i),
        );
        actions.push(...statements);
        if (
          (marked && line.split(/\s+/).length > 35) ||
          (!marked &&
            statements.length &&
            (list.length > 1 || line.split(/\s+/).length > 24))
        ) {
          bulletIssues.push({
            section,
            line,
            tip: marked
              ? "Split this long bullet into the action and the result."
              : "Keep the title on its own line. Separate the contributions into bullets.",
            parts: list
              .filter((s) => action.test(s.replace(marker, "")))
              .map((s) => s.replace(marker, "")),
          });
        }
      }
      for (const s of list) {
        const words = s.match(markerWords);
        if (words)
          buzz.push({
            line: s,
            section,
            tip:
              "Replace “" +
              words.join("” and “") +
              "” with " +
              (/test|selenium|quality assurance/i.test(s)
                ? "a test you ran, the behavior you checked and what you found."
                : /communicat|team/i.test(s)
                  ? "who you worked with, what you communicated and what changed."
                  : "a specific task, tool and outcome you can verify."),
          });
        if (
          /\b(?:was|were|been|is|are)\s+(?:\w+ed|built|written|made|given)\b/i.test(
            s,
          )
        )
          passive.push({
            line: s,
            section,
            tip: "Lead with your own action and keep the original scope. If you assisted, say so.",
          });
      }
      if (
        !/education|experience|employment|internship|project|certific|training/.test(
          section,
        )
      )
        continue;
      const found = datesIn(line).filter(
        (x) => x.kind !== "ongoing" || /[-–—]|\bto\b/i.test(line),
      );
      if (!found.some((d) => d.kind !== "ongoing")) continue;
      const issues = new Set();
      for (const d of found) {
        dates.push(d.raw);
        if (d.kind === "day")
          issues.add("Remove the exact day. Use just the month and year.");
        else if (d.kind === "year")
          issues.add(
            "Add the month if known. Keep the year alone if you cannot verify the month.",
          );
        else if (d.kind !== "ongoing") {
          if (!format) format = d.kind;
          else if (format !== d.kind)
            issues.add("Use the same month and year format throughout.");
        }
      }
      const end = found.at(-1);
      if (end.order > previous)
        issues.add(
          "Check the entry order. List the most recent end date first within this section.",
        );
      if (
        found.length === 2 &&
        found[0].order > end.order &&
        /[-–—]|\bto\b/i.test(line)
      )
        issues.add("Check whether the start date comes after the end date.");
      previous = end.order;
      if (issues.size)
        dateIssues.push({ section, line, tip: [...issues].join(" ") });
    }
  }
  for (const [tag, re] of [
    ["Encouraging", /encourag|willingness to learn|mentorship/i],
    ["Collaborative", /collaborat|team|stakeholder|cross.functional/i],
    [
      "Impact-driven",
      /impact|results?|improv|performance|optim[iz]|metrics?|outcomes?/i,
    ],
    ["Technical", /engineer|develop|software|programming|api|sql|react/i],
    ["Customer-focused", /customer|client|user experience/i],
    ["Professional", /professional|communication|responsibilit|accountab/i],
  ])
    if (re.test(job)) tone.push(tag);
  return {
    dateIssues,
    dates,
    bulletIssues,
    actions,
    weak: actions.filter((l) => !metric.test(l)),
    bullets,
    passive,
    buzz,
    tone,
  };
}
