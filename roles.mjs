// Illustrative entry-level profiles, grouped by field. No employer data.
export const categories = {
  "Data & analytics": [
    [
      "Data Analyst",
      "Clean datasets, answer business questions and explain trends through dashboards.",
      "SQL, Excel, Python, Power BI, Data visualization, Statistics",
      "Analyze placement rates by branch and explain two trends.",
    ],
    [
      "Business Analyst",
      "Gather requirements, document workflows and present recommendations to stakeholders.",
      "Excel, SQL, Requirements gathering, Process mapping, Communication",
      "Map a student registration process and document proposed improvements.",
    ],
    [
      "Power BI Developer",
      "Prepare data, build relationships and create reports for business users.",
      "Power BI, DAX, Power Query, SQL, Data modeling, Data visualization",
      "Build a placement dashboard with filters and DAX measures.",
    ],
    [
      "Data Scientist",
      "Explore data, build predictive models and evaluate their performance.",
      "Python, SQL, Pandas, Statistics, Machine learning, Scikit-learn",
      "Predict product demand and compare errors against a simple baseline.",
    ],
    [
      "Data Engineer",
      "Build pipelines that move, validate and transform data for reporting.",
      "Python, SQL, ETL, Data modeling, Spark, Git",
      "Load public CSV files into a database and test for duplicate records.",
    ],
    [
      "SQL Developer",
      "Write queries, design tables and improve reporting performance.",
      "SQL, Joins, Stored procedures, Indexing, Data modeling",
      "Design a library database and report on overdue books.",
    ],
  ],
  "AI & automation": [
    [
      "Generative AI Engineer",
      "Build applications using language models, retrieve relevant documents and evaluate answers.",
      "Python, LLM, RAG, Embeddings, LangChain, REST API, Git",
      "Create a campus FAQ assistant and check its answers against original sources.",
    ],
    [
      "AI Agent Developer",
      "Connect models to tools, manage workflow state and test decisions.",
      "Python, LLM, LangGraph, Tool calling, REST API, Evaluation",
      "Build a study planner that asks for approval before updating a schedule.",
    ],
    [
      "Machine Learning Engineer",
      "Train, evaluate and serve models with repeatable data pipelines.",
      "Python, Machine learning, Scikit-learn, Pandas, Git, FastAPI",
      "Serve a trained classifier through an API and measure prediction quality.",
    ],
    [
      "Automation Developer",
      "Connect applications and build reliable workflows with error handling.",
      "n8n, Webhooks, REST API, JSON, JavaScript",
      "Connect a test registration form to a spreadsheet and send a confirmation.",
    ],
  ],
  "Software development": [
    [
      "Frontend Developer",
      "Build responsive interfaces, integrate APIs and test user interactions.",
      "HTML, CSS, JavaScript, React, Git, REST API, Responsive design, Flexbox, CSS Grid, Media queries, Mobile-first, ES6+, Figma, Reusable components, Form validation, Browser DevTools, Accessibility, Cross-browser testing",
      "Create a mobile-friendly course catalog with filters and loading states.",
    ],
    [
      "Backend Developer",
      "Design application endpoints, manage data and write automated tests.",
      "REST API, SQL, Git, Unit testing, Authentication, Node.js",
      "Create a booking API that prevents duplicate reservations.",
    ],
    [
      "Full Stack Developer",
      "Build interfaces and server endpoints and connect them to a database.",
      "HTML, CSS, JavaScript, React, Node.js, SQL, Git, REST API",
      "Build an event registration app with a searchable admin view.",
    ],
    [
      "React Developer",
      "Develop reusable components, manage state and connect web applications to APIs.",
      "React, JavaScript, TypeScript, CSS, Git, Unit testing, REST API",
      "Build a job tracker with filters, editable applications and component tests.",
    ],
    [
      "Python Developer",
      "Build scripts and services, process data and test application behavior.",
      "Python, SQL, Git, REST API, Unit testing, Flask",
      "Create a Flask expense tracker with a CSV import and tests.",
    ],
    [
      "Java Developer",
      "Implement application logic, work with databases and test web services.",
      "Java, Spring Boot, SQL, REST API, Git, Unit testing",
      "Build a student records service with validation and tests.",
    ],
    [
      "Software Engineer",
      "Implement features, debug defects and test code with teammates.",
      "Data structures, Algorithms, Git, SQL, Unit testing, Problem solving",
      "Build a task scheduler and explain how you tested edge cases.",
    ],
    [
      "Android Developer",
      "Build Android screens, connect APIs and manage application data.",
      "Kotlin, Android Studio, Jetpack Compose, REST API, Git",
      "Create an offline study planner with local storage.",
    ],
    [
      "QA Tester",
      "Write test cases, reproduce defects and verify fixes before release.",
      "Manual testing, Test cases, Bug reporting, SQL, Postman, Jira",
      "Test a sample checkout flow and document reproducible issues.",
    ],
  ],
  "IT & cloud": [
    [
      "DevOps Engineer",
      "Automate builds, test deployments and monitor services.",
      "Linux, Git, Docker, CI/CD, AWS, Scripting",
      "Set up a pipeline that runs tests and builds a container.",
    ],
    [
      "Cloud Engineer",
      "Configure cloud infrastructure, control access and monitor resource usage.",
      "AWS, Linux, Networking, IAM, Monitoring, Scripting",
      "Host a static portfolio and document its access settings.",
    ],
    [
      "Cybersecurity Analyst",
      "Review security alerts, triage incidents and document defensive actions.",
      "Networking, Linux, SIEM, Log analysis, Incident response",
      "Summarize patterns in a sample set of anonymized security logs.",
    ],
    [
      "IT Support Specialist",
      "Troubleshoot device and software issues and document resolutions.",
      "Troubleshooting, Windows, Networking, Ticketing, Communication",
      "Create a troubleshooting guide for common campus IT requests.",
    ],
  ],
  "Design, business & operations": [
    [
      "UI/UX Designer",
      "Research user needs, sketch journeys and test interactive prototypes.",
      "Figma, Wireframing, Prototyping, User research, Usability testing",
      "Prototype a course enrollment flow and record usability feedback.",
    ],
    [
      "Digital Marketing Associate",
      "Plan campaigns, write content and measure audience engagement.",
      "SEO, Google Analytics, Content writing, Social media, Excel",
      "Design a campaign plan for a college event and define success metrics.",
    ],
    [
      "HR Associate",
      "Coordinate interviews, organize employee records and support onboarding.",
      "Recruitment, Excel, Communication, Onboarding, Scheduling",
      "Create a hiring tracker with fictional candidate data.",
    ],
    [
      "Financial Analyst",
      "Review financial statements, prepare budgets and explain performance changes.",
      "Excel, Accounting, Financial modeling, Budgeting, Forecasting",
      "Build a monthly budget and explain differences from actual spending.",
    ],
    [
      "Business Development Associate",
      "Research prospects, track opportunities and prepare sales presentations.",
      "Sales, CRM, Lead generation, Communication, Excel",
      "Prepare a prospect list and a sample pitch for a campus service.",
    ],
    [
      "Customer Support Associate",
      "Answer questions, track issues and escalate unresolved cases.",
      "Customer service, Communication, CRM, Troubleshooting, Ticketing",
      "Draft responses and escalation steps for common service requests.",
    ],
    [
      "Operations Associate",
      "Track orders and inventory, coordinate schedules and report delays.",
      "Excel, Inventory management, Reporting, Communication, Scheduling",
      "Build a stock tracker with reorder alerts.",
    ],
  ],
};
export const profiles = Object.values(categories)
  .flat()
  .map(([title, description, skills, idea]) => ({
    title,
    description,
    skills,
    idea,
  }));
export const parseSkills = (s) => [
  ...new Set(
    s
      .split(/[,;\n]/)
      .map((t) => t.trim().toLowerCase())
      .filter((t) => /[a-z0-9]/.test(t)),
  ),
];
