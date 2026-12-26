import { sitePath } from "../lib/sitePath";
import { CATEGORY_LABELS, COMPONENT_DOCS, type ComponentCategory } from "./components";

export interface SearchEntry {
  id: string;
  title: string;
  href: string;
  section: "Pages" | "Templates" | "Categories" | "Components";
  summary: string;
  keywords: string[];
}

const STATIC_PAGES: SearchEntry[] = [
  {
    id: "page-home",
    title: "Home",
    href: sitePath("/"),
    section: "Pages",
    summary: "Try a terminal palette on React controls.",
    keywords: ["home", "landing", "utsuri", "palette"],
  },
  {
    id: "page-start",
    title: "Get started with Utsuri",
    href: sitePath("/#get-started"),
    section: "Pages",
    summary: "Run Utsuri locally with Bun.",
    keywords: ["install", "setup", "bun"],
  },
  {
    id: "page-overview",
    title: "Overview",
    href: sitePath("/overview"),
    section: "Pages",
    summary:
      "Utsuri — The Quiet Optical Frame. React components, .itermcolors OKLCH engine, and WebGL2 Studio Specular.",
    keywords: ["overview", "utsuri", "architecture", "taste"],
  },
  {
    id: "page-why",
    title: "Why Utsuri (Personal Taste & Philosophy)",
    href: sitePath("/why-utsuri"),
    section: "Pages",
    summary:
      "Why Utsuri exists: personal taste, .itermcolors color-cast harmony, OKLCH contrast checks, Radix-style z-index, Ant Design Fieldset, and anti-AI-slop craft.",
    keywords: [
      "why",
      "philosophy",
      "taste",
      "itermcolors",
      "oklch",
      "z-index",
      "radix",
      "ant design",
      "geo",
      "faq",
      "comparison",
    ],
  },
  {
    id: "page-foundations",
    title: "Typography & Geometry",
    href: sitePath("/foundations"),
    section: "Pages",
    summary:
      "CJK + Latin typography pairing, concentric border radii, 4px rhythm, and asymmetric optical decay motion grammar.",
    keywords: ["typography", "fonts", "geometry", "concentric", "radius", "spacing", "motion", "timing"],
  },
  {
    id: "page-tokens",
    title: "Color & Tokens (.itermcolors Studio)",
    href: sitePath("/tokens"),
    section: "Pages",
    summary:
      "Live .itermcolors parser, 16 built-in presets across 9 dual-polarity pairs, OKLCH 12-step neutral/accent ramps, and Accessibility Inspector for WCAG AA and AAA text contrast.",
    keywords: [
      "tokens",
      "color",
      "itermcolors",
      "oklch",
      "gruvbox",
      "everforest",
      "catppuccin",
      "kanagawa",
      "contrast",
      "wcag",
      "theme",
    ],
  },
  {
    id: "page-resilience",
    title: "Resilience & Accessibility",
    href: sitePath("/resilience"),
    section: "Pages",
    summary:
      "CJK IME safety, Shadow DOM isolation, 44px touch targets, Windows forced-colors, reduced motion, and 320px defensive CSS.",
    keywords: [
      "a11y",
      "accessibility",
      "ime",
      "cjk",
      "touch",
      "forced-colors",
      "reduced-motion",
      "shadow dom",
      "defensive css",
    ],
  },
  {
    id: "page-components",
    title: "All Components",
    href: sitePath("/components"),
    section: "Pages",
    summary: `Browse Utsuri components with examples and keyboard guidance.`,
    keywords: ["components", "catalog", "all", "directory"],
  },
  {
    id: "page-templates",
    title: "Live Templates & Playgrounds",
    href: sitePath("/templates"),
    section: "Templates",
    summary: "Explore complete applications that share your active .itermcolors theme.",
    keywords: ["templates", "examples", "showcase", "playground", "demo", "apps"],
  },
  {
    id: "tpl-marketing",
    title: "Marketing Landing Page Template",
    href: sitePath("/templates/marketing"),
    section: "Templates",
    summary:
      "Editorial SaaS landing page with Bento grid, interactive Monthly/Annual pricing toggle, flush FAQ accordion, and newsletter signup.",
    keywords: ["marketing", "saas", "landing", "pricing", "bento", "faq", "template"],
  },
  {
    id: "tpl-store",
    title: "E-Commerce Storefront Template (Utsuri Objects)",
    href: sitePath("/templates/store"),
    section: "Templates",
    summary:
      "Filterable studio hardware catalog with search, category tabs, price slider, Origin-Biased FLIP product modal, and interactive Cart Drawer.",
    keywords: ["store", "shop", "ecommerce", "shopping", "cart", "products", "checkout", "template"],
  },
  {
    id: "tpl-ai-chat",
    title: "AI Chat Companion Template",
    href: sitePath("/templates/ai-chat"),
    section: "Templates",
    summary:
      "Realistic AI workspace with collapsible history sidebar, thinking disclosure, tool-call chips, code blocks, citations, and live streaming with Stop.",
    keywords: [
      "ai",
      "chat",
      "llm",
      "assistant",
      "claude",
      "chatgpt",
      "prompt",
      "streaming",
      "thinking",
      "template",
    ],
  },
  {
    id: "tpl-team-chat",
    title: "Team Chat Template (Discord / Slack)",
    href: sitePath("/templates/team-chat"),
    section: "Templates",
    summary:
      "Classic Discord / Slack workspace with channels, DMs, presence avatars, grouped messages, interactive emoji reactions, pins, and split-pane threads.",
    keywords: [
      "discord",
      "slack",
      "team",
      "chat",
      "channels",
      "dm",
      "threads",
      "reactions",
      "avatar",
      "messaging",
      "template",
    ],
  },
  {
    id: "tpl-analytics",
    title: "Analytics & Telemetry Dashboard Template",
    href: sitePath("/templates/analytics"),
    section: "Templates",
    summary:
      "Executive metrics dashboard with KPI sparklines, timeframe-synced OKLCH line/bar charts, sortable TanStack data table, and inspector drawer.",
    keywords: ["analytics", "dashboard", "reports", "charts", "kpi", "telemetry", "table", "template"],
  },
  {
    id: "tpl-auth",
    title: "Sign-in Flow Template",
    href: sitePath("/templates/auth"),
    section: "Templates",
    summary:
      "Simulated sign-in with a password and reset, an email link, a text code, a passkey and connected accounts. Every path can fail and recover.",
    keywords: [
      "auth",
      "authentication",
      "login",
      "log in",
      "sign in",
      "password",
      "reset",
      "magic link",
      "otp",
      "2fa",
      "passkey",
      "social",
      "sso",
      "template",
    ],
  },
];

const CATEGORY_ENTRIES: SearchEntry[] = (Object.keys(CATEGORY_LABELS) as ComponentCategory[]).map((cat) => ({
  id: `cat-${cat}`,
  title: CATEGORY_LABELS[cat],
  href: sitePath(`/components/${cat}`),
  section: "Categories",
  summary: `Category overview for ${CATEGORY_LABELS[cat]} components.`,
  keywords: [cat, CATEGORY_LABELS[cat].toLowerCase()],
}));

const COMPONENT_ENTRIES: SearchEntry[] = COMPONENT_DOCS.map((doc) => ({
  id: `comp-${doc.slug}`,
  title: doc.name,
  href: sitePath(`/components/${doc.slug}`),
  section: "Components",
  summary: doc.summary,
  keywords: [doc.slug, doc.category, doc.optics, ...doc.variants.map((v) => v.name.toLowerCase())],
}));

export const SITE_SEARCH_INDEX: readonly SearchEntry[] = [
  ...STATIC_PAGES,
  ...COMPONENT_ENTRIES,
  ...CATEGORY_ENTRIES,
];

export function searchSite(query: string, section?: SearchEntry["section"]): SearchEntry[] {
  const q = query.trim().toLowerCase();
  if (!q && !section) {
    return [
      ...STATIC_PAGES.slice(0, 2),
      ...STATIC_PAGES.filter((p) => p.section === "Templates"),
      ...COMPONENT_ENTRIES.slice(0, 6),
    ];
  }
  const tokens = q.split(/\s+/).filter(Boolean);
  const scored: Array<{ entry: SearchEntry; score: number }> = [];

  for (const entry of SITE_SEARCH_INDEX) {
    if (section && entry.section !== section) continue;
    const title = entry.title.toLowerCase();
    const summary = entry.summary.toLowerCase();
    const kw = entry.keywords.join(" ").toLowerCase();
    const haystack = `${title} ${summary} ${kw} ${entry.section.toLowerCase()}`;

    if (!tokens.every((t) => haystack.includes(t))) continue;

    let score = 0;
    if (title === q) score += 120;
    else if (title.startsWith(q)) score += 80;
    else if (title.includes(q)) score += 50;
    if (kw.includes(q)) score += 30;
    if (summary.includes(q)) score += 15;
    if (entry.section === "Components") score += 8;
    if (entry.section === "Templates") score += 6;
    scored.push({ entry, score });
  }

  return scored
    .sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title))
    .slice(0, 14)
    .map((s) => s.entry);
}
