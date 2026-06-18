"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton } from "@clerk/nextjs";
import {
  BookOpen,
  ChevronsUpDown,
  Code,
  KeyRound,
  LayoutDashboard,
  LogOut,
  PiggyBank,
  ScrollText,
  Settings,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCog,
  Users,
  Workflow,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

type NavItem = {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  adminOnly?: boolean;
};

type NavSection = {
  label: string;
  items: NavItem[];
};

const NAV_SECTIONS: NavSection[] = [
  {
    label: "Overview",
    items: [{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Resources",
    items: [
      {
        label: "Playground",
        href: "/dashboard/playground",
        icon: Sparkles,
      },
      {
        label: "Provider Keys",
        href: "/dashboard/provider-keys",
        icon: KeyRound,
        adminOnly: true,
      },
      {
        label: "API Keys",
        href: "/dashboard/api-keys",
        icon: Code,
        adminOnly: true,
      },
      {
        label: "Routing Rules",
        href: "/dashboard/routing-rules",
        icon: Workflow,
        adminOnly: true,
      },
      {
        label: "Guardrails",
        href: "/dashboard/guardrails",
        icon: ShieldCheck,
        adminOnly: true,
      },
      {
        label: "Cost Governance",
        href: "/dashboard/cost-governance",
        icon: PiggyBank,
        adminOnly: true,
      },
      {
        label: "Cost Forecast",
        href: "/dashboard/forecast",
        icon: TrendingUp,
        adminOnly: true,
      },
      {
        label: "Request Logs",
        href: "/dashboard/request-logs",
        icon: ScrollText,
      },
      { label: "Docs", href: "/docs", icon: BookOpen },
    ],
  },
  {
    label: "Organization",
    items: [
      { label: "Team", href: "/dashboard/team", icon: Users, adminOnly: true },
      {
        label: "Settings",
        href: "/dashboard/settings",
        icon: Settings,
        adminOnly: true,
      },
    ],
  },
];

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function DashboardSidebar({
  isAdmin,
  orgName,
  userName,
  userEmail,
  userImageUrl,
}: {
  isAdmin: boolean;
  orgName: string;
  userName: string;
  userEmail: string;
  userImageUrl: string | null;
}) {
  const pathname = usePathname();
  const { isMobile } = useSidebar();

  const sections = NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => !item.adminOnly || isAdmin),
  })).filter((section) => section.items.length > 0);
  const initials = getInitials(userName) || "U";

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2.5 px-2 py-1.5 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          <div className="relative flex size-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-indigo-500 to-fuchsia-500 text-sm font-bold text-white shadow-sm ring-1 ring-white/10">
            {orgName.charAt(0).toUpperCase()}
          </div>
          <div className="flex min-w-0 flex-col group-data-[collapsible=icon]:hidden">
            <span className="truncate text-sm font-semibold leading-tight text-foreground">
              {orgName}
            </span>
            <span className="truncate text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              AI Gateway
            </span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarSeparator />

      <SidebarContent>
        {sections.map((section) => (
          <SidebarGroup key={section.label}>
            <SidebarGroupLabel className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/70">
              {section.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                {section.items.map((item) => {
                  const isActive =
                    item.href === "/dashboard"
                      ? pathname === "/dashboard"
                      : pathname.startsWith(item.href);
                  return (
                    <SidebarMenuItem key={item.href} className="relative">
                      {/* Branded active accent bar */}
                      {isActive && (
                        <span className="pointer-events-none absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-brand group-data-[collapsible=icon]:hidden" />
                      )}
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={item.label}
                        className={cn(
                          "group-data-[collapsible=icon]:justify-center",
                          isActive &&
                            "bg-brand-subtle font-medium text-brand-strong hover:bg-brand-subtle hover:text-brand-strong data-[active=true]:bg-brand-subtle data-[active=true]:text-brand-strong dark:text-brand dark:data-[active=true]:text-brand",
                        )}
                      >
                        <Link href={item.href}>
                          <item.icon
                            className={cn(
                              "transition-colors",
                              !isActive &&
                                "text-muted-foreground group-hover/menu-button:text-foreground",
                            )}
                          />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0!"
                >
                  <Avatar className="h-8 w-8 rounded-lg">
                    {userImageUrl ? (
                      <AvatarImage src={userImageUrl} alt={userName} />
                    ) : null}
                    <AvatarFallback className="rounded-lg bg-linear-to-br from-indigo-500 to-fuchsia-500 text-white">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                    <span className="truncate font-semibold">{userName}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {userEmail}
                    </span>
                  </div>
                  <ChevronsUpDown className="ml-auto size-4 group-data-[collapsible=icon]:hidden" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
                side={isMobile ? "bottom" : "right"}
                align="end"
                sideOffset={4}
              >
                <DropdownMenuLabel className="p-0 font-normal">
                  <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                    <Avatar className="h-8 w-8 rounded-lg">
                      {userImageUrl ? (
                        <AvatarImage src={userImageUrl} alt={userName} />
                      ) : null}
                      <AvatarFallback className="rounded-lg bg-linear-to-br from-indigo-500 to-fuchsia-500 text-white">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-semibold">{userName}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {userEmail}
                      </span>
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/account">
                      <UserCog />
                      Account
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <SignOutButton redirectUrl="/">
                  <DropdownMenuItem>
                    <LogOut />
                    Log out
                  </DropdownMenuItem>
                </SignOutButton>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
