import test from "node:test";
import assert from "node:assert/strict";
import { score } from "./score.mjs";
import { agent } from "./server.mjs";
const resume =
  "Experience: Built Python dashboards for 105 customers using SQL and Excel.";
const job = "Looking for Python, SQL, Excel, Tableau, React and Java.";
test("whole words and aliases", () => {
  const result = score(resume + " JavaScript React.js", job);
  assert.deepEqual(result.miss, ["tableau", "java"]);
  assert.equal(result.total, 65);
});
test("all points", () =>
  assert.equal(
    score(resume + " Skills Education me@example.com", "Python SQL Excel")
      .total,
    100,
  ));
import { fault, publicError } from "./review.mjs";
test("direct answer retains advice even with an invented number and no tool call", async () => {
  let calls = 0;
  const answer = await agent(resume, job, async (messages) => {
    calls++;
    assert.match(messages[1].content, /tableau/);
    return {
      advice: ["Highlight your SQL dashboard.", "Explain who used it."],
      id: 1,
      rewrite: "Built 400 reports",
    };
  });
  assert.equal(calls, 1);
  assert.equal(answer.rewrite, undefined);
  assert.match(answer.advice, /SQL dashboard/);
});
test("review ties a shorter verified rewrite to an evidence ID", async () => {
  const source =
    "Built a sales dashboard in order to compare 12 regions using SQL.";
  const result = await agent("Projects\n" + source, job, async () => ({
    advice: "Lead with the dashboard.",
    id: 1,
    rewrite: "Built a sales dashboard to compare 12 regions using SQL.",
  }));
  assert.equal(result.source, source);
  assert.match(result.rewrite, /12 regions/);
});
test("advice without a quote is sufficient", async () => {
  assert.deepEqual(
    await agent(resume, job, async () => ({
      suggestions: ["Explain the dashboard."],
    })),
    { advice: "Explain the dashboard." },
  );
});
test("empty response is reported separately", async () => {
  await assert.rejects(
    agent(resume, job, async () => ({})),
    { code: "FORMAT" },
  );
});
test("distinguish service errors without exposing raw errors", () => {
  for (const [status, code] of [
    [401, "KEY_REJECTED"],
    [403, "ACCESS_DENIED"],
    [404, "MODEL_UNAVAILABLE"],
    [429, "RATE_LIMIT"],
    [413, "TOO_LARGE"],
    [503, "TEMPORARY"],
  ])
    assert.equal(publicError(fault(status)).code, code);
  assert.equal(fault(400, "model_decommissioned").code, "MODEL_UNAVAILABLE");
  assert.doesNotMatch(publicError(Error("test-secret")).error, /test-secret/);
});
import { tailor } from "./tailor.mjs";
test("job and AI claims are excluded while grounded skills and bullets move", () => {
  const source =
    "Skills: Excel, Python, SQL\nExperience\nCompany A\n- Built a report.\n- Automated SQL queries.\n\nCompany B\n- Managed a team.";
  const result = tailor(source, "SQL, AWS, Python, 10 years", {
    source: "Automated SQL queries.",
    rewrite: "Expert in AWS with 12 years of experience.",
  });
  assert.equal(
    result.text,
    "Skills: SQL, Python, Excel\nExperience\nCompany A\n- Automated SQL queries.\n- Built a report.\n\nCompany B\n- Managed a team.",
  );
});
test("keep proficiency qualifiers and ambiguous bullet sequences intact", () => {
  const source =
    "Skills: Excel, learning SQL, Python\n- Built a report.\n- Implemented this using Python.";
  assert.equal(tailor(source, "Python SQL").text, source);
});
test("AI can prioritize a quoted line without importing a rewrite", () => {
  const source = "- Built an app.\n- Led a team.";
  assert.equal(
    tailor(source, "Product", {
      source: "Led a team.",
      rewrite: "Led 20 people.",
    }).text,
    "- Led a team.\n- Built an app.",
  );
});

import { profiles, parseSkills } from "./roles.mjs";
test("all 30 starter profiles score only their listed skills", () => {
  assert.equal(new Set(profiles.map((x) => x.title)).size, 30);
  for (const p of profiles) {
    const target = parseSkills(p.skills);
    const result = score(p.skills, p.description, target);
    assert.equal(result.checks[0].points, 60, p.title);
    assert.equal(result.skills.length, target.length, p.title);
    assert.equal(
      score("Example", p.description, target).checks[0].points,
      0,
      p.title,
    );
    assert.ok(p.description && p.idea);
  }
});
test("role mode respects custom terms and aliases; never inserts project suggestions", () => {
  const input = "Education\nStudent\nSkills: Excel, React.js";
  const report = score(
    input,
    "Test description",
    parseSkills("React, React.js, Field interviews"),
  );
  assert.deepEqual(report.hit, ["react"]);
  assert.deepEqual(report.miss, ["field interviews"]);
  assert.equal(
    tailor(input, report.skills).text,
    "Education\nStudent\nSkills: React.js, Excel",
  );
});

import { compose, flow, signature, styles } from "./layout.mjs";
test("reflow removes artificial summary wraps and preserves all words", () => {
  const text =
    "SUMMARY\nStudent with knowledge of\nJavaScript.\nPROJECTS\n• Built a website using\nReact.\nEDUCATION\nB.Tech 2026";
  const lines = flow(text);
  assert.equal(lines[1], "Student with knowledge of JavaScript.");
  assert.equal(lines[3], "• Built a website using React.");
  assert.equal(signature(lines.join("")), signature(text));
});
test("overflow is reported without dropping the last row", () => {
  const blocks = Array.from({ length: 120 }, (_, i) => ({
    line: "Record " + i,
    font: { widthOfTextAtSize: (t) => t.length * 6 },
  }));
  for (const style of styles) {
    const report = compose(blocks, style);
    assert.ok(report.overflow > 0);
    assert.equal(report.drawn.at(-1).row, "Record 119");
  }
});

import {
  prepare,
  propose,
  assemble,
  generateEdits,
  grounded,
} from "./rewrite.mjs";
const student =
  "Asha | student@example.com\nEducation\nB.Tech 2026\nSkills\nReact, HTML\nProjects\nStudent portal\n• Built a responsive portal in order to display results for 25 students.\n• Helped a team develop a prototype using React.";
test("role rewrite keeps source sections and rejects fabricated skills and metrics", () => {
  const plan = propose(student, "Frontend Developer, React, SQL", [
    { id: 1, text: "Built a SQL portal for 99 students." },
    { id: 2, text: "Led a team using React." },
  ]);
  assert.ok(!plan.changes.some((x) => x.ai));
  const out = assemble(plan);
  assert.match(out, /25 students/);
  assert.match(out, /B.Tech 2026/);
  assert.match(out, /Helped a team develop a prototype/);
  assert.doesNotMatch(out, /SQL|99 students/);
});
test("reviewed model edits are reversible and the prompt uses role context", async () => {
  const edits = await generateEdits(
    student,
    "Frontend Developer",
    async (messages) => {
      const payload = JSON.parse(messages[1].content);
      assert.equal(payload.target, "Frontend Developer");
      assert.doesNotMatch(
        messages[1].content,
        /student@example.com|B.Tech 2026/,
      );
      return {
        edits: [
          {
            id: 1,
            text: "Built a responsive portal to display results for 25 students.",
          },
        ],
      };
    },
  );
  const plan = propose(student, "Frontend Developer", edits);
  assert.equal(plan.changes[0].ai, true);
  assert.match(assemble(plan, [1]), /in order to/);
  assert.doesNotMatch(assemble(plan), /in order to/);
});
test("rewrites preserve qualifiers, attribution, metrics and evidence boundaries", () => {
  const item = prepare(student).items[0];
  for (const bad of [
    "Built a portal for 25 teams.",
    "Built a portal for 20 students.",
    "Built a SQL portal for 25 students.",
  ])
    assert.equal(grounded(item, bad, "SQL"), false);
  assert.equal(
    grounded(
      { source: "Assisted a team with building a prototype for students." },
      "Assisted students building a prototype.",
      "",
    ),
    false,
  );
});

import { chooseModel } from "./select-model.mjs";
test("unavailable first model, blocked second, successful third", async () => {
  const calls = [];
  const pick = await chooseModel("old-model", async (id) => {
    calls.push(id);
    if (calls.length === 1) throw fault(404);
    if (calls.length === 2) throw fault(403);
  });
  assert.deepEqual(calls, [
    "old-model",
    "openai/gpt-oss-20b",
    "openai/gpt-oss-120b",
  ]);
  assert.equal(pick, "openai/gpt-oss-120b");
});
test("no model retries for rejected keys or rate limits", async () => {
  for (const code of [401, 429, 500]) {
    let n = 0;
    await assert.rejects(
      chooseModel("old-model", async () => {
        n++;
        throw fault(code);
      }),
    );
    assert.equal(n, 1);
  }
});
test("do not print key accidentally pasted into model setting", async () => {
  const log = [];
  await chooseModel(
    "gsk_fake_secret",
    async () => {},
    (x) => log.push(x),
  );
  assert.doesNotMatch(log.join(""), /gsk_/);
});

import { audit, mentions } from "./audit.mjs";
test("skill frequency respects aliases and word boundaries", () => {
  assert.equal(
    mentions("React.js, React ReactJS React and reactive", [
      "react",
      "reactjs",
      "react.js",
    ]),
    4,
  );
  assert.equal(mentions("JavaScript", ["Java"]), 0);
});
test("six-section report detects years, counts and weaker bullets", () => {
  const cv =
    "Student Name\nFrontend Developer\nSkills\nReact, JavaScript, teamwork\nProjects\n• Wrote 12 tests for a booking form.\n• Developed a booking form in React.\nEducation\nB.Tech";
  const posting =
    "4+ years of experience. Required: TypeScript, React, communication, HTML5. React and unit testing.";
  const scorecard = score(cv, posting);
  const a = audit(cv, posting, scorecard);
  assert.equal(a.years, "4");
  assert.equal(a.rows.find((r) => r.name === "react").jd, 2);
  assert.equal(a.rows.find((r) => r.name === "react").cv, 2);
  assert.equal(a.rows.find((r) => r.name === "typescript").required, true);
  assert.equal(a.rows.find((r) => r.name === "communication").soft, true);
  assert.equal(a.weak.length, 1);
  assert.equal(
    scorecard.checks.find((c) => c.name === "Measurable results").points,
    10,
  );
});
test("student feedback separates evidence from lists and distinguishes metrics", () => {
  const cv =
    "Sample Name\nSummary\nStrong communicator with a passion for clean interfaces.\nSkills\nReact, JavaScript\nExperience\n• Used Google Analytics to track campaigns.\n• Built 5+ responsive modules.\n• Completed full project delivery lifecycle.\nProjects\nDesigned a portal for 500+ student records. Built forms in JavaScript. Resolved 8 UI/logic bugs.\nEducation\nSample College | 2020 – 2024";
  const jd =
    "React developer with JavaScript, TypeScript and testing experience.";
  const a = audit(cv, jd, score(cv, jd));
  assert.equal(a.weak.length, 3); // count the separate forms statement in the project too
  assert.equal(a.buzz.length, 1);
  assert.equal(a.dateIssues.length, 1);
  assert.equal(a.bulletIssues.length, 1);
  assert.equal(a.rows.find((r) => r.name === "react").proof, 0);
  assert.equal(a.rows.find((r) => r.name === "javascript").proof, 1);
});
test("draft-only report needs no job and flags reverse date order", () => {
  const cv =
    "Name\nExperience\nRole A | Jun 2020 – Jul 2021\nRole B | Feb 2022 – Mar 2024\nSkills\nPython";
  const a = audit(cv, "", { general: true, hit: [] });
  assert.equal(a.rows[0].name, "python");
  assert.match(a.dateIssues[0].tip, /recent/);
});

import { assess, refine } from "./analysis.mjs";
test("analysis weights and evidence", () => {
  const r = assess(
    "Test Name\nSkills\nReact.js, JS, React, JavaScript\nProjects\nBuilt React tools for 50 users. Designed a new dashboard.",
    "Required: React, JavaScript, TypeScript, CSS",
  );
  assert.equal(r.checks.length, 18);
  assert.ok(r.checks.some((c) => c.name === "PDF characters"));
  assert.deepEqual(
    r.categories.map((c) => c.max),
    [20, 40, 15, 15, 10],
  );
  assert.equal(
    r.total,
    Math.round(r.match.parts.reduce((n, c) => n + c.points, 0)),
  );
  assert.equal(r.draft.duplicates.length, 2);
  assert.match(r.draft.text, /Built React tools for 50 users/);
  assert.doesNotMatch(r.draft.text, /TypeScript/);
  assert.equal(r.draft.split, 2);
  assert.equal(refine(r.draft.text).duplicates.length, 0);
});
test("preserve qualifiers and work mentions across skill groups", () => {
  const r = refine(
    "Technical Skills\nWeb: React, React.js, JS\nTools: Git, JavaScript, Python (basic)\nExperience\nBuilt a dashboard using JavaScript and React.",
  );
  assert.equal(r.duplicates.length, 2);
  assert.match(r.text, /Python \(basic\)/);
  assert.match(r.text, /using JavaScript and React/);
});
test("recognize alternatives and missing soft skills", () => {
  const r = assess(
    "Skills\nSass, React\nProjects\nBuilt a React frontend for users.",
    "React, Angular or Vue and Tailwind CSS or Sass. Willingness to learn.",
  );
  assert.deepEqual(
    r.a.rows.filter((x) => !x.cv).map((x) => x.name),
    ["willingness to learn"],
  );
});
test("written feedback flags the exact comma, optional links and vague phrases", () => {
  const cv =
    "Sample Student\nstudent@example.org | +91 9000000000\nSummary\nMotivated MCA graduate with knowledge of manual testing. Eager to grow in a professional environment.\nExperience\nWorked with Python to preprocess records.\nGained practical exposure to machine learning.\nDeveloped basic web pages using HTML and CSS.\nCertifications\nLearned Software Testing concepts,Testing Types and QA practices.\nEducation\nMCA 2025\nTechnical Skills\nSQL, Selenium, TestNG, DDL\nSoft Skills\nCommunication, Analytical Thinking";
  const r = assess(
    cv,
    "Junior Frontend Developer with HTML, CSS, React and Git.",
  );
  assert.equal(r.a.corrections.length, 1);
  assert.match(r.a.corrections[0].tip, /concepts, Testing/);
  assert.match(r.draft.text, /concepts, Testing/);
  assert.equal(r.a.buzz.length, 2);
  assert.equal(r.a.weak.length, 3);
  assert.deepEqual(r.a.missing, ["Job title", "Portfolio or website"]);
  assert.match(r.a.fields.find((x) => x[0] === "Hard skills")[1], /DDL/);
  assert.equal(r.categories[3].count, 2);
});
const demo16 =
  "Example Student\nexample@example.org | +91 9000000000 | github.com/example\nSkills\nHTML5, CSS3, JS, React.js, Git, REST APIs\nProjects\nBuilt a responsive dashboard with React.\nDeveloped a payment portal.\nEducation\nB.Tech in Computer Science & Business Systems";
test("worked frontend example and supported additions", () => {
  const p = profiles.find((x) => x.title === "Frontend Developer");
  const run = (cv) => assess(cv, p.description, parseSkills(p.skills), p);
  const r = run(demo16);
  assert.equal(r.total, 74);
  assert.deepEqual(
    r.match.parts.map((c) => c.points),
    [40, 2.1, 12, 10, 10],
  );
  assert.equal(run(demo16.replace("JS,", "JS, JavaScript, JS,")).total, 74);
  assert.equal(
    run(
      demo16.replace(
        "JS,",
        "JS, Flexbox, Grid, Media queries, ES6+, Form validation, DevTools,",
      ),
    ).total,
    87,
  );
  assert.doesNotMatch(r.draft.text, /DevTools|Figma|Flexbox/);
  assert.equal(run(r.draft.text).total, 74);
});
test("reject a rewrite that silently drops responsive design", () => {
  assert.equal(
    grounded(
      prepare(student).items[0],
      "Built a portal to display results for 25 students.",
      "Frontend developer",
    ),
    false,
  );
});
test("required terms outweigh optional terms", () => {
  const jd = "Required: React, JavaScript.\nPreferred: Figma.";
  const a = assess(demo16, jd),
    b = assess(demo16.replaceAll("React", "Figma"), jd);
  assert.ok(a.total > b.total);
});

import { semantic, embed } from "./semantic.mjs";
import { optionalCuts } from "./rewrite.mjs";
const semCV =
  "Example Student\nProjects\n• Built dashboards to track weekly sales performance and revenue.\n• Designed a new user interface with mobile layouts.\n• Improved onboarding for 50 users.";
const semJob =
  "Create visual reports showing sales trends. Develop responsive websites for smartphones. Required: Kubernetes.";
test("bundled MiniLM embeds locally and aligns paraphrases without inventing Kubernetes", async () => {
  const [v] = await embed(["Sales trends"]);
  assert.equal(v.length, 384);
  assert.ok(Math.abs(Math.hypot(...v) - 1) < 0.001);
  const s = await semantic(semCV, semJob);
  assert.match(s.matches[0].source, /sales/);
  assert.match(s.matches[1].source, /mobile/);
  assert.ok(s.matches[0].similarity > 0.4);
  assert.ok(assess(semCV, semJob).miss.includes("kubernetes"));
  const edits = await generateEdits(
    semCV,
    semJob,
    async (messages) => {
      const body = JSON.parse(messages[1].content);
      assert.equal(body.items[0].id, s.ranking[0].id);
      assert.ok(body.items[0].nearestRequirement);
      return {
        edits: [
          { id: 1, text: "Built Kubernetes dashboards for sales." },
          { id: 3, text: "Improved onboarding for 90 users." },
        ],
      };
    },
    true,
    s.ranking,
  );
  assert.deepEqual(edits, []);
});
test("optional cuts preserve first bullets, numbers and exact target skills", () => {
  const plan = propose(semCV, semJob);
  const options = optionalCuts(plan, semJob);
  assert.deepEqual(
    options.map((o) => o.id),
    [2],
  );
  assert.match(assemble(plan), /mobile layouts/);
  assert.doesNotMatch(assemble(plan, [], [2]), /mobile layouts/);
  assert.match(assemble(plan, [], [2]), /50 users/);
});
test("rewrite cannot promote assistance or aspirations into work", () => {
  for (const [source, edit] of [
    [
      "Worked with a senior developer on a web portal.",
      "Worked as a senior developer on a portal.",
    ],
    [
      "Aspiring analyst learning Python for customer data analysis.",
      "Analyst using Python for data analysis.",
    ],
    [
      "Assisted the team that built a React portal for 12 clients.",
      "Built a React portal for 12 clients.",
    ],
  ])
    assert.equal(grounded({ source }, edit, "React"), false);
});

import { inspectText } from "./cleanup.mjs";
test("Upload cleanup preserves contact details, technical names and results", () => {
  const input =
    "📞 +91 9000000000\n📧 test@ex\u200bample.org\n🔗 https://github.com/test\n➢Built C++ and C# tools, .NET + 35%\n\uf0b7 SQL\u00a0and Java\u00adScript";
  const result = inspectText(input);
  assert.equal(
    result.text.trim().replace(/^ +/gm, ""),
    "+91 9000000000\ntest@example.org\nhttps://github.com/test\n• Built C++ and C# tools, .NET + 35%\n• SQL and JavaScript",
  );
  assert.equal(result.manual, 0);
  assert.equal(result.penalty, 3);
  assert.equal(inspectText(result.text).issues.length, 0);
  assert.equal(result.issues[2].line, 2);
});
test("Unknown glyphs are retained and flagged", () => {
  const result = inspectText("Zoë 李\nRésumé \ufffd");
  assert.equal(result.text, "Zoë 李\nRésumé \ufffd");
  assert.equal(result.manual, 2);
});
test("Only earned format points can be restored by symbol cleanup", () => {
  const raw =
    "Student Example\n📧 student@example.com\nSkills\nReact, JavaScript\nProjects\n➢ Built a React\u200b app for 25 students.\nEducation\nB.Tech";
  const job = "Frontend developer requiring React and JavaScript and HTML5";
  const a = assess(raw, job),
    b = assess(a.cleanup.text, job);
  assert.equal(b.total - a.total, 3);
  assert.deepEqual(a.match.parts.slice(0, 4), b.match.parts.slice(0, 4));
  assert.equal(inspectText(a.draft.text).issues.length, 0);
});

const forRole19 = (title, cv) => {
  const p = profiles.find((p) => p.title === title);
  return assess(cv, p.description, parseSkills(p.skills), p);
};
test("every preset separates core and supporting terms and respects the role's list", () => {
  for (const p of profiles) {
    const a = forRole19(
      p.title,
      "Candidate Name\nSkills\nUnrelated\nProjects\n• Reviewed a course assignment.",
    );
    assert.ok(a.match.other.length && a.match.core.length, p.title);
    assert.equal(
      a.match.other.length + a.match.core.length,
      parseSkills(p.skills).length,
      p.title,
    );
    assert.equal(a.draft.additions.length, 0, p.title);
  }
});
test("other terms need affirmative evidence from the same entry and are used once", () => {
  const raw =
    demo16 +
    "\nExperience\n• Built reusable React components for 25 students.\n• Tested pages in Chrome and Firefox.\n• Validated form inputs for a portal.\n• Validated form inputs for a second portal.\n• Learning to use CSS @media rules.\n• Never used display: flex.";
  const a = forRole19("Frontend Developer", raw),
    b = forRole19("Frontend Developer", a.draft.text);
  assert.equal(a.match.parts[1].detail, "1 of 12 matched");
  assert.equal(b.match.parts[1].detail, "4 of 12 matched");
  assert.equal(b.draft.additions.length, 0);
  assert.ok(b.total > a.total);
  assert.equal(a.draft.text.match(/form validation/gi).length, 1);
  assert.doesNotMatch(
    a.draft.text,
    /Figma|Flexbox|media queries|TypeScript|DevTools/i,
  );
  assert.match(a.draft.text, /25 students/);
});
test("rewrite uses real evidence in non-technical and technical roles", () => {
  for (const [title, source, expected] of [
    [
      "HR Associate",
      "Onboarded 12 new employees.",
      "onboarding for 12 new employees",
    ],
    ["QA Tester", "Reported bugs in Jira for the portal.", "bug reporting"],
    [
      "Data Analyst",
      "Created interactive charts in Excel.",
      "data visualization",
    ],
    [
      "Financial Analyst",
      "Created revenue forecasts for 3 clients.",
      "forecasting",
    ],
    [
      "Generative AI Engineer",
      "Used large language models and retrieval-augmented generation.",
      "(RAG)",
    ],
    ["Cloud Engineer", "Monitored network uptime in production.", "monitoring"],
    ["Marketing", "Wrote blog content each week.", "content writing"],
    [
      "Cybersecurity Analyst",
      "Analyzed server logs each week.",
      "log analysis",
    ],
  ]) {
    const cv = "Test Student\nSkills\nExcel\nProjects\n• " + source;
    const a = forRole19(
      title === "Marketing" ? "Digital Marketing Associate" : title,
      cv,
    );
    assert.ok(
      a.draft.text.toLowerCase().includes(expected.toLowerCase()),
      title,
    );
    assert.doesNotMatch(a.draft.text, /React|Figma|Flexbox|Chrome/);
  }
});
test("report-driven AI prompt includes evidence and preserves missing tools as exclusions", async () => {
  const jd =
    "Data Analyst. SQL, Python, data visualization, statistics and Tableau.";
  const a = assess(
    "Sam Student\nemail@example.org\nProjects\n• Created interactive charts in order to show revenue for 25 stores.\nEducation\nB.Tech 06/2025",
    jd,
  );
  assert.match(a.draft.text, /Jun 2025/);
  const edits = await generateEdits(
    a.draft.text,
    jd,
    async (messages) => {
      const data = JSON.parse(messages[1].content);
      assert.ok(data.audit.otherJobKeywords.includes("data visualization"));
      assert.ok(data.audit.unsupportedDoNotAdd.includes("tableau"));
      assert.ok(data.audit.originalChecks.includes("Target coverage"));
      assert.ok(!messages[1].content.includes("email@example.org"));
      const src = data.items[0].source;
      return {
        edits: [
          { id: 1, text: "Built Tableau charts for 150 stores." },
          { id: 1, text: src.replace("in order to", "to") },
        ],
      };
    },
    false,
    [],
    undefined,
    ["Target coverage"],
  );
  assert.equal(edits.length, 1);
  const out = assemble(propose(a.draft.text, jd, edits));
  assert.match(out, /data visualization to show revenue for 25 stores/);
  assert.doesNotMatch(out, /Tableau|150/);
});

import { checksFor, applyFix, carefulReview } from "./selective.mjs";
const source20 =
  "Dana Example\nstudent@example.org | +91 9000000000\nSkills\nPython, SQL, Excel\nProjects\n- Built a student portal for 25 students.\nEducation\nB.Tech Jun 2025";
const job20 = "Required: Python, SQL and Excel. Work with data.";
const check20 = (t, meta = {}) => checksFor(t, assess(t, job20), meta);
test("a clean resume stays byte-for-byte unchanged and the model cannot rewrite a good sentence", async () => {
  const a = assess(source20, job20);
  assert.deepEqual(check20(source20, { pages: 1, fresher: true }), []);
  const result = await carefulReview(source20, a, job20, {}, async () => ({
    edits: [{ id: 0, text: "Built a portal for 25 students." }],
  }));
  assert.equal(result.status, "NO_CHANGES");
  assert.deepEqual(result.edits, []);
  const no = await carefulReview(
    source20,
    a,
    job20,
    {},
    async () => "NO_CHANGES",
  );
  assert.equal(no.status, "NO_CHANGES");
});
test("each fix is restricted to its original line and preserves names, marks and values", () => {
  const text =
    source20
      .replace("Built", "Devoloped")
      .replace("Education", "Experience\nAcme Ltd | 02/2024\nEducation") +
    "\nGrade 9.3/10";
  const items = check20(text);
  assert.equal(
    applyFix(
      text,
      items.find((x) => x.type === "Spelling & grammar"),
    ),
    text.replace("Devoloped", "Developed"),
  );
  assert.equal(
    applyFix(
      text,
      items.find((x) => x.type === "Date format"),
    ),
    text.replace("02/2024", "Feb 2024"),
  );
  assert.equal(
    check20(text.replace("02/2024", "Feb 2024")).filter(
      (x) => x.type === "Date format",
    ).length,
    0,
  );
});
test("require a user answer for missing sections, invalid contacts and keywords", () => {
  const text =
    "Student\nBad@mail | 1234567\nExperience\nAssisted with a pilot.";
  const issues = check20(text);
  for (const type of [
    "Skills",
    "Projects",
    "Education",
    "Phone",
    "Email",
    "Keyword",
  ])
    assert.ok(issues.some((x) => x.type === type && x.field));
  const skill = issues.find((x) => x.term === "excel");
  assert.throws(() => applyFix(text, skill, "Excel, SQL"));
  assert.throws(() => applyFix(text, skill, ""));
  assert.equal(applyFix(text, skill, "Excel"), text + "\nSkills\nExcel");
  assert.throws(() =>
    applyFix(
      text,
      issues.find((x) => x.type === "Phone"),
      "123",
    ),
  );
  assert.throws(() =>
    applyFix(
      text,
      issues.find((x) => x.type === "Email"),
      "me@invalid",
    ),
  );
});
test("length, layout and long bullets use measured evidence", () => {
  const issues = check20(source20, {
    pages: 2,
    fresher: true,
    layout: ["image", "table"],
    long: ["- Built a student portal for 25 students."],
  });
  for (const type of ["Length", "Layout", "Long bullet"])
    assert.ok(issues.some((x) => x.type === type));
  assert.ok(
    !check20(source20, { pages: 2, fresher: false }).some(
      (x) => x.type === "Length",
    ),
  );
});
test("AI review keeps unsupported skills, roles, metrics and contact data out", async () => {
  const raw = source20
    .replace(
      "Built a student portal",
      "Built a student portal in order to show results",
    )
    .replace("Excel", "Word");
  const result = await carefulReview(
    raw,
    assess(raw, job20),
    job20,
    {},
    async (messages) => {
      assert.doesNotMatch(messages[1].content, /student@example|9000000000/);
      return {
        edits: [
          { id: 0, text: "Led an Excel project for 250 students." },
          {
            id: 0,
            text: "Built a student portal to show results for 25 students.",
            reason: "Shorten the phrase.",
          },
        ],
      };
    },
  );
  assert.equal(result.edits.length, 1);
  assert.equal(
    result.edits[0].after,
    "- Built a student portal to show results for 25 students.",
  );
  assert.ok(result.questions.some((q) => q.includes("excel")));
});
