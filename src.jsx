import JSZip from "jszip";
import { inspectText } from "./cleanup.mjs";
import ReportDownload from "./ReportDownload.jsx";
import { JobTools } from "./JobTools.jsx";
import Report from "./Report.jsx";
import RolePicker from "./RolePicker.jsx";
import { profiles, parseSkills } from "./roles.mjs";
import Builder from "./Builder.jsx";
import Dashboard from "./Dashboard.jsx";
import React, { useState as state, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Maximize2,
  ScanText,
  FileText,
  BriefcaseBusiness,
  ArrowRight,
  ShieldCheck,
  ArrowLeft,
  Sparkles,
  FlaskConical,
  Printer,
  X,
  BookOpen,
  Upload,
  RotateCcw,
  Check,
} from "lucide-react";
import { assess } from "./analysis.mjs";
import { makePdf } from "./makePdf.js";
const paint = () =>
  new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  );
import mammoth from "mammoth/mammoth.browser.js";
import * as pdf from "pdfjs-dist/build/pdf.mjs";
pdf.GlobalWorkerOptions.workerSrc = URL.createObjectURL(
  new Blob([PDF_WORKER], { type: "text/javascript" }),
);
async function extract(file, notify) {
  if (file.size > 5 * 1024 * 1024) throw Error("Choose a file under 5 MB.");
  if (/\.txt$/i.test(file.name)) return file.text();
  const arrayBuffer = await file.arrayBuffer();
  if (/\.docx$/i.test(file.name)) {
    const archive = await JSZip.loadAsync(arrayBuffer);
    const xml = await archive.file("word/document.xml").async("string");
    const layout = [];
    if (/<w:tbl\b/.test(xml)) layout.push("table");
    if (/<w:cols\b[^>]*w:num="[2-9]/.test(xml)) layout.push("columns");
    if (/<(?:w:drawing|w:pict|pic:pic)\b/.test(xml)) layout.push("image");
    notify({ empty: [], layout });
    return (await mammoth.extractRawText({ arrayBuffer })).value;
  }
  if (!/\.pdf$/i.test(file.name))
    throw Error("Choose a PDF, DOCX or TXT file.");
  const doc = await pdf.getDocument({ data: arrayBuffer }).promise;
  try {
    if (doc.numPages > 30) throw Error("Choose a PDF with up to 30 pages.");
    let text = "";
    const empty = [],
      layout = new Set();
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const items = (await page.getTextContent()).items.filter(
        (x) => typeof x.str === "string",
      );
      const ops = (await page.getOperatorList()).fnArray;
      if (
        ops.some((x) =>
          [
            pdf.OPS.paintImageXObject,
            pdf.OPS.paintInlineImageXObject,
            pdf.OPS.paintImageMaskXObject,
          ].includes(x),
        )
      )
        layout.add("image");
      let gaps = 0;
      const bands = new Map();
      for (const x of items.filter((x) => x.str.trim())) {
        const key = Math.round(x.transform[5] / 3);
        const span = bands.get(key) || [];
        span.push([x.transform[4], x.transform[4] + x.width]);
        bands.set(key, span);
      }
      let aligned = 0;
      for (const spans of bands.values()) {
        spans.sort((a, b) => a[0] - b[0]);
        if (spans.some(([left], i) => i && left - spans[i - 1][1] > 70))
          aligned++;
      }
      if (aligned >= 3) layout.add("possible columns or table");
      const part = items
        .map((x, i) => {
          const next = items[i + 1];
          if (!next || x.hasEOL) return x.str + "\n";
          const gap = next.transform[4] - x.transform[4] - x.width;
          if (gap > 65) {
            gaps++;
            return x.str + "\n";
          }
          return x.str + (gap > 1.2 && !/\s$/.test(x.str) ? " " : "");
        })
        .join("");
      if (gaps >= 3) layout.add("possible columns or table");
      if (!part.trim()) empty.push(n);
      text += part;
    }
    notify({ count: doc.numPages, empty, layout: [...layout] });
    return text;
  } finally {
    await doc.destroy();
  }
}
function Art() {
  return (
    <svg width="112" height="94" viewBox="0 0 112 94" aria-hidden="true">
      <defs>
        <linearGradient id="g" x2=".4" y2="1">
          <stop stopColor="#baaaff" />
          <stop offset="1" stopColor="#6942de" />
        </linearGradient>
      </defs>
      <rect
        x="32"
        y="12"
        width="50"
        height="67"
        rx="8"
        fill="url(#g)"
        transform="rotate(13 57 44)"
      />
      <g transform="rotate(-9 50 45)">
        <rect
          x="24"
          y="12"
          width="50"
          height="66"
          rx="7"
          fill="white"
          stroke="#c9bafb"
          strokeWidth="2"
        />
        <rect x="32" y="22" width="15" height="15" rx="4" fill="#ddd4ff" />
        <circle cx="39.5" cy="27" r="3" fill="#9073ed" />
        <path d="M34 35q5-10 11 0" fill="#9073ed" />
        <path
          d="M53 26h13m-13 7h9M33 46h32M33 53h28M33 60h20"
          stroke="#b5a3f7"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>
      <circle
        cx="74"
        cy="66"
        r="16"
        fill="#7149ef"
        stroke="white"
        strokeWidth="3"
      />
      <path
        d="M74 73V59m-6 6 6-6 6 6"
        stroke="white"
        strokeWidth="2.6"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        fill="#9e80ff"
        d="M13 44l2 6 6 2-6 2-2 6-2-6-6-2 6-2zm82-36 2 6 6 2-6 2-2 6-2-6-6-2 6-2z"
      />
    </svg>
  );
}
function Editor({ name, value, change, hint }) {
  const dialog = useRef();
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;
  const field = (
    <textarea
      spellCheck={false}
      aria-label={name}
      value={value}
      placeholder={hint}
      onChange={(e) => change(e.target.value)}
    />
  );
  return (
    <div className="editor">
      {field}
      <div className="status">
        <small>
          {words.toLocaleString()} {words === 1 ? "word" : "words"} ·{" "}
          {value.length.toLocaleString()} characters
        </small>
        <button
          onClick={() => dialog.current.showModal()}
          aria-label={"Expand " + name}
        >
          <Maximize2 />
          Expand
        </button>
      </div>
      <dialog className="large" ref={dialog}>
        <h2>
          {name}
          <button onClick={() => dialog.current.close()}>
            Done <Check />
          </button>
        </h2>
        {field}
      </dialog>
    </div>
  );
}
function App() {
  const [letter, setLetter] = state(""),
    letterBox = useRef(),
    [letterError, setLetterError] = state("");
  async function letterPDF() {
    try {
      const { bytes } = await makePdf(letter, "", "", false);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob([bytes], { type: "application/pdf" }),
      );
      link.download = "Cover-letter.pdf";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch {
      setLetterError("Check unsupported symbols in your letter.");
    }
  }
  const [imported, info] = state(null),
    [upload, setUpload] = state(null);
  const [building, build] = state(false),
    [draft, save] = state(null);
  const [r, R] = state(""),
    [posting, J] = state(""),
    [roleMode, mode] = state(false),
    [id, select] = state(""),
    [custom, modify] = state({}),
    [paste, P] = state(false),
    [report, S] = state(null),
    [err, E] = state(""),
    [busy, B] = state(""),
    [ai, A] = state(null),
    [drag, D] = state(false);
  const profile = custom[id] ||
    profiles.find((p) => p.title === id) || {
      title: "",
      description: "",
      skills: "",
    };
  const target = roleMode ? parseSkills(profile.skills) : undefined;
  const j = roleMode
    ? id
      ? [
          "General entry-level role: " + profile.title,
          profile.description,
          "Target skills: " + profile.skills,
        ].join("\n")
      : ""
    : posting;
  const quick = React.useMemo(() => {
    if (r.trim().length < 40) return null;
    try {
      if (
        roleMode
          ? id && target?.length && target.length <= 30
          : j.trim().length >= 40
      )
        return assess(r, j, target, roleMode ? profile : null, imported?.count);
    } catch {}
    return assess(r, "");
  }, [r, j, roleMode, id, profile.title, imported]);
  const entered = !!(r || id || posting);
  const reset = useRef(),
    file = useRef(),
    help = useRef(),
    consent = useRef();
  function fill(sample) {
    info(null);
    setUpload(null);
    mode(sample);
    select(sample ? "Data Analyst" : "");
    modify({});
    R(
      sample
        ? `Asha Rao | asha@example.com
Data Analyst
Skills
SQL, Python, Excel, Power BI, Pandas
Experience
Built weekly Power BI dashboards for 12 sales teams.
Automated reporting using Python and saved 8 hours per week.
Analyzed customer retention using SQL.
Education
B.Sc. Mathematics`
        : "",
    );
    J("");
    P(sample);
    E("");
    S(null);
    A(null);
  }
  async function load(f) {
    D(false);
    if (!f || busy) return;
    B("Reading your resume…");
    await paint();
    E("");
    try {
      let details = null;
      const t = (await extract(f, (d) => (details = d))).replace(
        /\r\n?/g,
        "\n",
      );
      if (t.trim().length < 40)
        throw Error(
          "Too little readable text. Paste the résumé text or use a text-based PDF.",
        );
      B("Checking sections and skill lists…");
      await paint();
      setUpload(f);
      info(details);
      R(t);
      P(true);
    } catch (e) {
      E(
        /^(Choose|Too little)/.test(e.message)
          ? e.message
          : "Unable to read this file. Paste the text instead.",
      );
    } finally {
      B("");
    }
  }
  async function analyze() {
    if (r.trim().length < 40)
      return E("Upload or paste at least 40 characters of resume text.");
    if (roleMode && !id)
      return E("Select a job role or switch to Job description.");
    if (
      roleMode &&
      (!profile.title.trim() || !target.length || target.length > 30)
    )
      return E("Edit the profile to include a job title and 1–30 skills.");
    if (!roleMode && j.trim().length < 40)
      return E(
        "Paste at least 40 characters of the job description or choose Job role.",
      );
    try {
      B("Comparing skills and work evidence…");
      await paint();
      const result = assess(
        r,
        j,
        target,
        roleMode ? profile : null,
        imported?.count,
      );
      B("Preparing your report and resume…");
      await paint();
      if (document.querySelector('meta[name="local-embeddings"]')) {
        B("Matching job requirements to your experience locally…");
        await paint();
        try {
          const res = await fetch("/semantic", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              resume: result.cleanup.text,
              job: j,
              target,
            }),
            signal: AbortSignal.timeout(45000),
          });
          result.semantic = await res.json();
          if (!res.ok && !result.semantic?.error) throw Error();
        } catch {
          result.semantic = {
            error:
              "Local matching did not finish. Check the server and scan again.",
          };
        }
      }
      S(result);
      save({ history: [], rejected: [], ai: null, fresher: true });
      setLetter("");
      setLetterError("");
      A(null);
      E("");
      scrollTo(0, 0);
    } catch (e) {
      E(e.message);
    } finally {
      B("");
    }
  }
  async function review() {
    consent.current.close();
    B("Reviewing evidence…");
    E("");
    try {
      const response = await fetch("/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume: report.cleanup.text, job: j, target }),
      });
      const data = await response.json();
      if (response.ok) A(data);
      else E(data.error || "Review unavailable. Check the local server.");
    } catch {
      E("Cannot reach the AI server. Check your connection.");
    } finally {
      B("");
    }
  }
  const analysis = report && (
    <Report
      open={() => {
        build(true);
        scrollTo(0, 0);
      }}
      letter={() => {
        if (!letter)
          setLetter(
            [
              "Dear Hiring Team,",
              "I am applying for " +
                (report.profile
                  ? "the " + report.profile.title + " position"
                  : "the advertised position") +
                ".",
              report.a.highlights.length
                ? "My relevant work includes the following.\n" +
                  report.a.highlights
                    .map((x) => "• " + x.replace(/^[•-]\s*/, ""))
                    .join("\n")
                : "",
              "I would welcome the opportunity to discuss how my background fits your team’s needs. Thank you for your consideration.",
              "Sincerely,\n" + (report.a.fields[0][1] || ""),
            ]
              .filter(Boolean)
              .join("\n\n"),
          );
        letterBox.current.showModal();
      }}
      report={report}
      resume={r}
      job={j}
      pages={imported?.count}
    >
      <Dashboard
        report={report}
        ai={ai}
        busy={busy}
        err={err}
        request={() => consent.current.showModal()}
      />
    </Report>
  );
  return (
    <>
      {busy && !report && (
        <div role="status" className="loading14">
          <div>
            <ScanText />
            <h2>{busy}</h2>
            <progress />
            <p>Content · Skills · Format · Sections · Style</p>
          </div>
        </div>
      )}
      <dialog ref={letterBox} className="letter14">
        <h2>Cover letter</h2>
        <p>
          Customize your introduction and verify the selected examples before
          downloading.
        </p>
        <textarea
          aria-label="Cover letter"
          value={letter}
          onChange={(e) => setLetter(e.target.value)}
        />
        {letterError && <p role="alert">{letterError}</p>}
        <div className="row">
          <button onClick={() => letterBox.current.close()}>
            Back to report
          </button>
          <button
            className="primary"
            disabled={!letter.trim()}
            onClick={letterPDF}
          >
            Download letter PDF
          </button>
        </div>
      </dialog>
      <header>
        <nav>
          <strong>
            <i>
              <ScanText />
            </i>
            Resume<span>Lens</span>
          </strong>
          {report && !building && (
            <button
              style={{ marginLeft: "auto" }}
              disabled={!!busy}
              onClick={() => reset.current.showModal()}
            >
              + New scan
            </button>
          )}
          <button onClick={() => help.current.showModal()}>
            <BookOpen />
            How it works
          </button>
        </nav>
      </header>
      <main
        className={
          !building && !report ? "inputmain" : building ? "" : "results14"
        }
      >
        {building ? (
          <>
            <div hidden>{analysis}</div>
            <Builder
              upload={upload}
              original={report}
              reportDownload={
                <ReportDownload report={report} ai={ai} busy={busy} />
              }
              context={j}
              sourcePages={imported}
              resume={r}
              job={report.profile ? report.skills : j}
              roleTitle={report.profile?.title}
              ai={ai}
              draft={draft}
              save={save}
              back={() => {
                build(false);
                scrollTo(0, 0);
              }}
            />
          </>
        ) : !report ? (
          <>
            <section className="hero">
              <svg
                viewBox="0 0 640 180"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {Array.from({ length: 31 }, (_, i) => (
                  <path
                    key={i}
                    d={`M0 ${180 + i * 4} C 250 ${215 - i * 9}, 340 ${-130 + i * 15}, 660 ${65 - i * 4}`}
                    fill="none"
                    stroke="white"
                    opacity=".2"
                  />
                ))}
              </svg>
              <div>
                <h1>Resume match checker</h1>
                <p>
                  Choose a job role or paste a job description to check your
                  resume.
                </p>
              </div>
              <button
                disabled={!!busy}
                onClick={() =>
                  entered ? reset.current.showModal() : fill(true)
                }
              >
                {entered ? (
                  <>
                    <RotateCcw />
                    Start over
                  </>
                ) : (
                  <>
                    <FlaskConical />
                    Try an example
                  </>
                )}
              </button>
            </section>
            <div className="steps">
              <article>
                <h2>
                  <i>1</i>Upload Your Resume
                </h2>
                <div className="pills">
                  <button
                    aria-pressed={!paste}
                    disabled={!!busy}
                    onClick={() => file.current.click()}
                  >
                    <Upload />
                    Upload File
                  </button>
                  <button aria-pressed={paste} onClick={() => P(true)}>
                    Paste Text
                  </button>
                  <small>PDF, DOCX or TXT · Up to 5 MB</small>
                </div>
                <input
                  hidden
                  type="file"
                  ref={file}
                  accept=".pdf,.docx,.txt"
                  onChange={(e) => {
                    load(e.target.files[0]);
                    e.target.value = "";
                  }}
                />
                {paste ? (
                  <Editor
                    name="Resume"
                    value={r}
                    change={(value) => {
                      R(value);
                      setUpload(null);
                      info(null);
                    }}
                    hint="Paste your resume here…"
                  />
                ) : (
                  <button
                    disabled={!!busy}
                    className={"drop " + (drag ? "active" : "")}
                    onDragOver={(e) => {
                      e.preventDefault();
                      D(true);
                    }}
                    onDragLeave={() => D(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      load(e.dataTransfer.files[0]);
                    }}
                    onClick={() => file.current.click()}
                  >
                    <b>
                      {busy ||
                        (r ? "Replace your resume" : "Drop your resume here")}
                    </b>

                    <em>
                      <Upload />
                      Browse files
                    </em>
                  </button>
                )}
              </article>
              {paste && r && (
                <CharacterReview
                  value={r}
                  scan={quick?.cleanup ?? inspectText(r)}
                />
              )}
              {quick && (
                <button
                  className="jump11"
                  onClick={() =>
                    document.getElementById("live-review").scrollIntoView()
                  }
                >
                  View resume suggestions ↓
                </button>
              )}
              <article className="target">
                <h2>
                  <i>2</i>Add a Job Description
                </h2>
                <JobTools
                  role={roleMode}
                  choose={(v) => {
                    mode(v);
                    E("");
                  }}
                  read={extract}
                  posting={posting}
                  setPosting={J}
                >
                  {roleMode ? (
                    <RolePicker
                      id={id}
                      profile={profile}
                      choose={(v) => {
                        select(v);
                        E("");
                      }}
                      update={(d) => {
                        modify({ ...custom, [id]: { ...profile, ...d } });
                        E("");
                      }}
                    />
                  ) : (
                    <Editor
                      name="Job description"
                      value={posting}
                      change={J}
                      hint="Paste the job posting here, including responsibilities, skills and qualifications…"
                    />
                  )}
                </JobTools>{" "}
              </article>
            </div>
            {imported?.count && (
              <div className={imported.empty.length ? "overrun" : "imported"}>
                Read {imported.count} PDF{" "}
                {imported.count === 1 ? "page" : "pages"}.{" "}
                {imported.empty.length > 0
                  ? "No selectable text on page " +
                    imported.empty.join(", ") +
                    ". Paste any missing content before analysis."
                  : "Check the extracted text against your original, especially tables and columns."}
              </div>
            )}
            {err && <p role="alert">{err}</p>}
            <footer>
              <div>
                <ShieldCheck /> Scoring runs privately on your device.
              </div>
              <button className="primary" disabled={!!busy} onClick={analyze}>
                Start Scanning <ArrowRight />
              </button>
            </footer>
            {quick && (
              <section className="live11" id="live-review">
                <h2>Resume feedback</h2>
                <ReportDownload report={quick} />
                <p>
                  Updates as you edit. Start Scanning opens the dashboard, AI
                  tools and PDF builder.
                </p>
                <Report
                  report={quick}
                  resume={r}
                  job={quick.general ? "" : j}
                  pages={imported?.count}
                />
              </section>
            )}
          </>
        ) : (
          <>
            <div className="toolbar head">
              <h1>Resume analysis</h1>
              <button
                disabled={!!busy}
                onClick={() => {
                  S(null);
                  E("");
                  P(true);
                }}
              >
                <ArrowLeft />
                Edit inputs
              </button>
              <ReportDownload report={report} ai={ai} busy={busy} />
              <button onClick={() => window.print()}>
                <Printer />
                Print report
              </button>
              <button
                disabled={!!busy}
                onClick={() => {
                  build(true);
                  scrollTo(0, 0);
                }}
              >
                <FileText />
                {"Open resume draft"}
              </button>
            </div>
            {analysis}
          </>
        )}
      </main>
      <dialog ref={reset}>
        <h2>Clear both inputs?</h2>
        <p>
          Your resume, saved role edits and pasted job description will be
          cleared.
        </p>
        <div className="row">
          <button onClick={() => reset.current.close()}>Cancel</button>
          <button
            onClick={() => {
              fill(false);
              reset.current.close();
            }}
          >
            Clear both
          </button>
        </div>
      </dialog>
      <dialog ref={help}>
        <button aria-label="Close" onClick={() => help.current.close()}>
          <X />
        </button>
        <h2>How it works</h2>
        <p>
          Upload a text-based resume or paste it. Check the extracted text, then
          choose a sample job role or paste an English job description. For a
          custom profile, choose Other role and edit the title and skills.
        </p>
        <p>
          Core skills earn 40 points and other keywords earn 25. If one group is
          empty the other gets all 65. Required terms count twice within a
          group. Projects and internships earn 15, education 10 and contact
          details, links and headings 10. The five writing checks are separate
          from the match estimate. Compare the breakdown with the posting and
          verify requirements such as dates and qualifications yourself.
        </p>
        <p>
          This estimate cannot predict hiring decisions. Review changes
          individually in the resume editor. Accepted edits update the score and
          report. The original file remains available.
        </p>
      </dialog>
      <dialog ref={consent}>
        <h2>Generate AI suggestions?</h2>
        <p>
          Your local server sends selected resume excerpts, matching results and
          target role information to an external AI service for suggestions.
          Remove sensitive details first.
        </p>
        <button onClick={() => consent.current.close()}>Cancel</button>
        <button className="primary" onClick={review}>
          Send and review
        </button>
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);

function CharacterReview({ value, scan }) {
  const [limit, show] = state(12);
  if (!scan.issues.length) return null;
  const lines = value.split("\n"),
    offsets = [0];
  for (const line of lines) offsets.push(offsets.at(-1) + line.length + 1);
  function selectIssue(x) {
    const el = document.querySelector('.editor textarea[aria-label="Resume"]');
    if (!el) return;
    const start = offsets[x.line - 1] + x.pos;
    el.focus();
    el.setSelectionRange(start, start + x.raw.length);
    el.scrollTop = Math.max(
      0,
      (x.line - 3) * parseFloat(getComputedStyle(el).lineHeight),
    );
  }
  return (
    <aside className="chars18">
      <strong role="status">Check unsupported characters in your resume</strong>
      <p>
        {scan.fixed} proposed fixes to review. Your uploaded text stays here for
        comparison.
        {scan.manual > 0 && (
          <b>
            {" "}
            Review {scan.manual} manually. The PDF font cannot reliably display
            these. Select a line to correct it.
          </b>
        )}
      </p>
      <div>
        {scan.issues.slice(0, limit).map((x) => {
          const line = lines[x.line - 1];
          return (
            <button key={x.line + "-" + x.pos} onClick={() => selectIssue(x)}>
              <b>
                Line {x.line} · {x.kind}
              </b>
              <span>
                {line.slice(Math.max(0, x.pos - 18), x.pos)}
                <mark>
                  {/Hidden|spacing/.test(x.kind)
                    ? x.code
                    : x.raw + " " + x.code}
                </mark>
                {line.slice(x.pos + x.raw.length, x.pos + x.raw.length + 25)}
              </span>
              <small>
                {x.raw === x.fix
                  ? "Review manually"
                  : !x.fix
                    ? "Remove"
                    : x.fix === " "
                      ? "Use space"
                      : x.fix === "\n"
                        ? "Use line break"
                        : "Use " + x.fix}
              </small>
            </button>
          );
        })}
      </div>
      {limit < scan.issues.length && (
        <button onClick={() => show(limit + 30)}>
          Show more ({scan.issues.length - limit} left)
        </button>
      )}
    </aside>
  );
}
