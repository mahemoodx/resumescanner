import { assess } from "./analysis.mjs";
import { inspectText } from "./cleanup.mjs";
import React, { useRef, useState, useMemo, useEffect } from "react";
import { Sparkles, Check, ArrowRight, X } from "lucide-react";
import { propose, assemble, optionalCuts } from "./rewrite.mjs";
import { makePdf } from "./makePdf.js";
export default function Rewrite({
  text,
  job,
  context,
  apply,
  overflow,
  undo,
  original,
}) {
  const online = !!document.querySelector('meta[name="review-enabled"]');
  const dialog = useRef(),
    [cuts, cut] = useState([]),
    [stage, progress] = useState(""),
    [plan, set] = useState(null),
    [omit, skip] = useState([]),
    [busy, working] = useState(false),
    [error, fail] = useState(""),
    [layoutError, setLayoutError] = useState(""),
    [size, measure] = useState(null);
  const updated = useMemo(
    () => (plan ? inspectText(assemble(plan, omit, cuts)).text : ""),
    [plan, omit, cuts],
  );
  useEffect(() => {
    if (!updated) return;
    let stop = false;
    measure(null);
    setLayoutError("");
    const id = setTimeout(
      () =>
        makePdf(updated, job, null, true)
          .then((r) => {
            if (!stop) measure({ text: updated, overflow: r.overflow });
          })
          .catch((e) => {
            if (!stop)
              setLayoutError(
                e.message.startsWith("Replace")
                  ? e.message
                  : "Could not verify the PDF layout. Review the text in Edit resume and retry.",
              );
          }),
      120,
    );
    return () => {
      stop = true;
      clearTimeout(id);
    };
  }, [updated, job]);
  const comparison = useMemo(
    () =>
      updated.trim()
        ? assess(
            updated,
            context,
            Array.isArray(job) ? job : undefined,
            original.profile,
          )
        : null,
    [updated, context, job, original],
  );
  const available = size?.text === updated;
  function preview(edits, ai, ranking = [], notice = "") {
    const next = propose(text, job, edits);
    cut([]);
    set({
      ...next,
      ai,
      ranking,
      notice,
      options: optionalCuts(next, job, ranking),
    });
    skip([]);
    measure(null);
    dialog.current.scrollTop = 0;
  }
  async function run() {
    fail("");
    working(true);
    try {
      async function request(tight) {
        const response = await fetch("/rewrite", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            resume: text,
            job: context,
            target: Array.isArray(job) ? job : undefined,
            tight,
            originalFlags: original.checks
              .filter((c) => c.points < c.max)
              .map((c) => c.name),
          }),
          signal: AbortSignal.timeout(95000),
        });
        const data = await response.json();
        if (!response.ok || !Array.isArray(data.edits))
          throw Error(data.error || "AI rewrite unavailable.");
        return data;
      }
      progress("Reviewing flagged lines and job keywords…");
      const first = await request(false);
      let edits = first.edits;
      let notice = first.semantic
        ? "Local semantic matches guided the rewrite."
        : "Local semantic matching unavailable. Used job text only.";
      const layout = async (changes) =>
        makePdf(assemble(propose(text, job, changes)), job, null, true);
      const before = await layout(edits);
      if (before.overflow) {
        progress("Shortening for one A4 page…");
        try {
          const second = await request(true);
          const combined = [...edits, ...second.edits].sort(
            (a, b) => a.text.length - b.text.length,
          );
          const after = await layout(combined);
          if (after.overflow <= before.overflow) edits = combined;
        } catch {
          notice += " The second pass failed. Review the first draft below.";
        }
      }
      preview(edits, true, first.ranking, notice);
    } catch (e) {
      fail(
        (e.message || "AI rewrite unavailable.") + " Your draft is unchanged.",
      );
    } finally {
      working(false);
    }
  }
  const count = (s) => s.trim().split(/\s+/).length;
  return (
    <div className="rewriteStrip">
      <div>
        <h2>
          <Sparkles />
          One-page resume editor
        </h2>
        <p>
          {online
            ? "Use your report to improve the summary and bullets while keeping supported job keywords. Review every edit before applying it."
            : "Organize your sections and remove filler locally. AI rewriting is available in the connected app."}
        </p>
      </div>
      <div className="tools7">
        {undo && <button onClick={undo}>Undo rewrite</button>}
        <button
          onClick={() => {
            fail("");
            set(null);
            dialog.current.showModal();
            if (!online) preview([], false);
          }}
        >
          {online ? "Generate one-page AI resume" : "Organize & shorten"}{" "}
          <ArrowRight />
        </button>
      </div>
      <dialog
        ref={dialog}
        className="rev7"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <div className="top7">
          <h2>{plan ? "Review your draft" : "Rewrite for this role?"}</h2>
          <button
            aria-label="Close rewrite"
            disabled={busy}
            onClick={() => dialog.current.close()}
          >
            <X />
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {!plan ? (
          <>
            <p>
              The local server ranks your work against this job. It shares the
              target, report checks, matched and missing terms, and eligible
              summary, project and experience excerpts with an external AI
              service for up to two passes. Remove sensitive information from
              those sections first.
            </p>
            <p>
              Check each edit for meaning, especially team contributions and
              results. Automated checks can miss a change in meaning.
            </p>
            <div className="decision7">
              <button disabled={busy} onClick={() => preview([], false)}>
                Use local structure only
              </button>
              <button disabled={busy} onClick={run}>
                {busy ? stage : "Generate rewrite"}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="stats7">
              <strong>
                {count(text)} → {count(updated)} words
              </strong>
              <b>
                {layoutError
                  ? "Layout unavailable"
                  : !available
                    ? "Checking layout…"
                    : size.overflow
                      ? "About " + size.overflow + " lines over one page"
                      : "Fits one A4 page"}
              </b>
            </div>
            {layoutError && <p role="alert">{layoutError}</p>}
            {comparison && (
              <p>
                Estimated match · {original.total} → {comparison.total} / 100
                <br />
                Other job keywords · {comparison.match.parts[1].detail}
                {comparison.total < original.total && (
                  <strong> Review any lost matches before applying.</strong>
                )}
              </p>
            )}
            {plan.notice && <p>{plan.notice}</p>}
            <h3>Section order</h3>
            <p>
              {plan.order.join(" → ") ||
                "No standard headings detected. Add section labels in Edit resume."}
            </p>
            {plan.ai && !plan.changes.some((c) => c.ai) && (
              <p>
                No AI edits passed the checks. Only local formatting or wording
                changes are shown.
              </p>
            )}
            {!plan.changes.length && (
              <p>
                There are no wording changes to review. Check the section order
                and full draft below.
              </p>
            )}
            {plan.changes.map((c) => (
              <div className="change7" key={c.id}>
                <label>
                  <input
                    type="checkbox"
                    checked={!omit.includes(c.id)}
                    onChange={(e) =>
                      skip(
                        e.target.checked
                          ? omit.filter((i) => i !== c.id)
                          : [...omit, c.id],
                      )
                    }
                  />
                  {c.section} · {c.ai ? "AI suggestion" : "Local edit"}
                </label>
                <div>
                  <div>
                    <b>Original</b>
                    <p>{c.line}</p>
                  </div>
                  <div>
                    <b>{omit.includes(c.id) ? "Skipped" : "Proposed"}</b>
                    <p>{c.after}</p>
                  </div>
                </div>
              </div>
            ))}
            {(size?.overflow > 0 || cuts.length > 0) &&
              plan.options.length > 0 && (
                <div className="cuts17">
                  <h3>Optional cuts for one page</h3>
                  <p>
                    Check only secondary bullets you want to remove. Lower
                    relevance appears first when available. Keep anything
                    important to your application.
                  </p>
                  {plan.options.map((o) => (
                    <label key={o.id}>
                      <input
                        type="checkbox"
                        checked={cuts.includes(o.id)}
                        onChange={(e) =>
                          cut(
                            e.target.checked
                              ? [...cuts, o.id]
                              : cuts.filter((i) => i !== o.id),
                          )
                        }
                      />
                      <span>
                        Remove from {o.section} · {o.source}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            <details open={!plan.changes.length}>
              <summary>Compare complete drafts</summary>
              <div className="drafts7">
                <pre>{text}</pre>
                <pre>{updated}</pre>
              </div>
            </details>
            <p>
              Uncheck any change that alters a fact.{" "}
              {size?.overflow
                ? "Review optional cuts or edit the draft manually. One-page download stays blocked until the full draft fits."
                : "Check your final PDF before submitting."}
            </p>
            <div className="decision7">
              <button onClick={() => dialog.current.close()}>
                Keep original
              </button>
              <button
                disabled={!available || updated === text}
                onClick={() => {
                  dialog.current.close();
                  apply(updated);
                }}
              >
                <Check />
                Apply selected edits
              </button>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
