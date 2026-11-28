import { apiRequest } from "./api";

// Shapes returned by the backend (GET /api/jobs, GET /api/companies ...).
export interface ApiCompany {
  id: string;
  name: string;
  location?: string | null;
  website?: string | null;
  description?: string | null;
}

export interface ApiJob {
  id: string;
  companyId: string;
  title: string;
  description: string;
  location: string | null;
  salary: string | null;
  status: "DRAFT" | "OPEN" | "CLOSED" | "PENDING" | "SUSPENDED";
  createdAt: string;
  updatedAt: string;
  company?: ApiCompany;
  _count?: { applications: number };
}

interface JobsResponse {
  success: boolean;
  data: ApiJob[];
}

/** Loads the public list of OPEN jobs (the backend never returns anything else here). */
export async function fetchOpenJobs(): Promise<ApiJob[]> {
  const res = await apiRequest<JobsResponse>("/jobs?limit=100");
  return Array.isArray(res.data) ? res.data : [];
}

// ---------------------------------------------------------------------------
// Display helpers (the database has no logo / category / rating fields, so these are derived)
// ---------------------------------------------------------------------------
const BADGES = [
  "bg-orange-100 text-orange-800",
  "bg-blue-100 text-blue-800",
  "bg-emerald-100 text-emerald-800",
  "bg-violet-100 text-violet-800",
  "bg-rose-100 text-rose-800",
  "bg-cyan-100 text-cyan-800",
  "bg-amber-100 text-amber-800",
];

export function companyInitials(name: string | undefined | null): string {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "CO";
  return words
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

/** Same company name -> always the same badge colour. */
export function badgeClass(name: string | undefined | null): string {
  const text = name ?? "";
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  return BADGES[hash % BADGES.length];
}

export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "recently";
  const minutes = Math.floor((Date.now() - then) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** Only says "Remote"/"Hybrid" when the recruiter actually wrote it in the location or title. */
export function workplaceOf(job: Pick<ApiJob, "location" | "title">): "Remote" | "Hybrid" | null {
  const text = `${job.location ?? ""} ${job.title}`.toLowerCase();
  if (text.includes("remote")) return "Remote";
  if (text.includes("hybrid")) return "Hybrid";
  return null;
}

// ---------------------------------------------------------------------------
// Categories: the schema has no category column, so a category is a set of title keywords.
// ---------------------------------------------------------------------------
export interface JobCategory {
  id: string;
  name: string;
  iconName: string;
  keywords: string[];
}

export const JOB_CATEGORIES: JobCategory[] = [
  {
    id: "engineering",
    name: "Engineering",
    iconName: "Code2",
    keywords: ["engineer", "developer", "software", "frontend", "backend", "full stack", "fullstack", "devops", "programmer", "qa", "tester"],
  },
  { id: "design", name: "Design", iconName: "Palette", keywords: ["design", "ux", "ui", "graphic", "creative"] },
  { id: "product", name: "Product", iconName: "Layers", keywords: ["product", "project", "scrum", "program manager"] },
  { id: "marketing", name: "Marketing", iconName: "TrendingUp", keywords: ["marketing", "seo", "content", "brand", "social media", "growth"] },
  { id: "data", name: "Data & AI", iconName: "Cpu", keywords: ["data", "machine learning", "artificial", "analytics", "analyst", "ml"] },
  { id: "sales", name: "Sales", iconName: "Briefcase", keywords: ["sales", "business development", "account manager", "customer"] },
  { id: "hr", name: "People & HR", iconName: "Users", keywords: ["hr", "recruiter", "recruitment", "talent", "people"] },
  { id: "finance", name: "Finance", iconName: "DollarSign", keywords: ["finance", "accountant", "accounting", "audit", "payroll"] },
];

const normalize = (text: string) => ` ${text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;

export function matchesCategory(job: Pick<ApiJob, "title">, categoryName: string): boolean {
  if (!categoryName) return true;
  const category = JOB_CATEGORIES.find((c) => c.name.toLowerCase() === categoryName.toLowerCase());
  if (!category) return normalize(job.title).includes(normalize(categoryName).trimEnd());
  const title = normalize(job.title);
  return category.keywords.some((k) => title.includes(` ${k.toLowerCase()}`));
}