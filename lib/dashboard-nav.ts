import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  Code,
  Gauge,
  KeyRound,
  LayoutDashboard,
  PiggyBank,
  ScanSearch,
  ScrollText,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
} from "lucide-react";

export type DashboardNavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  adminOnly?: boolean;
  description?: string;
};

export type DashboardNavSection = {
  label: string;
  items: DashboardNavItem[];
};

export const DASHBOARD_NAV_SECTIONS: DashboardNavSection[] = [
  {
    label: "Workspace",
    items: [
      {
        label: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
        description: "Workspace overview",
      },
      {
        label: "Request Logs",
        href: "/dashboard/request-logs",
        icon: ScrollText,
        description: "Inspect every gateway request",
      },
      {
        label: "Docs",
        href: "/docs",
        icon: BookOpen,
        description: "Integration guides and API reference",
      },
    ],
  },
  {
    label: "Platform",
    items: [
      {
        label: "Playground",
        href: "/dashboard/playground",
        icon: Sparkles,
        description: "Test models and prompts in real time",
      },
      {
        label: "Intelligent Routing",
        href: "/dashboard/routing-policies",
        icon: Workflow,
        adminOnly: true,
        description: "Feature routing policies for model: auto",
      },
      {
        label: "Guardrails",
        href: "/dashboard/guardrails",
        icon: ShieldCheck,
        adminOnly: true,
        description: "Safety policies and violation monitoring",
      },
      {
        label: "Cost Governance",
        href: "/dashboard/cost-governance",
        icon: PiggyBank,
        adminOnly: true,
        description: "Budgets, forecasts, and spend controls",
      },
      {
        label: "Hallucination Detection",
        href: "/dashboard/hallucination",
        icon: ScanSearch,
        adminOnly: true,
        description: "Async confidence scoring for sampled responses",
      },
      {
        label: "AI Quality Score",
        href: "/dashboard/quality",
        icon: Gauge,
        adminOnly: true,
        description: "Organization-wide response quality, by model/provider/feature",
      },
    ],
  },
  {
    label: "Access",
    items: [
      {
        label: "Provider Keys",
        href: "/dashboard/provider-keys",
        icon: KeyRound,
        adminOnly: true,
        description: "Connect OpenAI, Anthropic, and other providers",
      },
      {
        label: "API Keys",
        href: "/dashboard/api-keys",
        icon: Code,
        adminOnly: true,
        description: "Issue keys for your applications",
      },
    ],
  },
  {
    label: "Organization",
    items: [
      {
        label: "Team",
        href: "/dashboard/team",
        icon: Users,
        adminOnly: true,
        description: "Members, roles, and invitations",
      },
      {
        label: "Settings",
        href: "/dashboard/settings",
        icon: Settings,
        adminOnly: true,
        description: "Organization preferences and logging",
      },
    ],
  },
];

/** Nested routes that don't appear in the primary sidebar. */
const NESTED_ROUTE_LABELS: Record<string, string> = {
  "/dashboard/playground/compare": "Compare",
  "/dashboard/account": "Account",
};

function formatSegment(segment: string) {
  return segment
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function getVisibleNavSections(isAdmin: boolean) {
  return DASHBOARD_NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => !item.adminOnly || isAdmin),
  })).filter((section) => section.items.length > 0);
}

export function getFlatNavItems(isAdmin: boolean) {
  return getVisibleNavSections(isAdmin).flatMap((section) =>
    section.items.map((item) => ({ ...item, section: section.label })),
  );
}

export function isNavItemActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  if (href === "/docs") return pathname.startsWith("/docs");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export type DashboardBreadcrumb = {
  label: string;
  href: string;
};

export function getDashboardBreadcrumbs(pathname: string): DashboardBreadcrumb[] {
  if (!pathname.startsWith("/dashboard")) {
    return [{ label: "Dashboard", href: "/dashboard" }];
  }

  const crumbs: DashboardBreadcrumb[] = [];
  const segments = pathname.split("/").filter(Boolean);
  let path = "";

  for (const segment of segments) {
    path += `/${segment}`;
    const label =
      NESTED_ROUTE_LABELS[path] ??
      DASHBOARD_NAV_SECTIONS.flatMap((section) => section.items).find(
        (item) => item.href === path,
      )?.label ??
      formatSegment(segment);

    crumbs.push({ label, href: path });
  }

  return crumbs;
}
