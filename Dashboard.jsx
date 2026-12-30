import React from "react";
import {
  Check,
  Minus,
  ChartNoAxesColumn,
  Layers,
  Sparkles,
  ArrowRight,
  Lightbulb,
  ShieldCheck,
} from "lucide-react";
const names = {
  "css grid": "CSS Grid",
  dax: "DAX",
  json: "JSON",
  iam: "IAM",
  siem: "SIEM",
  n8n: "n8n",
  "api integration": "API integration",
  langgraph: "LangGraph",
  fastapi: "FastAPI",
  "browser devtools": "Browser DevTools",
  "react or angular or vue": "React, Angular or Vue",
  "tailwind css or sass": "Tailwind CSS or Sass",
  "webpack or vite": "Webpack or Vite",
  "python or java": "Python or Java",
  "react or angular": "React or Angular",
  wcag: "WCAG",
  xss: "XSS",
  csrf: "CSRF",
  github: "GitHub",
  graphql: "GraphQL",
  es6: "ES6",
  mobx: "MobX",
  wordpress: "WordPress",
  "context api": "Context API",
  "power bi": "Power BI",
  javascript: "JavaScript",
  typescript: "TypeScript",
  sql: "SQL",
  html: "HTML",
  css: "CSS",
  aws: "AWS",
  gcp: "GCP",
  "node.js": "Node.js",
  "next.js": "Next.js",
  "tailwind css": "Tailwind CSS",
  "rest api": "REST API",
  "ci/cd": "CI/CD",
  rag: "RAG",
  llm: "LLM",
  nlp: "NLP",
  mysql: "MySQL",
  postgresql: "PostgreSQL",
  mongodb: "MongoDB",
  php: "PHP",
  etl: "ETL",
  crm: "CRM",
  seo: "SEO",
  pytorch: "PyTorch",
  langchain: "LangChain",
  "generative ai": "Generative AI",
};
export const name = (t) =>
  Object.hasOwn(names, t) ? names[t] : t.charAt(0).toUpperCase() + t.slice(1);
function Tags({ items, missing = false }) {
  return (
    <div className={missing ? "gap" : "found"}>
      <h3>
        {missing ? "Missing skills" : "Matched skills"} <b>{items.length}</b>
      </h3>
      <div className="tags">
        {items.map((t) => (
          <span key={t}>
            {missing ? <Minus /> : <Check />}
            {name(t)}
          </span>
        ))}
        {!items.length && (
          <small>
            {missing
              ? "All identified skills appear in your resume."
              : "No direct skill matches found."}
          </small>
        )}
      </div>
    </div>
  );
}
export default function Dashboard({ report, ai, busy, err, request }) {
  const { total, hit, miss, checks, skills } = report;
  const found = hit.filter((t) => skills.includes(t)),
    gaps = miss.filter((t) => skills.includes(t));
  const extra = [...hit, ...miss].filter((t) => !skills.includes(t));
  const tips = checks
    .slice(0)
    .filter((c) => !c.points)
    .map((c) => [c.name, c.tip]);
  if (gaps.length)
    tips.unshift([
      "Address skill gaps",
      "If you’ve used " +
        gaps.slice(0, 3).map(name).join(", ") +
        ", describe a specific project and your contribution. Leave out skills you haven’t used.",
    ]);
  if (found.length)
    tips.push([
      "Show your experience",
      "Choose a bullet about " +
        name(found[0]) +
        " and explain what you did, who benefited and how you measured the result.",
    ]);
  if (!tips.length)
    tips.push([
      "Review your strongest project",
      "Lead with the work most relevant to the role. Include your contribution and a result you can verify.",
    ]);
  const online = !!document.querySelector('meta[name="review-enabled"]');
  return (
    <div className="dash">
      <details className="edits14">
        <summary>Recommended edits and additional job terms</summary>
        {extra.map((t) => (
          <p key={t}>
            {name(t)} · {hit.includes(t) ? "Matched" : "Missing"}
          </p>
        ))}{" "}
        <article className="actions">
          <div className="summary">
            <h2>
              <Lightbulb />
              Recommended edits
            </h2>
            <small>Editing checklist</small>
          </div>
          <div className="tips">
            {tips.map(([title, text], i) => (
              <div key={title}>
                <b>{String(i + 1).padStart(2, "0")}</b>
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </div>
            ))}
          </div>
        </article>
        {report.profile?.idea && (
          <div className="idea">
            <b>Practice project</b> {report.profile.idea}{" "}
            <small>Include it only after completing the work.</small>
          </div>
        )}
      </details>
      <article className="assist">
        <div className="summary">
          <h2>
            <Sparkles />
            AI suggestions
          </h2>
          {online && !ai && (
            <button disabled={!!busy} onClick={request}>
              {busy || (err ? "Retry suggestions" : "Generate suggestions")}
              <ArrowRight />
            </button>
          )}
        </div>
        {ai ? (
          <>
            <p>{ai.advice}</p>
            {ai.rewrite && (
              <>
                {" "}
                <div className="compare">
                  <div>
                    <h3>Original</h3>
                    <p>{ai.source}</p>
                  </div>
                  <div>
                    <h3>Suggested rewrite</h3>
                    <p>{ai.rewrite}</p>
                  </div>
                </div>
                <small>Check every claim before using this rewrite.</small>
              </>
            )}
          </>
        ) : (
          <p>
            {online
              ? "Get personalized feedback and a suggested rewrite for one resume bullet."
              : "Personalized AI rewrites are available in the AI-enabled version. Your recommendations above work offline."}
          </p>
        )}
        {err && (
          <>
            <p role="alert">{err}</p>
            <p>
              Local recommendations remain available under Recommended edits.
            </p>
          </>
        )}
      </article>
      <small className="note">
        <ShieldCheck />
        This estimate uses five weighted categories. Hiring systems may score
        your resume differently.
      </small>
    </div>
  );
}
