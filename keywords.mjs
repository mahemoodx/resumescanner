// Only approved, line-local paraphrases may introduce a target term.
// Each rule needs positive evidence on that line, independent of similarity.
import { heading } from "./tailor.mjs";
import { matchingSkills } from "./score.mjs";

const rules = [
  [
    "version control",
    /\bused Git to track (?:source )?code changes\b/i,
    "Used Git for version control",
  ],
  ["api integration", /\bintegrated APIs\b/i, "Implemented API integration"],
  [
    "data pipelines",
    /\bpipelines for data processing\b/i,
    "data pipelines for processing",
  ],
  [
    "reporting",
    /\bprepared (weekly|monthly|quarterly|annual) reports\b/i,
    "Handled $1 reporting",
  ],
  [
    "forecasting",
    /\bcreated (sales|revenue|financial|demand) forecasts\b/i,
    "Performed $1 forecasting",
  ],
  [
    "documentation",
    /\bdocumented (workflows|procedures|APIs|processes)\b/i,
    "Wrote documentation for $1",
  ],
  [
    "error handling",
    /\bhandled (?:application )?errors (?:using|with) (try.catch|exceptions)\b/i,
    "Implemented error handling with $1",
  ],
  [
    "data cleaning",
    /\bcleaned (raw |customer |sales )?(datasets?|data)\b/i,
    "Performed data cleaning on $1$2",
  ],
  [
    "dashboard development",
    /\bdeveloped (interactive )?dashboards\b/i,
    "Performed $1dashboard development",
  ],
  [
    "data modeling",
    /\bdesigned (relational |dimensional )?data models\b/i,
    "Performed $1data modeling",
  ],
  [
    "statistics",
    /\bcalculated descriptive stats\b/i,
    "Calculated descriptive statistics",
  ],
  [
    "process mapping",
    /\bmapped (business |operational )?processes\b/i,
    "Performed $1process mapping",
  ],
  [
    "embeddings",
    /\b(text|sentence|document) embedding vectors\b/i,
    "$1 embeddings",
  ],
  ["tool calling", /\bimplemented (?:LLM )?tool calls\b/i, "$& (tool calling)"],
  [
    "model evaluation",
    /\bevaluated (classification|regression|prediction) models\b/i,
    "Performed model evaluation for $1 models",
  ],
  [
    "evaluation",
    /\bevaluated (agent|model|chatbot) responses\b/i,
    "Performed $1 response evaluation",
  ],
  [
    "api integration",
    /\bintegrated (REST|RESTful) APIs\b/i,
    "Implemented $1 API integration",
  ],
  [
    "authentication",
    /\bimplemented user login with (OAuth|JWT)\b/i,
    "Implemented user authentication with $1 login",
  ],
  [
    "json",
    /\bJavaScript Object Notation\b/i,
    "JavaScript Object Notation (JSON)",
  ],

  [
    "bug reporting",
    /\breported bugs in Jira\b/i,
    "Used Jira for bug reporting",
  ],

  [
    "monitoring",
    /\bmonitored (server|network|system|cloud) (health|performance|uptime)\b/i,
    "Performed $1 $2 monitoring",
  ],
  [
    "log analysis",
    /\banaly[sz]ed (server|security|application|system) logs\b/i,
    "Performed $1 log analysis",
  ],
  [
    "scripting",
    /\bwrote (Bash|Python|PowerShell|shell) scripts\b/i,
    "Used $1 scripting",
  ],
  [
    "iam",
    /\bidentity and access management\b/i,
    "identity and access management (IAM)",
  ],
  ["ticketing", /\bticket management system\b/i, "ticketing system"],
  [
    "troubleshooting",
    /\btroubleshot (hardware|software|network|connectivity) issues\b/i,
    "Performed $1 troubleshooting",
  ],
  ["wireframing", /\bcreated wireframes for\b/i, "Used wireframing for"],
  [
    "usability testing",
    /\bconducted usability tests\b/i,
    "Conducted usability testing",
  ],
  [
    "content writing",
    /\bwrote (blog|website|marketing) content\b/i,
    "Handled $1 content writing",
  ],
  [
    "candidate screening",
    /\bscreened (job )?candidates\b/i,
    "Performed $1candidate screening",
  ],
  [
    "onboarding",
    /\bonboarded (\d+\+? )?(new )?(employees|hires|clients)\b/i,
    "Handled onboarding for $1$2$3",
  ],
  [
    "scheduling",
    /\bscheduled (interview|appointment|meeting|shift)s\b/i,
    "Handled $1 scheduling",
  ],
  [
    "forecasting",
    /\bforecasted (revenue|sales|demand|cash flow)\b/i,
    "Performed $1 forecasting",
  ],
  [
    "lead generation",
    /\bgenerated (sales|B2B) leads\b/i,
    "Handled $1 lead generation",
  ],
  [
    "reporting",
    /\bprepared (weekly|monthly|quarterly|annual) (sales|inventory|financial|operations) reports\b/i,
    "Handled $1 $2 reporting",
  ],

  [
    "form validation",
    /\bvalidated (?:user )?form (inputs?|fields?|data|submissions?)\b/i,
    "Performed form validation on $1",
  ],
  [
    "form validation",
    /\bvalidation of form (inputs?|fields?|data)\b/i,
    "form validation for $1",
  ],
  [
    "reusable components",
    /\breusable (React|Vue|Angular) components\b/i,
    "reusable components in $1",
  ],
  [
    "reusable components",
    /\bcomponents (?:that were )?reused across\b/i,
    "reusable components shared across",
  ],
  [
    "reusable components",
    /\breusable UI components\b/i,
    "reusable components for the UI",
  ],
  [
    "cross-browser compatibility",
    /\btested (.{1,55}?) (?:on|in|across) ((?:Google )?Chrome(?:,? (?:and )?|\s*\/\s*)(?:Mozilla )?(?:Firefox|Safari|Edge))\b/i,
    "Tested $1 for cross-browser compatibility in $2",
  ],
  [
    "cross-browser compatibility",
    /\btested (.{1,55}?) (?:on|in|across) (multiple|different) browsers\b/i,
    "Tested $1 for cross-browser compatibility across $2 browsers",
  ],
  [
    "accessibility",
    /\b(implemented|added|tested) (keyboard navigation|screen reader support|ARIA labels|screen reader compatibility)\b/i,
    "$1 $2 (accessibility)",
  ],
  [
    "accessibility",
    /\b(WCAG(?: \d\.\d)?) (audit|checks?|testing)\b/i,
    "$1 accessibility $2",
  ],
  ["flexbox", /\bdisplay\s*:\s*flex\b/i, "CSS Flexbox (display: flex)"],
  ["css grid", /\bdisplay\s*:\s*grid\b/i, "CSS Grid (display: grid)"],
  ["media queries", /\bCSS @media rules?\b/i, "CSS media queries"],
  [
    "responsive design",
    /\b(layouts?|interfaces?|pages?) that (adapt|adapts|adjust|adjusts) to (?:different |various )?screen sizes\b/i,
    "responsive $1",
  ],
  [
    "mobile-first",
    /\bdesigned (.{1,45}?) for mobile first\b/i,
    "Designed $1 with a mobile-first approach",
  ],
  ["es6", /\bECMAScript 6\b/i, "ECMAScript 6 (ES6)"],
  [
    "browser devtools",
    /\b(Chrome|Firefox|Edge) developer console\b/i,
    "$1 DevTools console",
  ],
  [
    "data visualization",
    /\b(created|built|designed) (interactive |dynamic )?(charts|graphs)\b/i,
    "$1 $2$3 for data visualization",
  ],
  [
    "data analysis",
    /\b(analyzed|analysed) (sales|customer|student|financial|marketing) data\b/i,
    "Performed data analysis on $2 data",
  ],
  ["sql", /\bStructured Query Language\b/i, "Structured Query Language (SQL)"],
  [
    "etl",
    /\bextract,? transform,? and load\b/i,
    "extract, transform and load (ETL)",
  ],
  [
    "unit testing",
    /\bwrote tests for individual functions\b/i,
    "Wrote unit tests for individual functions",
  ],
  [
    "version control",
    /\bmanaged (?:source )?code versions (with|using) Git\b/i,
    "Managed version control $1 Git",
  ],
  [
    "collaboration",
    /\bworked (closely )?with (designers|developers|engineers|teammates|stakeholders|the team)\b/i,
    "Collaborated $1with $2",
  ],
  [
    "communication",
    /\bcommunicated (results|findings|updates) to\b/i,
    "Handled communication of $1 to",
  ],
  [
    "requirements gathering",
    /\bgathered (business|user|project) requirements\b/i,
    "Conducted requirements gathering for $1 needs",
  ],
  [
    "seo",
    /\bsearch engine optimization\b/i,
    "search engine optimization (SEO)",
  ],
  ["llm", /\blarge language models\b/i, "large language models (LLMs)"],
  [
    "rag",
    /\bretrieval[- ]augmented generation\b/i,
    "retrieval-augmented generation (RAG)",
  ],
  [
    "nlp",
    /\bnatural language processing\b/i,
    "natural language processing (NLP)",
  ],
  [
    "ci/cd",
    /\bcontinuous integration and continuous (delivery|deployment)\b/i,
    "continuous integration and continuous $1 (CI/CD)",
  ],
];
const uncertain =
  /@(?!(?:media)\b)|https?:|www\.|\b(?:my team|our team|others|colleagues|teammates|instructor|assistance|training|tutorials?|trying|struggled|assisted|helped|contributed|shadowing|in progress|intended|hypothetical|mock|sample|simulated|wish|won.t|cannot|should|aim|no|not|never|without|unfamiliar|theoretical|learning|learn|planned|planning|interested|aspiring|want|would|could|might|seeking|lack|observed|shadowed|didn.t|haven.t|can.t|unable|failed|future|instead of|rather than|intend|hope|goal|exposure|tutorial|example|training|studying)\b/i;
export function alignKeywords(text, rows) {
  const wanted = new Set(rows.filter((r) => !r.cv).map((r) => r.name));
  const additions = [];
  let eligible = false;
  const result = text
    .split("\n")
    .map((line, index) => {
      if (heading.test(line)) {
        eligible =
          /summary|profile|projects?|experience|employment|internships?|volunteer/i.test(
            line,
          );
        return line;
      }
      if (!eligible || uncertain.test(line) || line.length > 1500) return line;
      const source = line;
      // Do not apply a second rule based on the output of the first rule.

      for (const [term, pattern, change] of rules) {
        if (
          !wanted.has(term) ||
          !pattern.test(source) ||
          !pattern.test(line) ||
          matchingSkills(line, [term]).length
        )
          continue;
        const match = pattern.exec(line);
        const replacement =
          /^[a-z]/.test(match[0]) && /^[A-Z][a-z]/.test(change)
            ? change[0].toLowerCase() + change.slice(1)
            : change;
        const after = line.replace(pattern, replacement);
        // A rewording must preserve all target terms already on the source line.
        const terms = rows.map((r) => r.name);
        const nextTerms = matchingSkills(after, terms);
        if (matchingSkills(line, terms).some((t) => !nextTerms.includes(t)))
          continue;
        if (after === line || !nextTerms.includes(term)) continue;
        const quantities = (str) =>
          JSON.stringify(str.match(/\d+(?:[.,]\d+)*[%+]?/g) || []);
        if (term !== "es6" && quantities(line) !== quantities(after)) continue;
        additions.push({ term, before: line, after, line: index + 1 });
        wanted.delete(term);
        line = after;
      }
      return line;
    })
    .join("\n");
  return { text: result, additions };
}
