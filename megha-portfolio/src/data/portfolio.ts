/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  SINGLE SOURCE OF TRUTH FOR ALL PORTFOLIO CONTENT
 *  Edit this file to update anything shown on the site – both the 3D world
 *  and the classic portfolio read from here. Every fact below comes from
 *  Maria Megha L's resume. Set a URL to `null` when no real link exists;
 *  the UI hides buttons for null links instead of inventing them.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export const profile = {
  name: "Maria Megha L",
  shortName: "Maria Megha",
  universe: "Megha's Digital Universe",
  tagline: "Beyond Code. Building What's Next.",
  headline: "Software Engineer | AI & Cloud Enthusiast",
  mission:
    "I don't just write code. I build experiences, engineer systems and turn ambitious ideas into reality.",
  roles: [
    "Software Engineer",
    "Full Stack Developer",
    "AI/ML Engineer",
    "Cloud & Distributed Systems Enthusiast",
    "Competitive Programmer",
  ],
  location: "Chennai, India",
  email: "meghalenin2107@gmail.com",
  links: {
    github: "https://github.com/Mariamegha",
    linkedin: "https://www.linkedin.com/in/maria-megha-l-294a92327/",
  },
  resumeUrl: "/resume/Maria-Megha-L-Resume.pdf",
  /** Put your photo at public/images/profile/maria-megha.jpg and set this to that path. */
  photo: null as string | null,
};

/**
 * The central statue. Set `model` to a GLB in /public (e.g. "/models/statue.glb") and the
 * placeholder sculpture is replaced automatically. See docs/STATUE-WORKFLOW.md.
 */
export const statue = {
  model: "/models/megha-statue.glb" as string | null,
  /** Target height in world units (the model is auto-scaled to this). */
  height: 6,
  /** Extra Y rotation (radians) if your model doesn't face +Z. */
  rotationY: 0,
  /** Engraved nameplate on the plinth. */
  plaque: { name: "Maria Megha L", title: "Software Engineer" },
};

export const about = {
  paragraphs: [
    "I'm a Computer Science and Engineering student at Chennai Institute of Technology who likes the part of engineering where an idea has to survive contact with real data, real load and real users.",
    "I've interned as a Software Development Engineer at Amazon, building Java and Scala data workflows on Apache Spark and AWS Step Functions, and as a DevOps Engineer at Zoho, where I worked on Site24x7 agent configurations and customer-load performance testing.",
    "Outside internships I build full-stack and AI systems end to end: agentic report generation with LangGraph, cryptographically enforced forensic pipelines, and adaptive learning platforms. Two of those projects earned Government of India funding.",
    "I practise problem solving every week (700+ LeetCode problems, top 11.63% globally) and I enjoy hackathons, where four of my teams have placed in the top five. I also mentor developers in DSA and software development.",
  ],
  highlights: [
    { value: "2", label: "Industry internships", detail: "Amazon · Zoho" },
    { value: "₹1.5L", label: "Govt. of India project funding", detail: "Across 2 projects" },
    { value: "700+", label: "LeetCode problems", detail: "Top 11.63% globally" },
    { value: "300+", label: "Developers mentored", detail: "Internzo" },
  ],
};

export type ExperienceItem = {
  id: string;
  company: string;
  role: string;
  period: string;
  start: string;
  location: string;
  accent: string;
  summary: string;
  points: string[];
  stack: string[];
};

export const experience: ExperienceItem[] = [
  {
    id: "amazon",
    company: "Amazon",
    role: "Software Development Engineer Intern",
    period: "May 2026 – July 2026",
    start: "2026",
    location: "Chennai, India",
    accent: "#ff9f43",
    summary:
      "Large-scale data processing, web scraping and cloud-native workflows on Apache Spark and AWS Step Functions.",
    points: [
      "Engineered Java- and Scala-based solutions for large-scale data processing, web scraping and cloud-native workflows using Apache Spark and AWS Step Functions, enabling reliable automated data pipelines and efficient downstream data availability.",
      "Optimized seller-recommendation workflows and upstream integrations by strengthening data validation, processing reliability and data-flow consistency, improving pipeline scalability and supporting reliable downstream analytics and recommendation workflows.",
    ],
    stack: ["Java", "Scala", "Apache Spark", "AWS Step Functions", "Data Pipelines", "Web Scraping"],
  },
  {
    id: "zoho",
    company: "Zoho Corporation",
    role: "DevOps Engineer Intern",
    period: "November 2025 – December 2025",
    start: "2025",
    location: "Chennai, India",
    accent: "#4cc9f0",
    summary:
      "Python executables, Site24x7 agent configurations, customer-load testing and performance optimisation.",
    points: [
      "Engineered Python-based executables and optimized Site24x7 agent configurations for high-fidelity data collection under varying customer workloads, improving monitoring reliability, system responsiveness, data consistency and customer-facing monitoring operations.",
      "Conducted customer-load testing and performance analysis to identify processing bottlenecks, evaluate agent behavior and optimize configurations for responsive, reliable data collection and stable monitoring across customer environments.",
    ],
    stack: ["Python", "Site24x7", "Load Testing", "Performance Analysis", "Monitoring"],
  },
];

export type Project = {
  id: string;
  index: string;
  title: string;
  shortTitle: string;
  kicker: string;
  description: string;
  accent: string;
  stack: string[];
  problem: string;
  solution: string;
  contribution: string[];
  features: string[];
  architecture: { label: string; detail: string }[];
  impact: { value: string; label: string }[];
  funding: string | null;
  /** Real repository URL, or null (button hidden). */
  github: string | null;
  /** Real live demo URL, or null (button hidden). */
  demo: string | null;
  /** Screenshot paths in /public, e.g. "/images/projects/bharatstat-1.png". Empty = procedural illustration. */
  screenshots: string[];
};

export const projects: Project[] = [
  {
    id: "forensic",
    index: "01",
    title: "Cryptographically Enforced AI Forensic Intelligence Platform",
    shortTitle: "AI Forensic Intelligence",
    kicker: "Security · Anomaly Detection · Explainable AI",
    description:
      "An autonomous forensic workflow that parses logs, detects anomalies, explains them and seals the evidence so it can't be quietly altered.",
    accent: "#b26bff",
    stack: ["Python", "Drain3", "Isolation Forest", "SHAP", "DuckDB", "Parquet", "Cryptography"],
    problem:
      "Digital forensic evidence is fragmented across heterogeneous sources and is tamper-sensitive: analysts lose time stitching logs together, and any evidence that can be silently modified loses its value.",
    solution:
      "An autonomous workflow that parses raw logs into templates, detects anomalies, explains every flag with SHAP, and stores evidence in a cryptographically enforced pipeline with just-in-time token controls and immutable evidence handling.",
    contribution: [
      "Built the autonomous ingestion and log-parsing workflow with Drain3 across 4+ heterogeneous sources.",
      "Implemented Isolation Forest anomaly detection with SHAP explanations so each alert is interpretable.",
      "Engineered the cryptographic evidence pipeline: JIT token controls and immutable evidence handling on DuckDB and Parquet.",
    ],
    features: [
      "Automated log parsing, anomaly detection and threat identification",
      "Explainable AI: every anomaly comes with SHAP feature attributions",
      "JIT token controls and immutable, tamper-evident evidence storage",
      "Columnar analytics on DuckDB + Parquet for fast investigation",
    ],
    architecture: [
      { label: "Ingest", detail: "4+ heterogeneous log sources" },
      { label: "Parse", detail: "Drain3 template mining" },
      { label: "Store", detail: "DuckDB + Parquet" },
      { label: "Detect", detail: "Isolation Forest" },
      { label: "Explain", detail: "SHAP attributions" },
      { label: "Seal", detail: "JIT tokens · immutable evidence" },
    ],
    impact: [
      { value: "94%", label: "Anomaly-detection F1" },
      { value: "55%", label: "Less analysis time" },
      { value: "₹50K", label: "Govt. of India funding" },
    ],
    funding: "Secured ₹50K Government of India funding",
    github: null,
    demo: null,
    screenshots: [],
  },
  {
    id: "bharatstat",
    index: "02",
    title: "BharatStat — Agentic Statistical Report Generation System",
    shortTitle: "BharatStat",
    kicker: "Agentic AI · Statistical Intelligence · Document AI",
    description:
      "An AI statistical intelligence platform that turns raw CSV/XLSX data and documents into publication-ready statistical reports.",
    accent: "#4cc9f0",
    stack: ["Next.js", "FastAPI", "LangChain", "LangGraph", "PostgreSQL", "Redis", "Neo4j", "LayoutLMv3", "Qwen2.5-VL", "Docker"],
    problem:
      "Producing official statistical reports from heterogeneous CSV/XLSX data and scanned documents is slow, manual and hard to keep consistent.",
    solution:
      "An agentic pipeline that analyses heterogeneous tabular data through a 5-stage semantic analytics pipeline, and a 6-stage document intelligence pipeline that extracts data from documents and generates publication-ready reports.",
    contribution: [
      "Built the AI statistical intelligence platform with Next.js, FastAPI, LangChain, LangGraph, PostgreSQL, Redis and Neo4j.",
      "Designed the 5-stage semantic analytics pipeline for heterogeneous CSV/XLSX analysis.",
      "Developed the 6-stage document intelligence pipeline using LayoutLMv3, Qwen2.5-VL, Redis and Docker.",
    ],
    features: [
      "Automated analysis of heterogeneous CSV/XLSX datasets",
      "LangGraph agents orchestrating multi-stage analytics",
      "Knowledge graph context with Neo4j",
      "Document understanding with LayoutLMv3 and Qwen2.5-VL",
      "Publication-ready report generation",
    ],
    architecture: [
      { label: "Upload", detail: "CSV · XLSX · documents" },
      { label: "Understand", detail: "LayoutLMv3 · Qwen2.5-VL" },
      { label: "Orchestrate", detail: "LangGraph agents" },
      { label: "Context", detail: "PostgreSQL · Neo4j · Redis" },
      { label: "Analyse", detail: "5-stage semantic pipeline" },
      { label: "Report", detail: "Publication-ready output" },
    ],
    impact: [
      { value: "65%", label: "Efficiency improvement" },
      { value: "70%", label: "Less report preparation time" },
      { value: "₹1L", label: "Govt. of India funding" },
    ],
    funding: "Secured ₹1 lakh Government of India funding for real-time reporting",
    github: null,
    demo: null,
    screenshots: [],
  },
  {
    id: "edumite",
    index: "03",
    title: "EDUMITE — AI-Powered Adaptive Learning & Intelligent Tutoring Platform",
    shortTitle: "EDUMITE",
    kicker: "EdTech · LLMs · Personalisation",
    description:
      "An adaptive learning platform that finds a learner's weak concepts and tailors what they study next.",
    accent: "#ff5fa2",
    stack: ["Python", "LLMs", "NLP", "Machine Learning", "React", "Firebase"],
    problem:
      "One-size-fits-all study material ignores which concepts each learner actually struggles with.",
    solution:
      "An AI-powered platform that uses LLMs, NLP and behavioral analytics on quizzes and learner interactions to identify weak concepts, then adapts learning activities with personalised feedback and recommendations.",
    contribution: [
      "Developed the adaptive learning platform using LLMs, NLP and behavioral analytics.",
      "Implemented adaptive learning models, personalised feedback and intelligent recommendation workflows.",
    ],
    features: [
      "Weak-concept detection from quizzes and learner interactions",
      "Personalised study recommendations and targeted guidance",
      "Intelligent tutoring with LLM-generated feedback",
      "Learning paths that adapt to performance, engagement and knowledge gaps",
    ],
    architecture: [
      { label: "Interact", detail: "Quizzes · learner activity" },
      { label: "Analyse", detail: "NLP · behavioral analytics" },
      { label: "Model", detail: "Adaptive learning models" },
      { label: "Tutor", detail: "LLM feedback" },
      { label: "Recommend", detail: "Personalised next steps" },
    ],
    impact: [
      { value: "Adaptive", label: "Learning paths per student" },
      { value: "LLM", label: "Personalised feedback" },
    ],
    funding: null,
    github: null,
    demo: null,
    screenshots: [],
  },
];

export type SkillGroup = { id: string; label: string; color: string; items: string[] };

export const skillGroups: SkillGroup[] = [
  { id: "lang", label: "Programming", color: "#b26bff", items: ["Python", "Java", "C++", "C", "SQL", "TypeScript", "JavaScript"] },
  {
    id: "web",
    label: "Frontend & Backend",
    color: "#4cc9f0",
    items: ["React", "Next.js", "Node.js", "Express", "FastAPI", "Flask", "Flutter", "React Native", "Tailwind CSS"],
  },
  {
    id: "ai",
    label: "AI & ML",
    color: "#ff5fa2",
    items: ["LangChain", "LangGraph", "RAG", "LLMs", "SLMs", "Agentic AI", "BERT", "XGBoost", "OpenCV", "PyTorch"],
  },
  {
    id: "data",
    label: "Data & Cloud",
    color: "#7b8cff",
    items: ["Pandas", "NumPy", "Spark", "Kafka", "PostgreSQL", "MongoDB", "Neo4j", "Redis", "Firebase", "AWS", "S3", "Athena"],
  },
  {
    id: "sys",
    label: "Systems",
    color: "#36e2c4",
    items: ["HLD", "LLD", "Microservices", "Distributed Systems", "API Design", "Caching", "Message Queues", "Scalability", "OOP", "DBMS", "OS", "CN"],
  },
];

export const tools = ["Git", "GitHub", "Postman", "Swagger", "VS Code"];

export type Achievement = {
  id: string;
  event: string;
  organiser: string;
  result: string;
  scale: string;
  prize: string | null;
  focus: string;
  rank: number;
};

export const achievements: Achievement[] = [
  {
    id: "csic",
    event: "CSIC 1.0 Hackathon",
    organiser: "DSCI & MeitY (Govt. of India)",
    result: "Runner-Up",
    scale: "among 5,000+ projects",
    prize: "₹80K for cybersecurity innovation",
    focus: "Cybersecurity innovation",
    rank: 2,
  },
  {
    id: "cyberhack",
    event: "CyberHackathon v4.0",
    organiser: "Tamil Nadu Police Cyber Crime Cell",
    result: "Top 5 Finalist",
    scale: "among 800+ teams",
    prize: null,
    focus: "Innovative cybercrime detection",
    rank: 5,
  },
  {
    id: "hacksetu",
    event: "HackSetu 1.0",
    organiser: "Amity University (MP)",
    result: "Ranked 2nd",
    scale: "among 1,000+ global entries",
    prize: "₹20,000 for innovative technology solution",
    focus: "Innovative technology solution",
    rank: 2,
  },
  {
    id: "hackathon1",
    event: "Hack-A-Thon 1.0",
    organiser: "St. Peter's Engineering College (Hyderabad)",
    result: "Ranked 2nd",
    scale: "among 2,000+ entries",
    prize: "₹30,000 for software innovation",
    focus: "Software innovation",
    rank: 2,
  },
];

export type CodingProfile = {
  id: string;
  platform: string;
  handle: string;
  url: string | null;
  color: string;
  primary: { value: number; suffix: string; label: string };
  stats: { label: string; value: string }[];
};

/** Static figures copied from the resume – not live API data. Update them here. */
export const codingProfiles: CodingProfile[] = [
  {
    id: "leetcode",
    platform: "LeetCode",
    handle: "Maria_Megha_L",
    url: "https://leetcode.com/u/Maria_Megha_L/",
    color: "#ffa116",
    primary: { value: 700, suffix: "+", label: "problems solved" },
    stats: [
      { label: "Global ranking", value: "Top 11.63%" },
      { label: "Max contest rating", value: "1723" },
      { label: "Active days", value: "200+" },
    ],
  },
  {
    id: "codeforces",
    platform: "Codeforces",
    handle: "Maria_Megha_L",
    url: "https://codeforces.com/profile/Maria_Megha_L",
    color: "#4cc9f0",
    primary: { value: 570, suffix: "+", label: "programs solved" },
    stats: [
      { label: "Rank", value: "107289" },
      { label: "Bronze", value: "43" },
      { label: "Contest top finishes", value: "2" },
    ],
  },
  {
    id: "skillrack",
    platform: "Skillrack",
    handle: "CS24CIT0495",
    url: null,
    color: "#36e2c4",
    primary: { value: 272, suffix: "+", label: "programs solved" },
    stats: [
      { label: "Rank", value: "88210" },
      { label: "Bronze", value: "106" },
      { label: "Contest top finishes", value: "2" },
    ],
  },
  {
    id: "codechef",
    platform: "CodeChef",
    handle: "maria_megha_l",
    url: "https://www.codechef.com/users/maria_megha_l",
    color: "#b26bff",
    primary: { value: 180, suffix: "+", label: "problems solved" },
    stats: [
      { label: "Stars", value: "4★" },
      { label: "Highest rating", value: "1027" },
      { label: "Country rank", value: "130874" },
    ],
  },
];

export const certifications = [
  { id: "aws-ai", name: "AWS Certified AI Practitioner", issuer: "Amazon Web Services", color: "#ff9f43", url: null as string | null },
  { id: "aws-cp", name: "AWS Certified Cloud Practitioner", issuer: "Amazon Web Services", color: "#ffb86b", url: null as string | null },
  { id: "azure", name: "Microsoft Azure Applied Skills Credential", issuer: "Microsoft", color: "#4cc9f0", url: null as string | null },
];

export const education = {
  degree: "B.E. Computer Science and Engineering",
  institution: "Chennai Institute of Technology",
  location: "Chennai, India",
  period: "September 2024 – April 2028",
  startYear: 2024,
  startMonth: 8, // 0-based (September)
  endYear: 2028,
  endMonth: 3, // April
  cgpa: "8.6",
  cgpaScale: "10",
  milestones: [
    { year: "Sep 2024", label: "Began B.E. CSE at Chennai Institute of Technology" },
    { year: "Nov 2025", label: "DevOps Engineer Intern · Zoho" },
    { year: "May 2026", label: "SDE Intern · Amazon" },
    { year: "Apr 2028", label: "Expected graduation" },
  ],
};

export const volunteering = {
  org: "Internzo",
  role: "DSA & Development Mentor",
  period: "November 2025 – April 2026",
  detail: "Shaped 300+ aspiring developers through free DSA and software development training.",
};

/** IDs shared by the 3D world zones and the classic sections. */
export type ZoneId = "experience" | "projects" | "skills" | "achievements" | "coding" | "education" | "contact";
/** Everything that can open the info panel: the seven zones plus the statue's "About me". */
export type PanelId = ZoneId | "about";

export const aboutPanel = { id: "about" as const, label: "About", place: "The Statue", blurb: "Who I am", color: "#e9e4ff" };

/** Floating cards that orbit the statue. `panel` is what opens; `focus` expands a specific item. */
export const statueCards: { id: string; label: string; sub: string; panel: PanelId; focus?: string; color: string }[] = [
  { id: "about", label: "About me", sub: "Engineer · builder", panel: "about", color: "#e9e4ff" },
  { id: "amazon", label: "Amazon", sub: "SDE Intern · 2026", panel: "experience", focus: "amazon", color: "#ff9f43" },
  { id: "zoho", label: "Zoho", sub: "DevOps Intern · 2025", panel: "experience", focus: "zoho", color: "#4cc9f0" },
  { id: "projects", label: "Projects", sub: "Featured builds", panel: "projects", color: "#b26bff" },
  { id: "skills", label: "Skills", sub: "50+ technologies", panel: "skills", color: "#4cc9f0" },
  { id: "achievements", label: "Achievements", sub: "4 hackathon podiums", panel: "achievements", color: "#ffd166" },
  { id: "coding", label: "Coding profiles", sub: "1,700+ solved", panel: "coding", color: "#36e2c4" },
  { id: "contact", label: "Contact", sub: "Let's build", panel: "contact", color: "#ff5fa2" },
];

export const zones: { id: ZoneId; label: string; place: string; blurb: string; color: string }[] = [
  { id: "experience", label: "Experience", place: "Experience Towers", blurb: "Amazon · Zoho", color: "#ff9f43" },
  { id: "projects", label: "Projects", place: "Project Lab", blurb: "3 funded & featured builds", color: "#b26bff" },
  { id: "skills", label: "Skills", place: "Skills Nebula", blurb: "50+ technologies", color: "#4cc9f0" },
  { id: "achievements", label: "Achievements", place: "Achievement Arena", blurb: "Hackathons · certifications", color: "#ffd166" },
  { id: "coding", label: "Coding", place: "Coding Arena", blurb: "1,700+ problems solved", color: "#36e2c4" },
  { id: "education", label: "Education", place: "Education Space", blurb: "CIT · CGPA 8.6", color: "#7b8cff" },
  { id: "contact", label: "Contact", place: "Contact Portal", blurb: "Let's build something", color: "#ff5fa2" },
];
