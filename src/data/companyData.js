// Official Company Details as per Government Registration & Brand Guidelines
export const COMPANY_INFO = {
  tradeName: "GROCAVE",
  legalName: "GROCAVE",
  constitution: "Proprietorship",
  gstin: "10BHSPM4951N1ZU",
  registrationDate: "29/06/2022",
  tagline: "BUILD • GROW • THRIVE",
  subTagline: "Powering Innovations for a Healthier, Smarter Tomorrow.",
  industry: "Software Engineering, Cloud SaaS & Enterprise Problem Solving",
  
  contact: {
    phone: "7371005525",
    phoneFormatted: "+91 73710 05525",
    email: "info@grocave.online",
    supportEmail: "info@grocave.online",
    whatsapp: "https://wa.me/917371005525?text=Hello%20Grocave%20Team%2C%20I%20would%20like%20to%20discuss%20a%20software%20project.",
  },

  officeAddress: {
    line1: "Chhalera, Sector-44",
    city: "Noida",
    state: "Uttar Pradesh",
    pincode: "201303",
    country: "India",
    full: "Chhalera, Sector-44, Noida, Uttar Pradesh, 201303, India"
  },

  registeredAddress: {
    line1: "BUILDING NATHUNI MAHATO, DHOI Road",
    line2: "Dhoi Branch Post Office, DHOI",
    city: "Darbhanga",
    state: "Bihar",
    pincode: "846009",
    country: "India",
    full: "Dhoi Branch Post Office, BUILDING NATHUNI MAHATO, DHOI Road, DHOI, Darbhanga, Bihar, 846009, India"
  },

  businessAddress: {
    line1: "Chhalera, Sector-44",
    city: "Noida",
    state: "Uttar Pradesh",
    pincode: "201303",
    country: "India",
    full: "Chhalera, Sector-44, Noida, Uttar Pradesh, 201303, India"
  },

  compliance: {
    grievanceOfficer: "Grocave Compliance & Grievance Cell",
    grievanceEmail: "info@grocave.online",
    responseSLA: "Within 24-48 business hours",
    jurisdiction: "Competent courts in Darbhanga, Bihar, India"
  },

  brandColors: {
    primaryPurple: "#6A00FF",
    darkBackground: "#0B0B0F",
    lightBackground: "#F7F8FA"
  }
};

export const SERVICES = [
  {
    id: "whatsapp-support",
    title: "WhatsApp Automation & Support Agents",
    category: "Customer Support",
    icon: "MessageCircle",
    description: "Respond to routine questions and send timely updates through WhatsApp, with a handoff to your team when a customer needs a person.",
    features: ["Automated replies and follow-ups", "Customer support agents", "Notifications and reminders", "Human handoff"]
  },
  {
    id: "business-process-automation",
    title: "Business & Process Automation",
    category: "Operations",
    icon: "Workflow",
    description: "Connect the tools your team already uses and automate repetitive steps across departments.",
    features: ["Approval workflows", "Task routing and reminders", "Data entry and synchronization"]
  },
  {
    id: "reporting-automation",
    title: "MIS Reporting & Dashboard Automation",
    category: "Reporting & Analytics",
    icon: "ChartNoAxesCombined",
    description: "Turn data from spreadsheets and business systems into scheduled MIS reports and dashboards that refresh automatically.",
    features: ["Scheduled MIS reports", "Automated dashboard updates", "KPI tracking and report delivery"]
  },
  {
    id: "hrms",
    title: "HR Management Systems (HRMS)",
    category: "People Operations",
    icon: "UsersRound",
    description: "Bring employee records and everyday HR workflows into one system tailored to your team.",
    features: ["Employee records and onboarding", "Attendance and leave management", "HR approvals and reporting"]
  },
  {
    id: "custom-software",
    title: "Custom Internal Business Software",
    category: "Enterprise Systems",
    icon: "Cpu",
    badge: "Core Expertise",
    description: "Build internal tools around the way your teams work, from employee portals to operational systems and custom ERP modules.",
    features: [
      "Process Automation & Workflow Orchestration",
      "Legacy Codebase Modernization & Migration",
      "Bespoke Internal Business Portals & ERPs",
      "High-concurrency Database Design"
    ]
  },
  {
    id: "saas-engineering",
    title: "Scalable SaaS Platform Engineering",
    category: "Product Development",
    icon: "Layers",
    badge: "Cloud-Native",
    description: "From architecture to deployment, we build high-availability multi-tenant cloud platforms designed for tens of thousands of concurrent users.",
    features: [
      "Multi-tenant Database & Data Isolation",
      "Stripe & Razorpay Recurring Billing Integration",
      "Role-Based Access Control (RBAC) & Single Sign-On",
      "Real-time Telemetry & Usage Analytics"
    ]
  },
  {
    id: "ai-automation",
    title: "AI Workflows & Intelligent Engines",
    category: "Next-Gen Tech",
    icon: "Sparkles",
    badge: "Intelligent",
    description: "Inject smart machine intelligence, predictive models, and automated document / data pipelines directly into your operational systems.",
    features: [
      "Custom LLM & Agentic Workflow Integration",
      "Automated OCR & Document Parsing Engines",
      "Predictive Inventory & Demand Forecasting",
      "Conversational Client Support Agents"
    ]
  },
  {
    id: "cloud-devops",
    title: "Cloud Infrastructure & DevOps",
    category: "Infrastructure",
    icon: "ShieldCheck",
    badge: "99.99% Reliability",
    description: "Resilient containerized environments (AWS, GCP, Docker, Kubernetes) with automated CI/CD pipelines and bank-grade data security.",
    features: [
      "Zero-downtime CI/CD Automated Pipelines",
      "Kubernetes & Docker Container Orchestration",
      "Automated Daily Offsite Backups & Disaster Recovery",
      "End-to-End TLS & Data-at-Rest Encryption"
    ]
  },
  {
    id: "mobile-web",
    title: "Cross-Platform Mobile & Web Apps",
    category: "User Experience",
    icon: "Smartphone",
    badge: "Phone-First",
    description: "Pixel-perfect, hyper-responsive applications engineered with mobile-first fluidity, offline caching, and instant load speeds.",
    features: [
      "Progressive Web Apps (PWA) & Offline Sync",
      "React Native & Flutter Cross-Platform Apps",
      "Sub-second First Contentful Paint (FCP)",
      "Adaptive Layouts For All Screen Breakpoints"
    ]
  },
  {
    id: "api-integrations",
    title: "API Ecosystem & Enterprise Integration",
    category: "Connectivity",
    icon: "Network",
    badge: "High Throughput",
    description: "Seamlessly interconnect your CRM, ERP, payment gateways, WhatsApp Business APIs, and third-party logistics services.",
    features: [
      "REST & GraphQL Microservices Architecture",
      "Payment Gateway Integration (Razorpay, Stripe, UPI)",
      "WhatsApp Cloud API & SMS Gateways",
      "Webhook Architecture & Event-driven Queues"
    ]
  }
];

export const DEFAULT_INQUIRY_SERVICE = SERVICES.find(({ id }) => id === 'custom-software').title;

export const INQUIRY_SERVICES = [
  ...SERVICES.map(({ title }) => title),
  'ERP, Inventory & GST Automation',
  'Legacy Modernization & Cloud Migration'
];

export const SUBSIDIARY_BRANDS = [
  {
    id: "hrhisab",
    slug: "hrhisab",
    name: "HrHisab",
    domain: "hrhisab.online",
    url: "https://www.hrhisab.online/",
    image: "/products/hrhisab-preview.jpg",
    category: "HRMS & Payroll SaaS",
    tagline: "The complete people platform for Indian companies",
    description:
      "Hiring, attendance, shift tracking, automated payroll, PF, ESI compliance, and an employee self-service app in one unified workspace built for Indian teams.",
    highlights: ["Payroll, PF & ESI", "Attendance & Leave", "Employee App"],
    icon: "UsersRound"
  },
  {
    id: "repsetu",
    slug: "repsetu-pro",
    name: "RepSetu",
    domain: "repsetu.online",
    url: "https://www.repsetu.online/",
    image: "/products/repsetu-preview.jpg",
    category: "Gym & Fitness SaaS",
    tagline: "Gym management software & member app",
    description:
      "Operating system for modern gyms, fitness studios, and trainers — QR & selfie attendance, automated WhatsApp fee reminders, member app, workout videos, gym website, and Reva AI trainer.",
    highlights: ["QR & Selfie Attendance", "WhatsApp Fee Alerts", "Member App & Reva AI"],
    icon: "Dumbbell"
  },
  {
    id: "awaslok",
    slug: "awaslok",
    name: "AwasLok",
    domain: "awaslok.online",
    url: "https://awaslok.online/",
    image: "/products/awaslok-preview.jpg",
    category: "PG & Hostel Management SaaS",
    tagline: "Property, PG & hostel management made simple",
    description:
      "PG, hostel, and rental property management platform for India — track vacant beds, onboard tenants, verify UPI rent payments, send automated rent reminders, and issue digital receipts.",
    highlights: ["Vacant Bed Tracking", "UPI Rent Verification", "Digital Receipts"],
    icon: "Building2"
  }
];

export const PRODUCTS = [
  {
    name: "HrHisab",
    tagline: "The complete people platform for Indian companies",
    description: "Hiring, attendance, payroll, PF, ESI, time tracking, and employee self-service app in one workspace. Owned and operated by GROCAVE.",
    metrics: "hrhisab.online",
    status: "Live & Deployed",
    tags: ["Payroll & PF/ESI", "Attendance", "Employee App"]
  },
  {
    name: "RepSetu",
    tagline: "Gym management software & member app",
    description: "QR & selfie attendance, fee reminders, member app, workout videos, gym website, and Reva AI trainer. Owned and operated by GROCAVE.",
    metrics: "repsetu.online",
    status: "Live & Deployed",
    tags: ["Gym Management", "WhatsApp Dues", "Member App"]
  },
  {
    name: "AwasLok",
    tagline: "PG, hostel & property management made simple",
    description: "Track vacant beds, manage tenants, verify UPI rent payments, and issue digital receipts for Indian PGs and hostels. Owned and operated by GROCAVE.",
    metrics: "awaslok.online",
    status: "Live & Deployed",
    tags: ["Vacant Beds", "UPI Rent Tracking", "Digital Receipts"]
  }
];

export const STATS = [
  { value: "99.9%", label: "System Uptime SLA", icon: "Activity" },
  { value: "45+", label: "Problem-Solving Systems Built", icon: "Terminal" },
  { value: "< 24h", label: "Guaranteed Support Response", icon: "Clock" },
  { value: "100%", label: "Indian & Global Compliance", icon: "ShieldCheck" }
];
