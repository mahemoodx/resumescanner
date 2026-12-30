import React, { useState, useRef } from "react";
import { Link2, Upload, Type, BriefcaseBusiness } from "lucide-react";
export function JobTools({
  role,
  choose,
  read,
  posting,
  setPosting,
  children,
}) {
  const [link, L] = useState(""),
    [show, S] = useState(false),
    [message, M] = useState(""),
    [loading, B] = useState(false);
  const file = useRef();
  function tab(value = false) {
    choose(value);
    S(false);
    M("");
  }
  async function importText(get) {
    B(true);
    M("");
    try {
      const value = (await get()).trim();
      if (value.length < 40) throw Error();
      setPosting(value);
      choose(false);
      S(false);
      M("Review the imported text before scanning.");
    } catch {
      M(
        "Could not read this source. Open the job and paste its full description below.",
      );
    } finally {
      B(false);
    }
  }
  async function loadURL() {
    const url = new URL(link.trim());
    if (url.protocol !== "https:" || url.username || url.password)
      throw Error();
    const res = await fetch(url, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(10000),
    });
    if (
      !res.ok ||
      !/(html|text\/plain)/i.test(res.headers.get("content-type") || "")
    )
      throw Error();
    const body = await res.text();
    if (body.length > 3000000) throw Error();
    if (res.headers.get("content-type").includes("text/plain")) return body;
    const json = [
      ...body.matchAll(
        /<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi,
      ),
    ];
    for (const match of json) {
      try {
        const candidate = [JSON.parse(match[1])]
          .flat()
          .flatMap((o) => o["@graph"] || o)
          .find((o) => [o["@type"]].flat().includes("JobPosting"));
        if (candidate?.description)
          return [candidate.title, candidate.description]
            .filter(Boolean)
            .join("\n")
            .replace(/<[^>]+>/g, " ")
            .replace(/&amp;/g, "&")
            .replace(/&nbsp;/g, " ");
      } catch {}
    }
    throw Error();
  }
  return (
    <>
      <div className="pills">
        <button
          disabled={loading}
          aria-pressed={!role && !show}
          onClick={() => tab()}
        >
          <Type />
          Paste Text
        </button>
        <button
          disabled={loading}
          aria-pressed={show}
          onClick={() => {
            tab();
            S(true);
          }}
        >
          <Link2 />
          Paste Job Link
        </button>
        <button disabled={loading} onClick={() => file.current.click()}>
          <Upload />
          Upload File
        </button>
        <button
          disabled={loading}
          aria-pressed={role}
          onClick={() => tab(true)}
        >
          <BriefcaseBusiness />
          Job Role
        </button>
        <input
          hidden
          type="file"
          aria-label="Upload job description"
          ref={file}
          accept=".pdf,.docx,.txt"
          onChange={(e) => {
            const f = e.target.files[0];
            if (f) importText(() => read(f, () => {}));
            e.target.value = "";
          }}
        />
      </div>
      {show && (
        <div className="linkbox">
          <input
            aria-label="Job URL"
            type="url"
            placeholder="https://…"
            value={link}
            onChange={(e) => L(e.target.value)}
          />
          <button
            disabled={loading || !link.trim()}
            onClick={() => importText(loadURL)}
          >
            Import job
          </button>
          {/^https:\/\/[^\s]+$/i.test(link) && (
            <a href={link} target="_blank" rel="noreferrer">
              Open job ↗
            </a>
          )}
          <small>
            Public HTTPS pages with readable job data only. Some sites block
            imports.
          </small>
        </div>
      )}
      {loading || message ? (
        <p role="status">{loading ? "Reading job description…" : message}</p>
      ) : null}
      {children}
    </>
  );
}
