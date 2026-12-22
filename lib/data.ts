// All page content lives here. Sections under components/sections/ only render it.

export const site = {
  url: "https://achald.me",
  repo: "https://github.com/achaldesai/achald.me",
};

export const profile = {
  name: "Achal Desai",
  roleTarget: "Senior Backend Engineer",
  location: "Mumbai, India",
  headline: "Achal Desai builds backends that hold up when things break.",
  positioning:
    "Senior backend engineer in Mumbai with 6+ years in production. I work mostly with Node.js, TypeScript, Kafka, MongoDB and AWS. Now at LTM (formerly LTIMindtree), on services for a system that supports 2M+ real estate professionals. Before that, the only backend engineer on a SaaS platform that grew from nothing to 50,000+ users.",
  email: "achald123@gmail.com",
  linkedin: "https://linkedin.com/in/achal-desai/",
  github: "https://github.com/achaldesai",
  resumeUrl: "/Achal_Desai_Senior_Backend_Engineer.pdf",
};

// `core: true` marks the skills to emphasize: the primary stack called
// out in the resume positioning, not every keyword in each category.
export const skillGroups: { label: string; items: { name: string; core?: boolean }[] }[] = [
  {
    label: "Languages",
    items: [
      { name: "TypeScript", core: true },
      { name: "Node.js", core: true },
      { name: "JavaScript" },
      { name: "Go and Python (personal projects)" },
    ],
  },
  {
    label: "Backend",
    items: [
      { name: "Microservices", core: true },
      { name: "REST API design", core: true },
      { name: "Express.js" },
      { name: "Authentication and validation" },
      { name: "Serverless Framework" },
      { name: "Jest" },
    ],
  },
  {
    label: "Events and messaging",
    items: [
      { name: "Kafka", core: true },
      { name: "AWS Lambda", core: true },
      { name: "SQS", core: true },
      { name: "Confluent" },
      { name: "Pub/sub" },
    ],
  },
  {
    label: "Data",
    items: [
      { name: "MongoDB", core: true },
      { name: "Redis", core: true },
      { name: "PostgreSQL (fundamentals)" },
      { name: "MySQL" },
      { name: "Firebase" },
    ],
  },
  {
    label: "Cloud and delivery",
    items: [
      { name: "AWS (EKS, API Gateway, S3, CloudWatch)", core: true },
      { name: "Kubernetes" },
      { name: "Docker" },
      { name: "GitLab CI/CD" },
      { name: "Infrastructure as code (AWS CDK)" },
      { name: "Datadog" },
    ],
  },
  {
    label: "Ways of working",
    items: [
      { name: "Mentoring" },
      { name: "AI-assisted engineering (Claude Code, GitHub Copilot, DeepSeek)" },
    ],
  },
];

export type ExperienceEntry = {
  company: string;
  title: string;
  /** The company's previous name, if people may still know it by that. */
  formerly?: string;
  /** Legal employer, when it differs from the product name. */
  employer?: string;
  location?: string;
  start: string;
  end: string;
  /** One line on what the job is, in plain words. */
  summary: string;
  /** Headline results. Every value must also appear in the resume. */
  metrics: { value: string; label: string }[];
  bullets: string[];
};

export const experience: ExperienceEntry[] = [
  {
    company: "LTM",
    formerly: "LTIMindtree",
    title: "Senior Software Engineer",
    location: "Mumbai",
    start: "Jan 2024",
    end: "Present",
    summary: "Node.js microservices and event-driven workflows on AWS.",
    metrics: [
      { value: "2M+", label: "real estate professionals" },
      { value: "99.9%", label: "uptime" },
      { value: "20%", label: "lower API latency" },
      { value: "15%", label: "less time to resolve incidents" },
    ],
    bullets: [
      "Architected and run Node.js microservices for a high-concurrency system supporting 2M+ real estate professionals, keeping 99.9% uptime through better API contracts and horizontal scaling.",
      "Built serverless workflows on AWS Lambda, SQS and Kafka for asynchronous data exchange, which decoupled services and made real-time analytics more fault tolerant.",
      "Cut end-to-end API latency by 20% by optimizing MongoDB aggregation pipelines, adding Redis caching and refining how high-volume operational data is read.",
      "Own the CI/CD lifecycle on GitLab and AWS (EKS, CloudWatch). Automated monitoring and alerting brought incident resolution time (MTTR) down by 15%.",
      "Lead the work between the Angular frontend and backend teams to define REST schemas, and hold the line on code quality and release discipline across the services.",
    ],
  },
  {
    company: "BharatCall",
    title: "Founding Backend Engineer",
    employer: "Neeks & Hanks Solutions",
    start: "Jul 2020",
    end: "Dec 2023",
    summary: "A direct-to-consumer SaaS platform, taken from first design to production.",
    metrics: [
      { value: "0 to 50,000+", label: "production users" },
      { value: "100+", label: "REST API endpoints" },
      { value: "1", label: "backend engineer: me" },
    ],
    bullets: [
      "Designed, built and scaled the whole backend on Node.js, Express and MongoDB as the only backend engineer.",
      "Designed 100+ REST API endpoints across two API versions, covering users, products, orders, suppliers, couriers and payments.",
      "Integrated an in-house SMPP SMS gateway, the WhatsApp Business API, Firebase in-app messaging and major payment processors.",
      "Shipped features end to end, pairing high-throughput backend workflows with Angular dashboards for real-time e-commerce and campaign tracking.",
      "Ran every production deployment, with logging, monitoring and automated pipelines for high availability and fast recovery.",
    ],
  },
];

export const education = {
  degree: "Bachelor of Engineering (B.E.), Information Technology",
  school: "Gujarat Technological University",
  start: "2017",
  end: "2021",
};

// Links into the trading service are pinned to a commit so they keep pointing
// at the code described here.
const TRADING_REPO = "https://github.com/achaldesai/algo-trade-app";
const tradingSource = (path: string) =>
  `${TRADING_REPO}/blob/c1ba24bc68e8767d010a4a67070dfc89a4f0072f/${path}`;

export const tradingSources = {
  feedHealth: tradingSource("src/services/FeedHealthMonitor.ts"),
  engine: tradingSource("src/services/TradingEngine.ts"),
  risk: tradingSource("src/services/RiskManager.ts"),
  stopLoss: tradingSource("src/services/StopLossMonitor.ts"),
};

// The project sections are sourced from GitHub, not the resume.
export const tradingService = {
  title: "The trading service",
  repo: TRADING_REPO,
  description:
    "A TypeScript backend for trading Indian equities, on paper or through Zerodha. It has live prices over a WebSocket, strategies, risk limits, backtests and a dashboard. I built it on my own time, and much of it is about what happens when something goes wrong.",
  facts: [
    { label: "Built with", value: "TypeScript, Node.js, Express, LMDB, WebSockets, Docker" },
    { label: "Tests", value: "490, all passing in CI" },
  ],
  decisions: [
    {
      title: "The panic button doesn't trust the broker's trade list",
      body: "My first version reported success while closing nothing, because that list is empty after a restart in paper mode. It now closes the positions in the app's own ledger and caps each sale at what the broker says the account holds. If the broker can't say, it uses the ledger and tells you.",
      source: tradingSource("src/services/TradingEngine.ts"),
      file: "TradingEngine.ts",
    },
    {
      title: "Each stock's stop-losses run in order",
      body: "Prices arriving together used to race on the same stop-loss. Each stock now has its own promise queue, so its prices are handled in order, none are dropped, and one slow stock doesn't hold up the rest.",
      source: tradingSource("src/services/StopLossMonitor.ts"),
      file: "StopLossMonitor.ts",
    },
    {
      title: "A failed startup step stops the process",
      body: "Startup runs in nine phases, each with a 30-second limit, and the process exits if one fails. If it can't log in to the live broker, it won't start at all.",
      source: tradingSource("src/lifecycle.ts"),
      file: "lifecycle.ts",
    },
    {
      title: "Backtest signals can't see the future",
      body: "A signal from today's close fills at tomorrow's open, with slippage and costs. Every run can be compared with putting the same money into an index fund on the same days.",
      source: tradingSource("src/services/BacktestService.ts"),
      file: "BacktestService.ts",
    },
    {
      title: "A failed restore leaves your data in place",
      body: "Backups use the database's own consistent snapshot instead of copying live files. A restore is prepared off to the side, and the current data is moved away, not deleted, until the swap succeeds.",
      source: tradingSource("src/db/DatabaseManager.ts"),
      file: "DatabaseManager.ts",
    },
    {
      title: "It never sells the same shares twice",
      body: "A strategy and a stop-loss can both want out of the same stock. Only one sell can be open at a time, so the stop-loss calls the other one off, counts what it already sold and sells the rest.",
      source: tradingSource("src/services/StopLossMonitor.ts"),
      file: "StopLossMonitor.ts",
    },
  ],
};

export const interpreter = {
  title: "A language interpreter in Go",
  repo: "https://github.com/achaldesai/GoInterpreter",
  description:
    "A lexer, parser and evaluator for Monkey, the language from Thorsten Ball's book Writing An Interpreter In Go. It has closures, first-class functions, arrays and hashes.",
  demoNote: "This runs my actual Go code in your browser, compiled to WebAssembly.",
};

const siteSource = (path: string) =>
  `${site.repo}/blob/cddc150829f9b587659ac500e90b12bcd19459a6/${path}`;

export const siteBuild = {
  title: "How this site is built",
  repo: site.repo,
  description:
    "The pages are static files in my own AWS account. The CDN, the DNS records and the visit counter's API are all defined in TypeScript with the AWS CDK, and pushing to GitHub publishes the site.",
  facts: [
    { label: "Built with", value: "Next.js, TypeScript, AWS CDK, GitHub Actions" },
    { label: "Where a page comes from", value: "Route 53 → CloudFront → S3" },
    { label: "Where the visit count comes from", value: "CloudFront → API Gateway → Lambda → DynamoDB" },
  ],
  decisions: [
    {
      title: "GitHub deploys without a stored AWS key",
      body: "Each deploy signs in with a short-lived token, which AWS only accepts from this repository's main branch. The role it gets can publish files and clear the cache, and nothing else.",
      source: siteSource("infra/lib/site-stack.ts"),
      file: "site-stack.ts",
    },
    {
      title: "The visit counter can't take a page down",
      body: "DynamoDB does the adding, so visits at the same moment are all counted. A rate limit caps what a flood of requests can cost. If the counter is down, the footer leaves the number out.",
      source: siteSource("infra/lib/visit-counter.ts"),
      file: "visit-counter.ts",
    },
    {
      title: "Old files stay up for tabs that are already open",
      body: "New scripts are uploaded before the pages that need them, and the old ones are kept. A second script then checks the live site, from the resume PDF to the 404 page, and the run fails if anything is wrong.",
      source: siteSource("scripts/deploy-site.sh"),
      file: "deploy-site.sh",
    },
    {
      title: "The DNS had to move before the site was fast",
      body: "My registrar's DNS pointed to CloudFront servers in the US, even for visitors in India, so the home page's HTML took about 0.8 seconds to reach Mumbai. Route 53 picks a location near each visitor, and the same page now arrives in about 0.05 seconds.",
      source: siteSource("infra/lib/site-stack.ts"),
      file: "site-stack.ts",
    },
  ],
};

export const otherProjects = [
  {
    title: "AI coding agent",
    description: "A command-line agent in Python that uses Gemini function calling to read, write and run code until a task is done.",
    link: "https://github.com/achaldesai/boot-llm-bot",
  },
  {
    title: "lightBulb",
    description: "A web page that controls a Philips WiZ smart bulb through the Samsung SmartThings API.",
    link: "https://github.com/achaldesai/lightBulb",
  },
];
