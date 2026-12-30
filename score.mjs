export const metric =
  /\d[\d,.]*\+?\s*(?:%|x\b|(?:(?:(?:responsive|UI(?:\/logic)?|monthly|student|active|new|daily|weekly|automated|frontend|web)\s+){0,2}(?:ms|modules?|bugs?|hours?|minutes?|days?|teams?|users?|clients?|customers?|records?|reports?|tests?|projects?|students?|pages?|products?|issues?|requests?|tickets?|components?|screens?|departments?)\b))|[$₹€£]\s*\d/i;
export const groups =
  "python|sql|power bi,powerbi|excel|tableau|javascript,js|typescript,ts|react,reactjs,react.js|node.js,nodejs,node js|tailwind css,tailwindcss,tailwind|redux|flux|unit testing,unit tests|html,html5|css,css3|git|aws,amazon web services|azure|gcp,google cloud|docker|kubernetes,k8s|java|c++|c#|.net|php|angular|vue,vue.js,vuejs|next.js,nextjs|flask|django|fastapi|rest api,rest apis,restful apis,restful api,restful|postgresql,postgres|mysql|mongodb|redis|linux|ci/cd|pandas|numpy|matplotlib|seaborn|spark|snowflake|etl|data analysis,data analytics|data visualization,data visualisation|data modeling,data modelling|machine learning,ml|deep learning|nlp|statistics|generative ai,genai|llm,llms|rag|langchain|langgraph|pytorch|tensorflow|figma|seo|crm|salesforce|project management|agile|scrum|jira|communication|leadership|teamwork|financial modeling|accounting|budgeting|sales|marketing|customer service|recruitment|event planning|inventory management|graphql|wcag|accessibility,accessible|usability|performance optimization,performance optimisation|application security|xss|csrf|micro-frontends,micro frontend,micro frontends|modular design|state management|mobx|context api|integration testing,integration tests|responsive design,responsive,responsive layout,responsive ui,responsive web design,responsive interfaces,responsive web interfaces,responsive and adaptive ui|front-end engineering,frontend engineering|code reviews,code review|constructive feedback|collaboration,collaborate,collaborating,collaborated|cross-functional collaboration,cross functional teams|adaptability,adaptable|continuous learning|attention to detail|code quality|problem solving|time management|github|wordpress|jest|es6,es6+,ecmascript 2015|large datasets|automated testing,automated tests|sass|less css,less.js|webpack|vite|adobe xd|build tools|version control|asynchronous data handling|cross-browser compatibility,cross browser testing,cross-browser testing,cross-browser|detail-oriented|google analytics|search console|prompt engineering|oop|database design|crud|ui/ux|component-based development|chatgpt|claude|gemini|browser devtools,devtools,chrome devtools,developer tools|willingness to learn,willing to learn|enthusiasm,enthusiastic|flexbox|css grid,grid|media queries|http|debugging|client-side validation|mobile-first|web performance|analytical thinking|selenium|webdriver|manual testing|regression testing|testng|xpath|dbms|rdbms|non-functional testing|functional testing|test case design|reusable components,reusable component|form validation,form validations|requirements gathering|process mapping|dax|power query|scikit-learn,sklearn|joins|stored procedures|indexing|embeddings|tool calling|evaluation|n8n|webhooks|json|authentication|spring boot|data structures|algorithms|kotlin|android studio|jetpack compose|test cases|bug reporting|postman|scripting|networking|iam|monitoring|siem|log analysis|incident response|troubleshooting|windows|ticketing|wireframing|prototyping|user research|usability testing|content writing|social media|onboarding|scheduling|forecasting|lead generation|reporting|data cleaning|data preprocessing|data pipelines|dashboard development|api integration|error handling|documentation|stakeholder management|customer support|search engine marketing|database management|quality assurance|inventory control|process improvement|financial reporting|candidate screening|performance testing|access control|workflow automation|model evaluation|model training|vector search|deployment"
    .split("|")
    .map((x) => x.split(","));
export const clean = (s) =>
  " " +
  s
    .toLowerCase()
    .replace(/\.(?![a-z])/g, " ")
    .replace(/[^a-z0-9+#.]+/g, " ")
    .trim() +
  " ";
const contains = (s, t) => s.includes(clean(t));
export function targets(list) {
  const map = new Map();
  for (const item of list) {
    const key = item.trim().toLowerCase();
    const aliases = groups.find((g) => g.includes(key)) || [key];
    if (key) map.set(aliases[0], aliases);
  }
  return [...map.values()];
}
export function score(resume, job, target) {
  const r = clean(resume),
    j = clean(job);
  let terms = target
    ? targets(target)
    : groups.filter((g) => g.some((t) => contains(j, t)));
  const skills = terms.map((g) => g[0]);
  if (!target) {
    const skip = new Set(
      "this that with from your will have must should years year experience working work skills required preferred strong good knowledge role team looking join about company candidate position responsibilities requirements ability using including such seeking need ideal able apply related field degree tools build develop create support within other into business excellent plus understanding and for the our are who you can job what data".split(
        " ",
      ),
    );
    const freq = {};
    for (const w of j.split(" "))
      if (
        /^[a-z]{4,}$/.test(w) &&
        !skip.has(w) &&
        !terms.flat().some((t) => contains(clean(t), w))
      )
        freq[w] = (freq[w] || 0) + 1;
    for (const w of Object.keys(freq).sort((a, b) => freq[b] - freq[a])) {
      if ((terms.length >= 6 && freq[w] < 2) || terms.length >= 18) break;
      terms.push([w]);
    }
  }
  if (!terms.length)
    throw Error(
      "Add more detail about the skills required for this role in English.",
    );
  const hit = [],
    miss = [];
  for (const g of terms)
    (g.some((t) => contains(r, t)) ? hit : miss).push(g[0]);
  const checks = [
    [
      "Experience or projects",
      /\b(experience|employment|projects?|work history|internships?)\b/i,
      10,
      "Label a section Experience or Projects.",
    ],
    [
      "Skills",
      /\b(skills|technologies|competencies)\b/i,
      5,
      "Group your tools under Skills.",
    ],
    [
      "Education or training",
      /\b(education|training|certifications?|qualifications)\b/i,
      5,
      "Include education or relevant training.",
    ],
    [
      "Action verbs",
      /\b(built|led|managed|designed|developed|created|improved|reduced|increased|delivered|implemented|analyzed|analysed|automated|organized|maintained|coordinated|achieved|supported|launched)\b/i,
      5,
      "Start a bullet with an action you took, such as “Built”.",
    ],
    [
      "Measurable results",
      metric,
      10,
      "Quantify a result with a verified figure, such as hours saved.",
    ],
    ["Email", /\S+@\S+\.\S+/, 5, "Add a contact email."],
  ].map(([name, re, max, tip]) => ({
    name,
    max,
    tip,
    points: re.test(resume) ? max : 0,
  }));
  checks.unshift({
    name: target ? "Role skills" : "Job terms",
    max: 60,
    points: Math.round((60 * hit.length) / terms.length),
  });
  return {
    skills,
    hit,
    miss,
    checks,
    total: checks.reduce((s, c) => s + c.points, 0),
  };
}

export function matchingSkills(line, job) {
  if (Array.isArray(job))
    return targets(job)
      .filter((g) => g.some((x) => contains(clean(line), x)))
      .map((g) => g[0]);
  const t = clean(line),
    j = clean(job);
  return groups
    .filter(
      (g) => g.some((x) => contains(j, x)) && g.some((x) => contains(t, x)),
    )
    .map((g) => g[0]);
}
export function skillPosition(name, job) {
  if (Array.isArray(job)) {
    const k = targets(job).findIndex((g) => g.includes(name.toLowerCase()));
    if (k >= 0) return k;
    return groups.some((g) => g.includes(name.toLowerCase())) ? Infinity : null;
  }
  const aliases = groups.find((g) => g.includes(name.toLowerCase()));
  if (!aliases) return null;
  const text = clean(job);
  return Math.min(
    ...aliases.map((a) => text.indexOf(clean(a))).filter((i) => i >= 0),
  );
}
