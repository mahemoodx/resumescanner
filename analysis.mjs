import { alignKeywords } from "./keywords.mjs";
import { inspectText } from "./cleanup.mjs";
import { matchScore } from "./match.mjs";
import { score, groups, skillPosition } from "./score.mjs";
import { audit } from "./audit.mjs";
import { heading, tailor } from "./tailor.mjs";
const aliases = new Map(groups.flatMap((g) => g.map((word) => [word, g[0]])));
const label =
  /^(?:(?:technical|core|professional|key|soft|hard) skills|skills|technologies|core competencies):?$/i;
const bullet = /^[•▪●‣*–-]\s+/;
export function refine(source, job = "", issues = []) {
  const seen = new Set(),
    duplicates = [],
    out = [];
  let mode = "",
    corrected = 0,
    split = 0;
  for (let raw of source.split(/\r?\n/)) {
    let line = raw.trim();
    if (heading.test(line)) {
      mode = label.test(line)
        ? "skills"
        : /projects?|experience|employment|internships?/i.test(line)
          ? "work"
          : /summary|objective|profile/i.test(line)
            ? "summary"
            : "other";
      out.push(line);
      continue;
    }
    if (
      mode !== "skills" &&
      mode &&
      !/@|https?:|www\.|\b\d{1,2}[./-]\d{1,2}[./-]\d{4}\b/i.test(line)
    ) {
      const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(
        " ",
      );
      line = line.replace(
        /(?<![\d./-])\b(?:(0?[1-9]|1[0-2])\/((?:19|20)\d\d)|((?:19|20)\d\d)-(0[1-9]|1[0-2]))\b(?![-/]\d)/g,
        (_, m, y, yy, mm) => {
          corrected++;
          return months[(m || mm) - 1] + " " + (y || yy);
        },
      );
    }
    if (
      !/@|https?:|www\./i.test(line) &&
      issues.includes("Missing space after comma")
    ) {
      line = line.replace(/([A-Za-z]),(?=[A-Za-z])/g, (_, last) => {
        corrected++;
        return last + ", ";
      });
    }
    const inline =
      /^((?:(?:technical|core|professional|key|soft|hard) )?skills|technologies|core competencies):\s*(.+)$/i.exec(
        line,
      );
    if (inline) mode = "skills";
    if (
      (inline || mode === "skills") &&
      line &&
      !/@|https?:|\b(?:19|20)\d\d\b/i.test(line)
    ) {
      const prefix =
        line.match(/^(?:[•▪●‣*–-]\s+)?(?:[^:]{1,35}:\s*)?/)?.[0] || "";
      const items = line
        .slice(prefix.length)
        .split(/[,;|•](?![^()]*\))/)
        .map((t) => t.trim());
      if (
        items.every((t) => t && t.length < 55 && !/[.!?]$/.test(t)) &&
        (items.length > 1 ||
          aliases.has(items[0].toLowerCase()) ||
          items[0].split(" ").length <= 3)
      ) {
        const kept = items.filter((t) => {
          const x = t.toLowerCase().replace(/\s+/g, " "),
            key = aliases.get(x) || x;
          if (seen.has(key)) {
            duplicates.push(t);
            return false;
          }
          seen.add(key);
          return true;
        });
        if (!kept.length) continue;
        kept.sort(
          (a, b) =>
            (skillPosition(a, job) ?? Infinity) -
            (skillPosition(b, job) ?? Infinity),
        );
        line = prefix + kept.join(", ");
      }
    }
    if (
      (mode === "work" || mode === "summary") &&
      !/@|https?:|www\./i.test(line)
    ) {
      for (const issue of new Set(issues)) {
        const [wrong, right] = issue.split(" → ");
        if (right)
          line = line.replace(new RegExp("\\b" + wrong + "\\b", "gi"), (m) => {
            corrected++;
            return /^[A-Z]/.test(m)
              ? right[0].toUpperCase() + right.slice(1)
              : right;
          });
      }
      line = line.replace(
        /\b(the|a|an|and|for|of|to|in|with)\s+\1\b/gi,
        (_, w) => {
          corrected++;
          return w;
        },
      );
      if (mode === "work") {
        const parts = line.split(
          /(?<=[.!?])\s+(?=(?:Built|Managed|Created|Implemented|Designed|Improved|Reduced|Developed|Delivered|Integrated|Conducted|Automated|Digitized|Tested|Analyzed|Led|Applied|Completed|Optimized|Used)\b)/,
        );
        for (const part of parts) {
          if (
            !bullet.test(part) &&
            /^(built|managed|created|implemented|designed|improved|reduced|developed|delivered|integrated|conducted|automated|digitized|tested|analyzed|led|applied|completed|optimized|used|validated|performed|configured|prepared|maintained|coordinated|analy[s]ed|provided|wrote|gathered|monitored|screened|resolved|scheduled|mapped|trained|evaluated|cleaned|generated)\s/i.test(
              part,
            ) &&
            part.split(" ").length >= 4
          ) {
            split++;
            out.push("• " + part);
          } else out.push(part);
        }
        continue;
      }
    }
    out.push(line);
  }
  const plan = tailor(out.join("\n"), job);
  return { ...plan, duplicates, corrected, split };
}
export function assess(resume, job, target, profile, pages) {
  const cleanup = inspectText(resume);
  resume = cleanup.text;
  const base = job
    ? score(resume, job, target)
    : { general: true, hit: [], miss: [], skills: [], checks: [] };
  base.profile = profile;
  const a = audit(resume, job, base),
    draft = refine(resume, target || job, a.language);
  // Group explicit alternatives so a single framework can meet the requirement.
  if (job && !profile && !target) {
    // Tailwind CSS is one product name. Count CSS separately only if independently requested.
    if (
      /\btailwind css\b/i.test(job) &&
      !/\bcss3?\b/i.test(job.replace(/\btailwind css\b/gi, ""))
    ) {
      a.rows = a.rows.filter((r) => r.name !== "css");
      for (const k of ["hit", "miss", "skills"])
        base[k] = base[k].filter((t) => t !== "css");
    }
    for (const [re, keys] of [
      [
        /\breact(?:\.js)?\s*,\s*angular,?\s+or\s+vue/i,
        ["react", "angular", "vue"],
      ],
      [/\btailwind(?: css)?\s+or\s+sass\b/i, ["tailwind css", "sass"]],
      [/\bwebpack\s+or\s+vite\b/i, ["webpack", "vite"]],
      [/\breact\s+or\s+angular\b/i, ["react", "angular"]],
      [/\bpython\s+or\s+java\b/i, ["python", "java"]],
    ]) {
      const times = Array.from(
        job.matchAll(new RegExp(re.source, "gi")),
      ).length;
      if (!times) continue;
      const list = a.rows.filter((r) => keys.includes(r.name));
      if (
        list.length !== keys.length ||
        list.some((r) => r.required || r.jd !== times)
      )
        continue;
      const count = (k) => list.reduce((s, r) => s + r[k], 0);
      a.rows = a.rows.filter((r) => !keys.includes(r.name));
      a.rows.push({
        name: keys.join(" or "),
        soft: false,
        cv: count("cv"),
        proof: count("proof"),
        jd: times,
        sample: list.find((r) => r.sample)?.sample,
      });
      if (count("cv")) base.miss = base.miss.filter((t) => !keys.includes(t));
    }
  }
  const rows = a.rows,
    found = rows.filter((r) => r.cv),
    evidence = found.filter((r) => r.proof),
    absent = rows.filter((r) => !r.cv);
  const items = [];
  const add = (category, name, max, fraction, tip) =>
    items.push({
      category,
      name,
      max,
      points: Math.round(max * Math.min(1, Math.max(0, Number(fraction)))),
      tip,
    });
  const present = (key) => !!a.fields.find(([k]) => key === k)?.[1];
  const field = (key, n) =>
    add(
      "Sections",
      key,
      n,
      present(key),
      "Check your " + key.toLowerCase() + " in the extracted text.",
    );
  const metrics = a.actions.length - a.weak.length;
  add(
    "Content",
    "Action statements",
    6,
    a.actions.length / 3,
    "Show what you built, analyzed or delivered.",
  );
  add(
    "Content",
    "Measurable outcomes",
    10,
    metrics / Math.max(1, a.actions.length),
    "Use verified quantities or results where available.",
  );
  add(
    "Content",
    "Basic proofreading",
    4,
    !a.language.length,
    "Review the flagged wording.",
  );
  const weighted = (rs) => rs.reduce((s, r) => s + (r.required ? 2 : 1), 0);
  add(
    "Skills",
    "Target coverage",
    28,
    rows.length
      ? weighted(found) / weighted(rows)
      : base.hit.length / Math.max(1, base.hit.length + base.miss.length),
    "Review missing terms and add only skills you have used.",
  );
  add(
    "Skills",
    "Work or project evidence",
    9,
    evidence.length / Math.max(1, found.length),
    "Connect your skills to a specific contribution.",
  );
  add(
    "Skills",
    "Unique skill entries",
    3,
    found.length && !draft.duplicates.length,
    "List each skill once in Skills.",
  );
  add(
    "Format",
    "Date consistency",
    5,
    !!a.dates.length && !a.dateIssues.length,
    "Check month, year and entry order.",
  );
  add(
    "Format",
    "Bullet structure",
    3,
    !!a.bullets.length && !a.bulletIssues.length,
    "Give each contribution a separate bullet.",
  );
  add(
    "Format",
    "Length",
    4,
    pages ? pages <= 2 : a.words <= 850,
    "Review the length in PDF preview.",
  );
  add(
    "Format",
    "PDF characters",
    3,
    1 - cleanup.penalty / 3,
    "Review flagged symbols and hidden characters.",
  );
  field("Name", 2);
  field("Phone number", 2);
  field("Email address", 2);
  field("Education", 3);
  field("Hard skills", 2);
  add(
    "Sections",
    "Experience or projects",
    4,
    !!a.proof,
    "Include work, internships or projects under clear headings.",
  );
  add(
    "Style",
    "Active voice",
    5,
    !!a.actions.length && !a.passive.length,
    "Describe your individual contribution with an action verb.",
  );
  add(
    "Style",
    "Specific wording",
    5,
    !!a.actions.length && !a.buzz.length,
    "Replace broad claims with an example.",
  );
  const categories = ["Content", "Skills", "Format", "Sections", "Style"].map(
    (name, i) => {
      const checks = items.filter((x) => x.category === name),
        sum = (k) => checks.reduce((s, c) => s + c[k], 0),
        points = sum("points"),
        max = sum("max");
      const counts = [
        [
          ["Measurable results", a.weak.length || +!a.actions.length],
          ["Spelling & grammar", a.language.length],
        ],
        [
          ["Hard skills", absent.filter((r) => !r.soft).length],
          ["Soft skills", absent.filter((r) => r.soft).length],

          ...(draft.duplicates.length
            ? [["Duplicates", draft.duplicates.length]]
            : []),
        ],
        [
          ["PDF characters", cleanup.issues.length],
          ["Date formatting", a.dateIssues.length || +!a.dates.length],
          ["Resume length", +(pages ? pages > 2 : a.words > 850)],
          ["Bullet points", a.bulletIssues.length || +!a.bullets.length],
        ],
        [["Fields to review", a.missing.length]],
        [
          ["Voice", a.passive.length || +!a.actions.length],
          ["Buzzwords & clichés", a.buzz.length],
        ],
      ][i];
      return {
        name,
        checks,
        points,
        max,
        percent: Math.round((100 * points) / max),
        statuses: [
          [!a.actions.length ? "Review" : null, null],
          [
            !rows.some((r) => !r.soft) ? "No terms" : null,
            !rows.some((r) => r.soft) ? "No terms" : null,
          ],
          [null, null, !pages && a.words <= 850 ? "Word count" : null, null],
          [],
          [],
        ][i],
        counts,
        count: counts.reduce((s, x) => s + x[1], 0),
      };
    },
  );
  const aligned = alignKeywords(draft.text, job ? rows : []);
  draft.text = aligned.text;
  draft.additions = aligned.additions;
  const match = matchScore(a, base, job, profile, cleanup.penalty);
  return {
    ...base,
    cleanup,
    match,
    checks: items,
    total: match.total,
    categories,
    a,
    draft,
    title:
      profile?.title ||
      job.trim().split("\n")[0]?.slice(0, 72) ||
      "Resume review",
  };
}
