import React from "react";
import { name } from "./Dashboard.jsx";

export function KeywordReview({ original, current, undoLine, text }) {
  const remaining = current.checks.filter((c) => c.points < c.max);
  const additions = original.draft.additions;
  const names = (rows) => rows.map((r) => name(r.name)).join(", ");
  return (
    <section className="keywords19" aria-label="Keyword comparison">
      {["core", "other"].map((group) => {
        const start = original.match[group],
          rows = current.match[group];
        const found = rows.filter((r) => r.cv),
          old = start.filter((r) => r.cv);
        const gained = found.filter((r) => !old.some((o) => o.name === r.name));
        const lost = old.filter((o) => !found.some((r) => r.name === o.name));
        const missing = rows.filter((r) => !r.cv);
        return (
          <div key={group}>
            <h3>{group === "core" ? "Core skills" : "Other job keywords"}</h3>
            {!rows.length ? (
              <p>No separate terms detected for this target.</p>
            ) : (
              <>
                <strong>
                  {old.length} of {start.length} → {found.length} of{" "}
                  {rows.length} matched
                </strong>
                {gained.length > 0 && (
                  <p className="gain19">New matches · {names(gained)}</p>
                )}
                {lost.length > 0 && (
                  <p className="lost19">Check removed terms · {names(lost)}</p>
                )}
                <details>
                  <summary>Review terms ({missing.length} missing)</summary>
                  {!!found.length && <p>Matched · {names(found)}</p>}
                  {!!missing.length && (
                    <p>
                      Missing · {names(missing)}. Include only work you have
                      actually done.
                    </p>
                  )}
                </details>
              </>
            )}
          </div>
        );
      })}
      <details className="evidence19">
        <summary>
          Review keyword edits ({additions.length}) and remaining checks (
          {remaining.length})
        </summary>
        <p>
          These wording changes come from your original draft. Check each one
          against your experience before downloading.
        </p>
        {additions.length === 0 && (
          <p>
            No automatic keyword substitutions were supported. Use Edit resume
            if you have additional facts to include.
          </p>
        )}
        {additions.map((a, i) => (
          <div key={i}>
            <b>{name(a.term)}</b>
            <p>{a.before}</p>
            <p className="gain19">{a.after}</p>
            {text.split("\n").includes(a.after) && (
              <button onClick={() => undoLine(a)}>
                Restore previous wording
              </button>
            )}
          </div>
        ))}
        {remaining.map((c) => (
          <p key={c.name}>
            <b>{c.name}</b> · {c.tip}
          </p>
        ))}
      </details>
    </section>
  );
}
