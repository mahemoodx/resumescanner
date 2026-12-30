import { Radar, Rail, Summary, colors } from "./Navigator.jsx";
import React, { useState } from "react";

import { name } from "./Dashboard.jsx";
const descriptions = [
  "",
  "Check whether your work shows measurable results and review spelling, punctuation and repeated words.",
  "Compare the skills in your resume with the target. Use examples from your own work to support each claim.",
  "Check date consistency, document length and the way you present each contribution.",
  "Review the information extracted from your resume. Confirm any missing details against the original.",
  "Review your tone, identify passive phrasing and replace generic claims with specific evidence.",
];
const tabs = ["Overview", "Content", "Skills", "Format", "Sections", "Style"];
function Check({ title, flag, children }) {
  return (
    <div
      className={
        "auditCheck " +
        (/pass/i.test(flag)
          ? "pass15"
          : /word count|no target/i.test(flag)
            ? "neutral15"
            : "review15")
      }
    >
      <h3>
        {title}
        <small className={/pass/i.test(flag) ? "ok10" : "warn10"}>{flag}</small>
      </h3>
      {children}
    </div>
  );
}
function SkillList({ rows, soft, role, general }) {
  const list = rows.filter((r) => r.soft === soft),
    missing = list.filter((r) => !r.cv).length;
  return (
    <Check
      title={soft ? "Soft skills" : "Hard skills"}
      flag={
        !list.length
          ? "No target terms"
          : missing
            ? missing + " missing"
            : "Pass"
      }
    >
      {list.length ? (
        <table>
          <thead>
            <tr>
              <th>Skill</th>
              {!general && <th>{role ? "Role profile" : "Job description"}</th>}
              <th>Your resume</th>
            </tr>
          </thead>
          <tbody>
            {list
              .sort((x, y) => Number(!!x.cv) - Number(!!y.cv))
              .map((r) => (
                <tr className={r.cv ? "yes14" : "no14"} key={r.name}>
                  <td>
                    {r.cv ? "✓ " : "× "}
                    {name(r.name)} {r.required && <small>· Required</small>}
                    {r.cv > 0 && (
                      <small className="proof11">
                        {r.proof
                          ? "Mentioned in work or projects"
                          : "No work or project mention detected"}
                      </small>
                    )}
                    <details>
                      <summary>View evidence</summary>
                      {r.sample ||
                        (r.cv
                          ? "Listed outside project or work evidence."
                          : "No match found. Include only if you have used it.")}
                    </details>
                  </td>
                  {!general && <td>{r.jd}</td>}
                  <td>
                    <b className={r.cv ? "ok10" : "warn10"}>{r.cv}</b>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      ) : (
        <p>No recognized skills in this category for the target.</p>
      )}
    </Check>
  );
}
function quantify(line) {
  if (/gained practical|gained exposure/i.test(line))
    return "Name a task you completed yourself and the result you observed. Keep coursework separate from professional experience.";
  if (/google analytics|search console|campaign/i.test(line))
    return "How many campaigns or reports did you track? Use a verified change in clicks or traffic if available.";
  if (/lifecycle|deployment|delivery cycle/i.test(line))
    return "State the number of releases or components delivered, or the delivery time if recorded.";
  if (/api|performance|speed/i.test(line))
    return "If measured, report the response time before and after your change, or the number of endpoints integrated.";
  if (/seo|amazon|product listing/i.test(line))
    return "Use a verified product count or a change in organic traffic over a named period.";
  if (/website|wordpress|page/i.test(line))
    return "If known, include the number of pages you worked on or devices you tested. Explain what changed for users.";
  if (/dashboard|data|sql|report/i.test(line))
    return "Add the number of records analyzed, people served or hours saved per report.";
  if (/test|bug/i.test(line))
    return "Include the number of tests or defects resolved if you tracked them.";
  return "Describe the scale of the work or an observed result. Use a figure only if you can verify it.";
}
function Issues({ items }) {
  return items.map(({ line, section, tip, parts }, i) => (
    <div className="suggest10" key={i}>
      <small className="loc11">{section.replace(/:$/, "")}</small>
      <div className="quote11">{line}</div>
      <p>{tip}</p>
      {parts?.length > 1 && (
        <>
          <b>Suggested bullet split</b>
          <ul>
            {parts.map((part, k) => (
              <li key={k}>{part}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  ));
}
const count = (n) => (n ? n + " suggestion" + (n === 1 ? "" : "s") : "Pass");
export default function Report({
  report,
  resume,
  job,
  children,
  pages,
  open,
  letter,
}) {
  const [tab, T] = useState(0);
  const a = report.a;
  React.useEffect(() => {
    const btn = root.current?.querySelector(".tabs10 [aria-pressed=true]");
    if (btn) {
      const bar = btn.parentNode;
      if (bar.scrollWidth > bar.clientWidth)
        bar.scrollLeft =
          btn.offsetLeft - (bar.clientWidth - btn.offsetWidth) / 2;
    }
  }, [tab]);
  const gaps = a.rows.filter((r) => !r.cv).map((r) => name(r.name)),
    hits = a.rows.filter((r) => r.cv).map((r) => name(r.name));
  const unsupported = a.rows
    .filter((r) => r.cv && !r.proof && !r.soft)
    .map((r) => name(r.name));
  const proven = a.rows.filter((r) => r.proof).map((r) => name(r.name));
  const focus = a.fields.find(([key]) => key === "Summary")?.[1] || "";
  const qaToWeb =
    /front[- ]?end|web developer/i.test(job) &&
    /manual testing|selenium|software testing|quality assurance|\bqa\b/i.test(
      focus,
    ) &&
    !/front[- ]?end|web develop/i.test(focus);
  const root = React.useRef();
  React.useEffect(() => {
    const el = root.current;
    const pages = Array.from(el.querySelectorAll(".auditPage"));
    function sync() {
      if (!el.getClientRects().length) return;
      const active = pages.findLastIndex(
        (x) =>
          x.getBoundingClientRect().top <= Math.min(innerHeight * 0.3, 210),
      );
      if (active >= 0) T(active);
    }
    window.addEventListener("scroll", sync, { passive: true });
    return () => window.removeEventListener("scroll", sync);
  }, []);
  function jump(i) {
    T(i);

    root.current
      .querySelectorAll(".auditPage")
      [i]?.scrollIntoView({ block: "start" });
  }
  const page = (index, content) => (
    <div className={"auditPage " + (tab === index ? "current" : "")}>
      <article className="auditCard" style={{ "--accent": colors[index - 1] }}>
        <h2>
          {tabs[index]}{" "}
          <button className="top11" onClick={() => jump(0)}>
            ↑ Overview
          </button>
        </h2>
        <div>
          <p className="intro15">{descriptions[index]}</p>
          <Summary item={report.categories[index - 1]} index={index - 1} />
          {content}
          {!report.general && (
            <details className="checks14">
              <summary>How to improve this topic</summary>
              {report.categories[index - 1].checks.map((c) => (
                <div className="metric" key={c.name}>
                  <div className="summary">
                    {c.name}
                    <b>
                      {c.points} / {c.max}
                    </b>
                  </div>
                  {c.points < c.max && <p>{c.tip}</p>}
                </div>
              ))}
            </details>
          )}
        </div>
      </article>
    </div>
  );
  return (
    <div className={"audit all11 " + (open ? "workspace14" : "")} ref={root}>
      <div className="tabs10" aria-label="Analysis sections">
        {tabs.map((t, i) => (
          <button aria-pressed={tab === i} key={t} onClick={() => jump(i)}>
            {t}
            {i > 0 && report.categories[i - 1].count > 0 && (
              <span>{report.categories[i - 1].count}</span>
            )}
          </button>
        ))}
      </div>
      {open && (
        <Rail
          report={report}
          open={open}
          letter={letter}
          jump={jump}
          tab={tab}
        />
      )}
      <div className="pages14">
        <div className={"auditPage " + (tab === 0 ? "current" : "")}>
          <article className="auditCard lead10">
            <h2>
              Overview{" "}
              <span>
                {report.general
                  ? "Resume review"
                  : "Match score · " + report.total + "/100"}
              </span>
            </h2>
            {report.general && (
              <p>
                Select a role or paste a job description above to see the match
                score and missing skills.
              </p>
            )}
            <p>
              {qaToWeb &&
                "Your summary emphasizes software testing. For this front-end role, lead with an interface you built and describe how people used it. "}
              {proven.length
                ? "Your work and project sections mention " +
                  proven.slice(0, 5).join(", ") +
                  ". "
                : hits.length
                  ? "Your resume lists " + hits.slice(0, 5).join(", ") + ". "
                  : "No recognized skill matches yet. "}
              {!report.general && gaps.length
                ? "The target also mentions " +
                  gaps.slice(0, 5).join(", ") +
                  ". Review these gaps before applying."
                : null}
            </p>
            {a.years && (
              <p className="warning10">
                The posting mentions {a.years}+ years of experience. Confirm the
                requirement against your actual work dates. The score does not
                verify years of experience.
              </p>
            )}
            {!report.general && (
              <div className="match16">
                <h3>How your match score was calculated</h3>
                {report.match.parts.map((row) => (
                  <div className="field10" key={row.name}>
                    <b>{row.name}</b>
                    <div>{row.detail}</div>
                    <b>{row.max ? row.points + " / " + row.max : "N/A"}</b>
                  </div>
                ))}
                {[
                  ["Core skills", report.match.core],
                  ["Other job keywords", report.match.other],
                ].map(
                  ([title, rows]) =>
                    rows.length > 0 && (
                      <div key={title} className="term16">
                        <b>{title}</b>
                        {[true, false].map((ok) => {
                          const terms = rows
                            .filter((r) => !!r.cv === ok)
                            .map(
                              (r) =>
                                name(r.name) +
                                (r.required ? " (required)" : ""),
                            );
                          return terms.length ? (
                            <p
                              key={String(ok)}
                              className={ok ? "got16" : "gap16"}
                            >
                              {ok ? "Matched" : "Missing"} · {terms.join(", ")}
                            </p>
                          ) : null;
                        })}
                      </div>
                    ),
                )}
                <p>
                  Each group earns points in proportion to matches. Explicit
                  requirements count twice within the group. Repetition earns no
                  extra credit. The final estimate rounds to the nearest whole
                  number.
                </p>
              </div>
            )}
            {open && <Semantic data={report.semantic} />}
            <div className={report.general ? "" : "overview14"}>
              {!report.general && (
                <div className="radarBox16">
                  <Radar data={report.categories} />
                  <small>
                    Editing checklist · separate from the match score
                  </small>
                </div>
              )}
              <div className="high10">
                <div>
                  <h3>Highlights</h3>
                  <ul>
                    {(a.highlights.length
                      ? a.highlights
                      : report.checks
                          .filter((c) => c.points > 0)
                          .map((c) => c.name + " · " + c.points + "/" + c.max)
                          .slice(0, 3)
                    ).map((l, i) => (
                      <li key={i}>{l.replace(/^[•-]\s*/, "")}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3>Improvements</h3>
                  <ul>
                    {!!unsupported.length && (
                      <li>
                        {unsupported.slice(0, 3).join(", ")} appeared outside
                        work and projects. If you used these skills, name the
                        deliverable and your contribution.
                      </li>
                    )}
                    {!!gaps.length && (
                      <li>
                        Check {gaps.slice(0, 4).join(", ")} against the target.
                        Leave out any skill you have not used.
                      </li>
                    )}
                    {!!a.weak.length && (
                      <li>
                        Review {a.weak.length}{" "}
                        {a.weak.length === 1 ? "statement" : "statements"} for
                        measurable outcomes.
                      </li>
                    )}
                    {!!a.bulletIssues.length && (
                      <li>
                        Break up dense descriptions in{" "}
                        {a.bulletIssues[0].section}.
                      </li>
                    )}
                    {!!a.missing.length && (
                      <li>
                        Check for missing information in {a.missing.join(", ")}.
                      </li>
                    )}
                    {qaToWeb ? (
                      <li>
                        Keep your testing experience, but show the pages you
                        built first. Link to a working example if available.
                      </li>
                    ) : (
                      <li>
                        Lead with your most relevant project and your own
                        contribution.
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            </div>
            {open && (
              <div className="ready14">
                <div>
                  <b>Review your resume</b>
                  <small>
                    Start with the original. Choose changes individually and
                    confirm any missing skills.
                  </small>
                </div>
                <button onClick={open}>Review resume →</button>
              </div>
            )}
          </article>
        </div>
        {page(
          1,
          <>
            {a.actions.length < 3 && (
              <p>
                We found fewer than three action statements. If possible, show
                more of your work through specific contributions.
              </p>
            )}
            <Check
              title="Measurable results"
              flag={
                !a.actions.length
                  ? "Needs review"
                  : a.weak.length
                    ? count(a.weak.length)
                    : "Pass"
              }
            >
              <p>
                {a.actions.length - a.weak.length} of {a.actions.length}{" "}
                detected statements include a possible metric.
              </p>
              {a.weak.map((l, i) => (
                <div className="suggest10" key={i}>
                  <small className="loc11">Resume statement {i + 1}</small>
                  <div className="quote11">{l}</div>
                  <p>{quantify(l)}</p>
                </div>
              ))}
            </Check>
            <Check
              title="Spelling & grammar"
              flag={
                a.language.length
                  ? count(a.language.length)
                  : "Basic check passed"
              }
            >
              <Issues items={a.corrections} />
              <p>
                {!a.language.length &&
                  "No common typos, missing comma spaces or repeated function words detected. "}
                This is a limited English check. Proofread the final draft.
              </p>
            </Check>
          </>,
        )}
        {page(
          2,
          <>
            <p>
              Counts include recognized spelling variations. A mention does not
              establish proficiency.{" "}
              {report.general
                ? "Add a job target to compare your skills."
                : report.profile
                  ? "Each selected skill counts once in the role profile."
                  : "Review alternatives in the posting before treating a gap as a requirement."}
            </p>
            {[false, true].map((s) => (
              <SkillList
                key={String(s)}
                rows={a.rows}
                soft={s}
                role={report.profile}
                general={report.general}
              />
            ))}
            {report.draft.duplicates.length > 0 && (
              <p>
                Repeated skill entries to review ·{" "}
                {report.draft.duplicates.join(", ")}. Work examples are
                preserved.
              </p>
            )}
            {unsupported.length > 0 && (
              <div className="suggest10">
                <b>Skills to support with evidence</b>
                <p>{unsupported.join(", ")}.</p>
                <p>
                  Connect each to a real task. For example, describe the
                  component you built, what you contributed and how you checked
                  it worked.
                </p>
              </div>
            )}
            <p>Only claim skills you can demonstrate in an interview.</p>
          </>,
        )}
        {page(
          3,
          <>
            <Check
              title="PDF characters"
              flag={count(report.cleanup.issues.length)}
            >
              <p>
                {report.cleanup.fixed} proposed character fixes ·{" "}
                {report.cleanup.manual} to review manually.
              </p>
              <p>
                Each type of risky character costs one earned format point, up
                to three. Spacing and joined letters are free to fix.
                {!report.general &&
                  " Deduction for this upload: " +
                    report.match.deduction +
                    " points."}
              </p>
              {report.cleanup.issues.length > 0 && (
                <ul>
                  {[...new Set(report.cleanup.issues.map((x) => x.kind))].map(
                    (kind) => {
                      const group = report.cleanup.issues.filter(
                        (x) => x.kind === kind,
                      );
                      return (
                        <li key={kind}>
                          {kind} · {group.length} found · Lines{" "}
                          {[...new Set(group.map((x) => x.line))].join(", ")}
                        </li>
                      );
                    },
                  )}
                </ul>
              )}
            </Check>
            <Check
              title="Date formatting"
              flag={
                a.dates.length ? count(a.dateIssues.length) : "Check manually"
              }
            >
              <p>
                {a.dates.length
                  ? "Dates found: " + a.dates.join(" · ")
                  : "No dated entries identified."}
              </p>
              <p>
                List recent entries first in each section. Use consistent dates
                such as Jun 2025 – Aug 2025, without exact days. Verify any
                dates inferred from the text.
              </p>
              {!!a.dates.length && (
                <ul className="dates14">
                  {[
                    [/recent|start date/, "Chronological order"],
                    [/Add the month/, "Month and year"],
                    [/exact day/, "No day-level dates"],
                    [/same month/, "Consistent date style"],
                  ].map(([re, label]) => (
                    <li key={label}>
                      {a.dateIssues.some((x) => re.test(x.tip))
                        ? "Review"
                        : "No flag"}{" "}
                      · {label}
                    </li>
                  ))}
                </ul>
              )}
              <Issues items={a.dateIssues} />
            </Check>
            <Check
              title="Resume length"
              flag={
                pages
                  ? pages <= 2
                    ? "Pass"
                    : "Review"
                  : a.words > 850
                    ? "Review"
                    : "Word count only"
              }
            >
              <p>
                {a.words} words
                {pages
                  ? " · " +
                    pages +
                    (pages === 1 ? " page" : " pages") +
                    " in the uploaded PDF"
                  : ""}
                . Aim for one focused page for early-career applications.
                Confirm length in the PDF preview.
              </p>
            </Check>
            <Check
              title="Bullet points"
              flag={
                a.bulletIssues.length
                  ? count(a.bulletIssues.length)
                  : a.bullets.length
                    ? "Pass"
                    : "Review"
              }
            >
              <p>
                {a.bullets.length} bullet markers detected in work or projects.
                Use a separate bullet for each contribution.
              </p>
              <Issues items={a.bulletIssues} />
            </Check>
          </>,
        )}
        {page(
          4,
          <>
            <Check
              title="Resume fields"
              flag={a.missing.length ? a.missing.length + " to check" : "Pass"}
            >
              <p>
                {a.missing.length
                  ? "Check the original for " +
                    a.missing.join(", ") +
                    ". Add only verified details."
                  : "Core contact, skills, education and work or project fields detected."}
              </p>
            </Check>
            <div className="fields15">
              {a.fields.map(([label, value]) => (
                <div
                  key={label}
                  className={
                    "field10 " + (a.missing.includes(label) ? "missing15" : "")
                  }
                >
                  <b>{label}</b>
                  <div>
                    {value ||
                      (label === "Job title"
                        ? "Add a clear target title below your name. Avoid implying you held a role you have not held."
                        : label === "Portfolio or website"
                          ? "Optional. Include a working link to your own projects, portfolio or professional profile."
                          : a.missing.includes(label)
                            ? "Check the original and add the missing information if available."
                            : "Not detected")}
                  </div>
                </div>
              ))}
            </div>
          </>,
        )}
        {page(
          5,
          <>
            <Check
              title="Voice"
              flag={
                a.passive.length
                  ? count(a.passive.length)
                  : a.actions.length
                    ? "Basic check passed"
                    : "Review actions"
              }
            >
              {a.tone.length > 0 && (
                <div className="tone11">
                  Target tone{" "}
                  {a.tone.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              )}
              <p>
                {a.passive.length
                  ? "Review the following possible passive phrases."
                  : "No common passive constructions found."}
              </p>
              <Issues items={a.passive} />
            </Check>
            <Check
              title="Buzzwords & clichés"
              flag={a.buzz.length ? count(a.buzz.length) : "Basic check passed"}
            >
              {a.buzz.length ? (
                <Issues items={a.buzz} />
              ) : (
                <p>No phrases from the cliché list detected.</p>
              )}
            </Check>
          </>,
        )}
        {children}
        <p className="notice15">
          AI suggestions can make mistakes. Verify every claim before using it.
        </p>
      </div>
    </div>
  );
}

function Semantic({ data }) {
  const [all, show] = useState(false);
  return (
    <div className="semantic17">
      <h3>Semantic matching</h3>
      {!data ? (
        <p>
          Start the local app from the project ZIP for semantic comparisons.
          This standalone page uses keyword matching.
        </p>
      ) : data.error ? (
        <p>{data.error} The keyword estimate remains available.</p>
      ) : !data.matches?.length ? (
        <p>
          Add a summary or project and experience descriptions under clear
          headings to compare your work with the job.
        </p>
      ) : (
        <>
          <p>
            Average cosine similarity <b>{data.average.toFixed(2)}</b> ·{" "}
            {data.matches.length} comparisons · Local MiniLM model
          </p>
          <p>
            Each requirement is paired with the closest resume passage. Higher
            values indicate more similar wording or meaning. Check the evidence
            yourself. Similarity alone never adds a skill or increases your ATS
            score.
          </p>
          {data.limited && (
            <p>
              Showing a partial comparison of up to 32 requirements and 72
              resume excerpts.
            </p>
          )}
          {[...data.matches]
            .sort((a, b) => b.similarity - a.similarity)
            .map((m, i) => (
              <div
                className="field10"
                key={i}
                style={{ display: i >= 3 && !all ? "none" : undefined }}
              >
                <b>{m.requirement}</b>
                <div>{m.source}</div>
                <b>{m.similarity.toFixed(2)}</b>
              </div>
            ))}
          {data.matches.length > 3 && (
            <button onClick={() => show(!all)}>
              {all
                ? "Show fewer comparisons"
                : "Show all " + data.matches.length + " comparisons"}
            </button>
          )}
        </>
      )}
    </div>
  );
}
