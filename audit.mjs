import { inspect } from "./insights.mjs";
import { metric } from "./score.mjs";
import { groups, clean, targets } from "./score.mjs";
import { heading } from "./tailor.mjs";
import { flow } from "./layout.mjs";
const soft =
  /^(analytical thinking|willingness to learn|enthusiasm|detail-oriented|communication|leadership|teamwork|constructive feedback|adaptability|continuous learning|attention to detail|problem solving|time management|collaboration|cross-functional collaboration|code quality|scheduling|troubleshooting)$/;
export function mentions(text, aliases) {
  const body = clean(text);
  const tokens = [...new Set(aliases.map((x) => clean(x).trim()))].sort(
    (a, b) => b.length - a.length,
  );
  const occupied = [];
  for (const word of tokens) {
    if (!word) continue;
    let at = 0;
    while ((at = body.indexOf(" " + word + " ", at)) !== -1) {
      const end = at + word.length;
      if (!occupied.some(([a, b]) => at < b && end > a))
        occupied.push([at, end]);
      at = end;
    }
  }
  return occupied.length;
}
export function audit(resume, job, report) {
  const lines = flow(resume).filter(Boolean),
    blocks = {};
  let section = "header";
  for (const l of lines) {
    if (heading.test(l)) {
      section = l.toLowerCase();
      continue;
    }
    (blocks[section] ??= []).push(l);
  }
  const from = (re) =>
    Object.entries(blocks)
      .filter(([k]) => re.test(k))
      .flatMap(([, v]) => v)
      .join("\n");
  const header = blocks.header || [];
  const name = header[0]?.split(/[|•]/)[0].trim();
  const title = header
    .slice(1, 5)
    .find(
      (x) =>
        /developer|analyst|engineer|designer|specialist|associate|intern\b|manager|student|scientist|consultant|accountant|marketing|architect/i.test(
          x,
        ) && !/@|https?:/.test(x),
    );
  const phone = resume.match(/(?:\+?\d[ ()-]*){9,14}\d\b/)?.[0];
  const proof = from(/project|experience|employment|internship|volunteer/);
  const rows = (
    report.general
      ? groups.filter((g) => mentions(resume, g))
      : targets(report.skills)
  ).map((g) => ({
    name: g[0],
    soft: soft.test(g[0]),
    jd: report.profile ? 1 : mentions(job, g),
    cv: mentions(resume, g),
    proof: mentions(proof, g),
    sample: proof.split("\n").find((l) => mentions(l, g)),
    required:
      !report.profile &&
      job
        .split(/[\n;]|\.\s/)
        .some(
          (l) =>
            mentions(l, g) &&
            /\b(required|mandatory|must have|must know)\b/i.test(l) &&
            !/\b(or|preferred|optional|not required)\b/i.test(l),
        ),
  }));
  const known = groups.filter((g) => mentions(resume, g)).map((g) => g[0]);
  const listed = from(/skills|technologies|competencies/)
    .split(/[\n,;|•](?![^()]*\))/)
    .map((x) => x.replace(/^[^:]{1,32}:\s*/, "").trim())
    .filter(Boolean);
  const explicitSoft = from(/soft skills/)
    .toLowerCase()
    .split(/[\n,;|•]/)
    .map((x) => x.trim());
  const skillList = (isSoft) => {
    const result = new Map();
    for (const term of listed) {
      const group = groups.find((g) => g.includes(term.toLowerCase()));
      const key = group?.[0] || term.toLowerCase();
      if (
        (soft.test(key) || explicitSoft.includes(term.toLowerCase())) ===
          isSoft &&
        !result.has(key)
      )
        result.set(key, term);
    }
    for (const term of known)
      if (
        soft.test(term) === isSoft &&
        !result.has(term) &&
        !mentions([...result.values()].join(" "), [term])
      )
        result.set(term, term);
    return [...result.values()].join(", ");
  };
  const fields = [
    ["Name", name && !/@|https?:|\d/.test(name) ? name : null],
    ["Job title", title],
    ["Phone number", phone],
    ["Email address", resume.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i)?.[0]],
    [
      "Portfolio or website",
      resume
        .match(/(?:https?:\/\/|www\.|github\.com\/|linkedin\.com\/)[^\s|]+/gi)
        ?.join("\n"),
    ],
    ["Summary", from(/summary|profile|objective|about me/)],
    ["Experience", from(/experience|internship|employment/)],
    ["Projects", from(/project/)],
    ["Education", from(/education|qualification/)],
    ["Certifications", from(/certific|training/)],
    ["Hard skills", skillList(false)],
    ["Soft skills", skillList(true)],
  ];
  const detail = inspect(blocks, job);
  const { actions } = detail;
  const typos = {
    recieve: "receive",
    teh: "the",
    experiance: "experience",
    responsibile: "responsible",
    managment: "management",
    devoloped: "developed",
    sucessfully: "successfully",
    seperate: "separate",
    proffesional: "professional",
    analysys: "analysis",
    acheived: "achieved",
    developement: "development",
  };
  const corrections = [];
  for (const [section, lines] of Object.entries(blocks)) {
    for (const line of lines) {
      if (/https?:|www\.|@/i.test(line)) continue;
      const flag = (tip, fix) => corrections.push({ section, line, tip, fix });
      for (const m of line.matchAll(/\b[a-z]+\b/gi)) {
        const word = m[0].toLowerCase();
        if (Object.hasOwn(typos, word))
          flag(
            "Replace “" + m[0] + "” with “" + typos[word] + "”.",
            word + " → " + typos[word],
          );
      }
      for (const [phrase, word] of line.matchAll(
        /\b(the|a|an|and|for|of|to|in|with)\s+\1\b/gi,
      ))
        flag("Remove the repeated “" + word + "”.", "Repeated word: " + phrase);
      for (const [phrase, first, second] of line.matchAll(
        /\b([A-Za-z]+),(?=([A-Za-z]+)\b)/g,
      ))
        flag(
          "Insert a space after the comma. Change “" +
            first +
            "," +
            second +
            "” to “" +
            first +
            ", " +
            second +
            "”.",
          "Missing space after comma",
        );
    }
  }
  const language = corrections.map((c) => c.fix);
  const years = job.match(
    /\b(\d{1,2})\s*\+?\s*(?:years?|yrs?)\b(?:\s+of)?(?:\s+\w+){0,4}\s+experience/i,
  )?.[1];
  const words = resume.trim().split(/\s+/).length;
  const highlights = actions
    .slice()
    .sort((a, b) => Number(metric.test(b)) - Number(metric.test(a)))
    .filter(
      (l) =>
        report.hit.some((t) => clean(l).includes(clean(t))) || metric.test(l),
    )
    .slice(0, 3);
  return {
    years,
    workLabels: Object.keys(blocks)
      .filter((x) => /experience|internship|employment/.test(x))
      .join(" "),
    skillHeading: !!from(/skills|technologies|competencies/),
    rows,
    fields,
    ...detail,
    language,
    corrections,
    words,
    highlights,
    proof,
    missing: fields
      .filter(
        ([k, v]) =>
          !v &&
          [
            "Name",
            "Job title",
            "Portfolio or website",
            "Email address",
            "Phone number",
            "Education",
            "Hard skills",
          ].includes(k),
      )
      .map(([k]) => k)
      .concat(!proof ? ["Experience or projects"] : []),
  };
}
