import { fileURLToPath } from "node:url";
import { prepare } from "./rewrite.mjs";
import { assess } from "./analysis.mjs";

let loading;
async function load() {
  const { pipeline, env } = await import("@huggingface/transformers");
  env.allowRemoteModels = false;
  env.localModelPath = fileURLToPath(new URL("./models/", import.meta.url));
  return pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2", {
    dtype: "q8",
    local_files_only: true,
    session_options: { intraOpNumThreads: 2, interOpNumThreads: 1 },
  });
}
export async function embed(texts) {
  const model = await (loading ??= load().catch((e) => {
    loading = null;
    throw e;
  }));
  const vectors = [];
  for (let i = 0; i < texts.length; i += 8) {
    const batch = await model(texts.slice(i, i + 8), {
      pooling: "mean",
      normalize: true,
    });
    vectors.push(...batch.tolist());
  }
  return vectors;
}
const clean = (s) =>
  s
    .trim()
    .replace(/^[•*▪–-]\s*/, "")
    .replace(/\s+/g, " ");
const safe = (s) =>
  !/@|https?:|www\.|\b(?:github|linkedin)\.com|(?:\d[ ()-]*){9,}/i.test(s);
function chunks(text) {
  return text
    .split(/\n|[•;]|(?<=[.!?])\s+(?=[A-Z])/)
    .map(clean)
    .filter((s) => s.length >= 12 && safe(s))
    .flatMap((s) => s.match(/.{1,420}(?:\s|$)|.{1,420}/g) || [])
    .map(clean);
}
const unique = (xs) => [...new Set(xs)];
const cosine = (x, y) =>
  Math.max(
    -1,
    Math.min(
      1,
      x.reduce((n, v, i) => n + v * y[i], 0),
    ),
  );
export async function semantic(resume, job, target) {
  const report = assess(resume, job, target);
  const { items } = prepare(resume);
  const requirements = unique([
    ...chunks(job).filter(
      (x) =>
        !/^general entry-level role:|^target skills:|^about us|^benefits/i.test(
          x,
        ),
    ),
    ...(target || []),
    ...report.a.rows.filter((r) => !r.cv).map((r) => r.name),
  ]);
  const sources = unique([
    ...items
      .filter((i) => safe(i.source))
      .map((i) => clean(i.source).slice(0, 420)),
    ...chunks(report.a.proof),
    ...chunks(report.a.fields.find(([k]) => k === "Summary")?.[1] || ""),
  ]);
  const queries = requirements.slice(0, 32),
    evidence = sources.slice(0, 72);
  const empty = {
    matches: [],
    ranking: [],
    average: null,
    limited: requirements.length > 32 || sources.length > 72,
  };
  if (!queries.length || !evidence.length) return empty;
  const vectors = await embed([...queries, ...evidence]);
  const matrix = queries.map((_, i) =>
    evidence.map((__, j) => cosine(vectors[i], vectors[queries.length + j])),
  );
  const matches = queries.map((requirement, i) => {
    const best = Math.max(...matrix[i]);
    return {
      requirement,
      source: evidence[matrix[i].indexOf(best)],
      similarity: +best.toFixed(3),
    };
  });
  const ranking = items
    .filter((i) => safe(i.source))
    .map((item) => {
      const col = evidence.indexOf(clean(item.source).slice(0, 420));
      if (col < 0) return null;
      const scores = matrix.map((row) => row[col]),
        best = Math.max(...scores);
      return {
        id: item.id,
        similarity: +best.toFixed(3),
        requirement: queries[scores.indexOf(best)],
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.similarity - a.similarity);
  return {
    ...empty,
    matches,
    ranking,
    average: +(
      matches.reduce((s, m) => s + m.similarity, 0) / matches.length
    ).toFixed(3),
  };
}
