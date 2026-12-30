// The match estimate is independent of the editing checklist.
const frontCore = new Set([
  "html",
  "css",
  "javascript",
  "react",
  "git",
  "rest api",
  "react or angular or vue",
  "react or angular",
  "angular",
  "vue",
]);
const supporting = new Set([
  "data visualization",
  "data modeling",
  "statistics",
  "version control",
  "unit testing",
  "requirements gathering",
  "process mapping",
  "ci/cd",
  "code reviews",
  "automated testing",
  "embeddings",
  "git",
  "evaluation",
  "tool calling",
  "webhooks",
  "json",
  "authentication",
  "bug reporting",
  "scripting",
  "monitoring",
  "log analysis",
  "wireframing",
  "usability testing",
  "content writing",
  "onboarding",
  "scheduling",
  "forecasting",
  "lead generation",
  "reporting",
  "data cleaning",
  "data preprocessing",
  "data pipelines",
  "dashboard development",
  "api integration",
  "error handling",
  "documentation",
  "stakeholder management",
  "customer support",
  "database management",
  "quality assurance",
  "inventory control",
  "process improvement",
  "financial reporting",
  "candidate screening",
  "performance testing",
  "access control",
  "workflow automation",
  "model evaluation",
  "model training",
  "vector search",
  "deployment",
  "responsive design",
  "flexbox",
  "css grid",
  "media queries",
  "mobile-first",
  "es6",
  "figma",
  "reusable components",
  "form validation",
  "browser devtools",
  "accessibility",
  "cross-browser compatibility",
]);
export function matchScore(a, base, job, profile, penalty = 0) {
  const front =
    /front[ -]?end|web developer/i.test(profile?.title || job) ||
    (!profile && a.rows.filter((x) => frontCore.has(x.name)).length >= 4);
  const field = (k) => a.fields.find(([name]) => name === k)?.[1] || "";
  const core = [],
    other = [];
  for (const r of a.rows) {
    const primary =
      !r.soft &&
      (front
        ? frontCore.has(r.name) ||
          r.name.startsWith("react or ") ||
          (r.required && !supporting.has(r.name))
        : r.required || !supporting.has(r.name) || r.name === "figma");
    (primary ? core : other).push(r);
  }
  // Preserve a useful split for custom roles with only core terms.
  // Prefer explicitly optional wording over artificial keyword quotas.
  if (!other.length && core.length > 1 && !core.some((r) => r.required)) {
    const preferred = job
      .split(/[.;\n]/)
      .filter((x) =>
        /preferred|desirable|optional|nice.to.have|a plus/i.test(x),
      );
    const extras = core.filter(
      (r) =>
        !r.required &&
        preferred.some((line) => line.toLowerCase().includes(r.name)),
    );
    if (extras.length && extras.length < core.length) {
      for (const r of extras) {
        core.splice(core.indexOf(r), 1);
        other.push(r);
      }
    }
  }
  if (!a.rows.length) {
    for (const name of [...base.hit, ...base.miss])
      core.push({ name, cv: +base.hit.includes(name) });
  }
  const parts = [];
  function add(name, points, max, detail) {
    parts.push({ name, points: Math.round(points * 10) / 10, max, detail });
  }
  function coverage(name, rows, max) {
    const weight = (rs) => rs.reduce((n, r) => n + (r.required ? 2 : 1), 0);
    const hits = rows.filter((x) => x.cv);
    const weighted =
      rows.some((x) => x.required) && rows.some((x) => !x.required);
    add(
      name,
      (max * weight(hits)) / Math.max(1, weight(rows)),
      max,
      rows.length
        ? hits.length +
            " of " +
            rows.length +
            " matched" +
            (weighted
              ? " · " + weight(hits) + " of " + weight(rows) + " weighted units"
              : "")
        : "No separate terms found. Weight transferred to the other group.",
    );
  }
  coverage("Core skills", core, !core.length ? 0 : other.length ? 40 : 65);
  coverage(
    "Other job keywords",
    other,
    !other.length ? 0 : core.length ? 25 : 65,
  );
  const projects = field("Projects"),
    work = field("Experience");
  const relevant = core.some((x) => x.proof) || other.some((x) => x.proof);
  const link =
    /https?:\/\/|www\.|github\.com\/[^\s/]+\/|\.vercel\.app\b|\.netlify\.app\b/i.test(
      projects,
    );
  const internship =
    /intern/i.test(work) || /internship/i.test(a.workLabels || "");
  const related =
    internship &&
    (front
      ? /front[ -]?end|web develop|react|javascript|html5?/i.test(work)
      : core.some((x) => work.toLowerCase().includes(x.name)));
  const evidence = !!(projects || work);
  const actions = a.actions.length;
  const exp = evidence
    ? 5 + (actions ? 3 : 0) + (relevant ? 4 : 0) + (link || related ? 3 : 0)
    : 0;
  add(
    "Projects & internships",
    exp,
    15,
    [
      evidence ? "Work or projects +5" : "No work or projects detected",
      actions && evidence ? "action described +3" : "",
      relevant && evidence ? "target term in work +4" : "",
      link
        ? "project link +3"
        : related
          ? "related internship +3"
          : "no project link or related internship detected",
    ]
      .filter(Boolean)
      .join(" · "),
  );
  const education = field("Education");
  const degrees = [
    /\b(ph\.?d|doctorate)\b/i,
    /\b(master'?s?|m\.?tech|mca|m\.?sc|mba|m\.?s\.)\b/i,
    /\b(bachelor'?s?|b\.?\s?tech|b\.?sc|bca|b\.e\b|b\.s\b|undergraduate)\b/i,
    /\bdiploma\b/i,
  ];
  const level = degrees.findIndex((re) => re.test(education)),
    required = degrees.findIndex((re) => re.test(job));
  const studying =
    /pursuing|expected|ongoing|present/i.test(education) ||
    [...education.matchAll(/\b20\d\d\b/g)].some(
      (m) => Number(m[0]) > new Date().getFullYear(),
    );
  const mismatch = required >= 0 && (level < 0 || level > required);
  const incomplete =
    studying &&
    /completed degree|degree completed|must have graduated/i.test(job);
  add(
    "Education",
    !education ? 0 : mismatch || incomplete ? 5 : level >= 0 ? 10 : 7,
    10,
    !education
      ? "No education entry detected"
      : mismatch || incomplete
        ? "Verify degree level or graduation requirement"
        : (level >= 0 ? "Degree or diploma listed" : "Education entry found") +
          (studying
            ? " · check graduation eligibility"
            : " · verify subject and eligibility"),
  );
  const fields = [
    ["Email address", 3],
    ["Phone number", 2],
    ["Portfolio or website", 2],
    ["Section headings", 3],
  ];
  const ok = fields.filter(([k]) =>
    k === "Section headings"
      ? [education, work || projects, field("Summary"), a.skillHeading].filter(
          Boolean,
        ).length >= 2
      : field(k),
  );
  const earned = ok.reduce((s, x) => s + x[1], 0);
  const deduction = Math.min(earned, penalty);
  add(
    "Resume format",
    earned - deduction,
    10,
    (ok.map((x) => x[0] + " +" + x[1]).join(" · ") ||
      "Check contact information and headings") +
      (deduction ? " · PDF character risks −" + deduction : ""),
  );
  return {
    core,
    other,
    parts,
    deduction,
    total: Math.round(parts.reduce((n, x) => n + x.points, 0)),
  };
}
