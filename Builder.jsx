import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  ArrowLeft,
  Download,
  Sparkles,
  ArrowRight,
  Check,
  X,
} from "lucide-react";
import * as pdf from "pdfjs-dist/build/pdf.mjs";
import { signature } from "./layout.mjs";
import { makePdf } from "./makePdf.js";
import { assess } from "./analysis.mjs";
import { checksFor, applyFix } from "./selective.mjs";
import ReportDownload from "./ReportDownload.jsx";
import { name } from "./Dashboard.jsx";
function Sheet({ bytes, text, failed, checked }) {
  const host = useRef();
  useEffect(() => {
    let stopped = false;
    const task = pdf.getDocument({ data: bytes.slice() });
    const target = host.current;
    target.replaceChildren();
    (async () => {
      try {
        const file = await task.promise;
        let extracted = "";
        for (let n = 1; n <= file.numPages; n++) {
          if (stopped) return;
          const page = await file.getPage(n);
          const contents = await page.getTextContent();
          extracted += contents.items.map((t) => t.str || "").join("");
          if (stopped) return;
          const viewport = page.getViewport({
            scale: file.numPages > 6 ? 1 : 1.7,
          });
          const sheet = document.createElement("canvas");
          sheet.width = viewport.width;
          sheet.height = viewport.height;
          sheet.setAttribute("aria-label", "Resume page " + n);
          const pageLabel = document.createElement("div");
          pageLabel.className = "pages";
          pageLabel.textContent = "Page " + n + " of " + file.numPages;
          target.append(pageLabel, sheet);
          await page.render({ canvasContext: sheet.getContext("2d"), viewport })
            .promise;
          page.cleanup();
        }
        if (!stopped) {
          if (signature(extracted) !== signature(text))
            failed(
              "The exported text differs from your draft. Check unusual characters or symbols in the editor before downloading.",
            );
          else checked(true);
        }
      } catch {
        if (!stopped)
          failed("Preview failed. Return to the editor and try again.");
      } finally {
        task.destroy();
      }
    })();
    return () => {
      stopped = true;
      task.destroy();
    };
  }, [bytes, text]);
  return <div ref={host} />;
}
function download(blob, filename) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function CheckCard({ issue, accept, reject }) {
  const [value, set] = useState(""),
    [yes, verify] = useState(false),
    [error, fail] = useState("");
  const edit = issue.field || issue.after === null;
  const visible = !issue.term || yes;
  const canType = edit && visible && issue.index >= 0;
  return (
    <div className="fix20">
      <b>{issue.term ? name(issue.term) : issue.type}</b>
      {issue.ai && <small> · AI suggestion</small>}
      <p>{issue.reason}</p>
      {!!issue.before && <p className="before20">{issue.before}</p>}
      {issue.after !== null && (
        <p className="after20">{issue.after || "Remove duplicate entry"}</p>
      )}
      {issue.term && !yes && (
        <button onClick={() => verify(true)}>Yes, I know this</button>
      )}
      {canType && (
        <textarea
          aria-label={issue.term || issue.type}
          value={value}
          placeholder={
            issue.term
              ? "Type the skill you can demonstrate"
              : issue.field
                ? "Enter verified details"
                : "Enter your corrected wording"
          }
          onChange={(e) => set(e.target.value)}
        />
      )}
      {error && <p role="alert">{error}</p>}
      <div className="choices20">
        {visible && (!edit || canType) && (
          <button
            className="accept20"
            disabled={edit && (!value.trim() || value.trim() === issue.before)}
            onClick={() => {
              try {
                accept(edit ? value : undefined);
              } catch (e) {
                fail(e.message);
              }
            }}
          >
            <Check />
            Accept
          </button>
        )}
        <button onClick={reject}>
          <X />
          {issue.term ? "Skip skill" : "Reject"}
        </button>
      </div>
    </div>
  );
}
function Score({ title, report }) {
  return (
    <div className="score20">
      <div className="circle20" style={{ "--amount": report.total + "%" }}>
        <strong>{report.total}</strong>
      </div>
      <div>
        <b>{title}</b>
        <small>Estimated ATS score / 100</small>
        {report.match.parts.slice(0, 2).map((x, i) => (
          <p key={i}>
            {x.name} · {x.max ? x.detail.split(" · ")[0] : "N/A"}
          </p>
        ))}
      </div>
    </div>
  );
}
export default function Builder({
  resume,
  context,
  job,
  original,
  sourcePages,
  upload,
  back,
  draft,
  save,
  reportDownload,
}) {
  const { history, rejected, ai, fresher } = draft;
  const text = history.at(-1)?.result ?? resume;
  const [result, setResult] = useState(null),
    [error, fail] = useState(""),
    [verified, confirm] = useState(false),
    [checked, check] = useState(false),
    [busy, wait] = useState(false),
    [apiError, warn] = useState(""),
    [viewOriginal, toggle] = useState(false),
    [fileBytes, load] = useState(null),
    [manual, edit] = useState(null),
    [multi, mode] = useState(false);
  const dialog = useRef();
  const online = !!document.querySelector('meta[name="review-enabled"]');
  const changed = history.length > 0;
  const showOriginal = !changed || viewOriginal;
  const originalDoc = upload || new Blob([resume], { type: "text/plain" });
  const fileName = upload?.name || "Original-resume.txt";
  const update = (patch) => save((prev) => ({ ...prev, ...patch }));
  useEffect(() => {
    if (upload && /\.pdf$/i.test(upload.name))
      upload.arrayBuffer().then((a) => load(new Uint8Array(a)));
  }, [upload]);
  useEffect(() => {
    let stop = false;
    fail("");
    check(false);
    confirm(false);
    setResult(null);
    makePdf(text, job, null, !multi)
      .then((r) => {
        if (!stop) setResult({ ...r, text });
      })
      .catch((e) => {
        if (!stop)
          fail(
            e.message.startsWith("Replace")
              ? e.message
              : "This draft could not be verified. Review the extracted text.",
          );
      });
    return () => {
      stop = true;
    };
  }, [text, job, multi, changed]);
  const current = result?.text === text ? result : null;
  const pages = changed ? current?.pages : sourcePages?.count || current?.pages;
  const meta = {
    pages,
    fresher,
    long: current?.long || [],
    compactFits: current?.pages === 1,
    layout: changed ? [] : sourcePages?.layout || [],
  };
  const report = useMemo(
    () =>
      changed
        ? assess(
            text,
            context,
            original.profile ? original.skills : undefined,
            original.profile,
            pages,
          )
        : original,
    [changed, text, context, original, pages],
  );
  const remaining = checksFor(text, report, meta);
  for (const suggestion of ai?.edits || []) {
    if (!suggestion.proofread) continue;
    const index = text.split("\n").indexOf(suggestion.before);
    if (
      index >= 0 &&
      !remaining.some(
        (x) => x.index === index && x.type === "Spelling & grammar",
      )
    )
      remaining.push({
        ...suggestion,
        index,
        type: "Spelling & grammar",
        ai: true,
        key: JSON.stringify(["proof", suggestion.before]),
      });
  }
  const pending = remaining
    .filter((x) => !rejected.includes(x.key))
    .map((x) => {
      const suggestion = ai?.edits?.find(
        (e) => x.eligible && e.before === x.before,
      );
      return suggestion
        ? {
            ...x,
            after: suggestion.after,
            reason: suggestion.reason || x.reason,
            ai: true,
          }
        : x;
    });
  const missing = pending.filter((x) => x.term),
    fixes = pending.filter((x) => !x.term);
  const terms = (r) =>
    [...r.match.core, ...r.match.other].filter((x) => x.cv).map((x) => x.name);
  const added = terms(report)
    .filter((t) => !terms(original).includes(t))
    .map(name);
  const removed = terms(original)
    .filter((t) => !terms(report).includes(t))
    .map(name);
  const comparison = { original, history, added, removed, remaining, pages };
  function commit(item, resultText, after) {
    toggle(false);
    confirm(false);
    check(false);
    edit(null);
    mode(false);
    update({
      history: [...history, { ...item, result: resultText, after }],
      ai: ai?.status === "NO_CHANGES" ? null : ai,
    });
  }
  function card(issue) {
    return (
      <CheckCard
        key={issue.key}
        issue={issue}
        accept={(value) =>
          commit(issue, applyFix(text, issue, value), value ?? issue.after)
        }
        reject={() => update({ rejected: [...rejected, issue.key] })}
      />
    );
  }
  async function review() {
    dialog.current.close();
    wait(true);
    warn("");
    try {
      const response = await fetch("/rewrite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resume: text,
          job: context,
          target: Array.isArray(job) ? job : undefined,
          meta,
        }),
        signal: AbortSignal.timeout(90000),
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error || "Review unavailable.");
      if (data.status === "NO_CHANGES") toggle(true);
      update({ ai: data });
    } catch (e) {
      warn(e.message + " All edits are preserved.");
    } finally {
      wait(false);
    }
  }
  const safe =
    current &&
    checked &&
    verified &&
    !error &&
    !current.overflow &&
    manual === null;
  const clean =
    !remaining.length && !!current && !sourcePages?.empty?.length && !error;
  return (
    <div className="builder compare20">
      <div className="toolbar head">
        <button disabled={busy} onClick={back}>
          <ArrowLeft />
          Back to analysis
        </button>
        <h1>Resume review</h1>
        <ReportDownload
          report={report}
          comparison={comparison}
          busy={busy || manual !== null || (!current && !error)}
        />
      </div>
      <section className="scores20">
        <Score report={original} title="Original" />
        <Score report={report} title="Updated" />
      </section>
      <article className="delta20" aria-live="polite">
        <b>
          {report.total - original.total > 0 ? "+" : ""}
          {report.total - original.total} points
        </b>
        <p>
          <b>Keywords added</b> · {added.join(", ") || "None"}
        </p>
        {!!removed.length && <p>Keywords removed · {removed.join(", ")}</p>}
        <p>
          <b>Accepted changes</b> ·{" "}
          {history.length ? history.map((x) => x.type).join(" · ") : "None"}
        </p>
        {changed && (
          <p>
            <b>Mistakes fixed</b> ·{" "}
            {history.filter((h) => !h.field && h.type !== "Manual edit").length}{" "}
            · Details confirmed · {history.filter((h) => h.field).length}
          </p>
        )}
        {changed && (
          <details>
            <summary>See changes and reasons</summary>
            {history.map((h, i) => (
              <div key={i}>
                <h3>
                  {h.type} · {h.reason}
                </h3>
                <p>{h.before}</p>
                <p className="after20">{h.after || "Duplicate removed"}</p>
              </div>
            ))}
          </details>
        )}
        {changed && (
          <button
            disabled={busy}
            onClick={() => {
              toggle(false);
              edit(null);
              update({ history: history.slice(0, -1), ai: null });
            }}
          >
            Undo last change
          </button>
        )}
      </article>
      {clean && (
        <p className="good20" role="status">
          Your resume looks good
          {!changed ? ". Your original is unchanged." : "."}
        </p>
      )}
      {ai?.status === "NO_CHANGES" && !clean && (
        <p className="good20">
          AI suggested no changes. Your original is available below. Review any
          remaining local checks.
        </p>
      )}
      {ai?.status === "REVIEW" && (
        <p role="status">
          AI suggestions that passed the checks · {ai.edits.length}. Only
          accepted changes are included.
        </p>
      )}
      {apiError && <p role="alert">{apiError}</p>}
      <div className="reviewGrid20">
        <div>
          <article className="preview20">
            <h2>{showOriginal ? "Original resume" : "Updated resume"}</h2>
            <p>
              {showOriginal ? fileName : "Single column · A4"}{" "}
              {pages && (!showOriginal || sourcePages?.count)
                ? " · " +
                  (showOriginal ? sourcePages.count : pages) +
                  ((showOriginal ? sourcePages.count : pages) === 1
                    ? " page"
                    : " pages")
                : ""}
            </p>
            <div className="choices20">
              {changed && (
                <button onClick={() => toggle(!viewOriginal)}>
                  {showOriginal ? "Show updated" : "Show original"}
                </button>
              )}
              <button onClick={() => download(originalDoc, fileName)}>
                <Download />
                Download original
              </button>
              {manual === null && (
                <button
                  disabled={busy}
                  onClick={() => {
                    toggle(false);
                    edit(text);
                  }}
                >
                  Edit text
                </button>
              )}
            </div>
            {manual !== null ? (
              <>
                <textarea
                  aria-label="Edit resume text"
                  value={manual}
                  onChange={(e) => edit(e.target.value)}
                />
                <div className="choices20">
                  <button
                    disabled={!manual.trim() || manual === text}
                    onClick={() => {
                      const before = text.split("\n"),
                        after = manual.split("\n");
                      commit(
                        {
                          type: "Manual edit",
                          reason: "Text supplied by you",
                          before: before
                            .filter((s) => !after.includes(s))
                            .join("\n"),
                        },
                        manual,
                        after.filter((s) => !before.includes(s)).join("\n"),
                      );
                    }}
                  >
                    Accept my edits
                  </button>
                  <button onClick={() => edit(null)}>Cancel</button>
                </div>
              </>
            ) : showOriginal ? (
              fileBytes ? (
                <div className="paper">
                  <Sheet
                    bytes={fileBytes}
                    text={resume}
                    checked={check}
                    failed={fail}
                  />
                </div>
              ) : (
                <pre>{resume}</pre>
              )
            ) : current ? (
              <div className="paper">
                <Sheet
                  bytes={current.bytes}
                  text={text}
                  checked={check}
                  failed={fail}
                />
              </div>
            ) : (
              <pre>{text}</pre>
            )}
            {sourcePages?.empty?.length > 0 && (
              <p role="alert">
                No text extracted on pages {sourcePages.empty.join(", ")}.
                Compare the original before exporting.
              </p>
            )}
            {error && <p role="alert">{error}</p>}
            {changed && !showOriginal && (
              <>
                {current?.overflow > 0 && (
                  <p role="alert">
                    About {current.overflow} lines over one page. Shorten a long
                    bullet or remove repeated information. No content has been
                    cut.
                  </p>
                )}
                <label>
                  <input
                    type="checkbox"
                    checked={multi}
                    onChange={(e) => mode(e.target.checked)}
                  />
                  Allow a roomier multi-page export
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={verified}
                    onChange={(e) => confirm(e.target.checked)}
                  />
                  I verified all details and the reading order.
                </label>
                <button
                  className="primary"
                  disabled={!safe}
                  onClick={() =>
                    download(
                      new Blob([current.bytes], { type: "application/pdf" }),
                      "ATS-Resume.pdf",
                    )
                  }
                >
                  <Download />
                  Download resume PDF
                </button>
              </>
            )}
            {reportDownload}
          </article>
        </div>
        <aside>
          <article>
            <h2>Review changes</h2>
            <p>
              Accepted changes create a separate one-column PDF. Your original
              file stays untouched.
            </p>
            <label>
              <input
                type="checkbox"
                checked={fresher}
                onChange={(e) => update({ fresher: e.target.checked })}
              />
              Entry-level · check one-page length
            </label>
            {online && (
              <button
                className="primary"
                disabled={busy || manual !== null}
                onClick={() => dialog.current.showModal()}
              >
                <Sparkles />
                {busy ? "Reviewing…" : "Generate AI resume"}
              </button>
            )}
            {!online && (
              <p>
                Local checks are active. Start the AI-enabled server for AI
                suggestions.
              </p>
            )}
            <dialog ref={dialog} className="consent20">
              <h2>Review flagged text?</h2>
              <p>
                The local server receives your resume and target. The external
                AI service receives the target, check names, skill questions,
                flagged excerpts and project or experience lines for
                proofreading. Remove sensitive details first.
              </p>
              <div className="choices20">
                <button onClick={() => dialog.current.close()}>Cancel</button>
                <button className="accept20" onClick={review}>
                  Generate rewrite
                </button>
              </div>
            </dialog>
          </article>
          <fieldset disabled={busy || manual !== null}>
            <article>
              <h2>Fixes to review · {fixes.length}</h2>
              {fixes.map(card)}
              {!fixes.length && <p>No pending corrections.</p>}
              {rejected.length > 0 && (
                <button onClick={() => update({ rejected: [] })}>
                  Review skipped items
                </button>
              )}
            </article>
            <article>
              <h2>Missing keywords · {missing.length}</h2>
              <p>
                Confirm only skills you can demonstrate. Skipping a skill leaves
                your resume unchanged.
              </p>
              {missing.map(card)}
            </article>
          </fieldset>
        </aside>
      </div>
    </div>
  );
}
