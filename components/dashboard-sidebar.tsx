"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton } from "@clerk/nextjs";
import {
  ChevronsUpDown,
  LogOut,
  UserCog,
} from "lucide-react";

import { AxionLogo, AxionLogoImage } from "@/components/axion-logo";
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
import {
  getVisibleNavSections,
  isNavItemActive,
} from "@/lib/dashboard-nav";
import { cn } from "@/lib/utils";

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

  const sections = getVisibleNavSections(isAdmin);
  const initials = getInitials(userName) || "U";

  return (
    <Sidebar collapsible="icon" className="sidebar-shell border-r border-sidebar-border/70">
      <SidebarHeader className="border-b border-sidebar-border/50 pb-3">
        <Link
          href="/dashboard"
          className="group flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-sidebar-accent/60 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
        >
          <AxionLogoImage size={36} />
          <div className="flex min-w-0 flex-col group-data-[collapsible=icon]:hidden">
            <AxionLogo size="sm" className="leading-tight" />
            <span className="truncate text-[11px] font-medium text-muted-foreground/90">
              {orgName}
            </span>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent className="gap-0 px-1.5 pt-3">
        {sections.map((section, sectionIndex) => (
          <SidebarGroup key={section.label} className="py-1.5">
            {sectionIndex > 0 ? (
              <SidebarSeparator className="mx-2 mb-2.5 opacity-50" />
            ) : null}
            <SidebarGroupLabel className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/55">
              {section.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5 px-0.5">
                {section.items.map((item) => {
                  const isActive = isNavItemActive(pathname, item.href);
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={item.label}
                        className={cn(
                          "h-8 rounded-lg transition-all duration-150 group-data-[collapsible=icon]:justify-center",
                          isActive
                            ? "relative overflow-hidden bg-brand-subtle/50 pl-3.5 font-medium text-brand-strong shadow-none ring-0 hover:bg-brand-subtle/70 hover:text-brand-strong data-[active=true]:bg-brand-subtle/50 data-[active=true]:font-medium data-[active=true]:text-brand-strong dark:text-brand dark:data-[active=true]:text-brand before:pointer-events-none before:absolute before:inset-y-1.5 before:left-1.5 before:w-[3px] before:rounded-full before:bg-brand-strong before:content-[''] group-data-[collapsible=icon]:pl-2 group-data-[collapsible=icon]:before:hidden"
                            : "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-foreground",
                        )}
                      >
                        <Link href={item.href}>
                          <item.icon
                            className={cn(
                              "size-4 transition-colors",
                              isActive
                                ? "text-brand-strong dark:text-brand"
                                : "text-muted-foreground/80 group-hover/menu-button:text-foreground",
                            )}
                          />
                          <span className="tracking-tight">{item.label}</span>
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

      <SidebarFooter className="border-t border-sidebar-border/50 p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="rounded-xl border border-transparent transition-all hover:border-sidebar-border/60 hover:bg-sidebar-accent/60 data-[state=open]:border-sidebar-border/60 data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0!"
                >
                  <Avatar className="h-8 w-8 rounded-lg ring-1 ring-border/30">
                    {userImageUrl ? (
                      <AvatarImage src={userImageUrl} alt={userName} />
                    ) : null}
                    <AvatarFallback className="rounded-lg bg-linear-to-br from-brand to-brand-strong text-xs font-semibold text-white">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                    <span className="truncate font-semibold tracking-tight">
                      {userName}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {userEmail}
                    </span>
                  </div>
                  <ChevronsUpDown className="ml-auto size-4 text-muted-foreground/70 group-data-[collapsible=icon]:hidden" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-xl border-border/70 p-1 shadow-lg"
                side={isMobile ? "bottom" : "right"}
                align="end"
                sideOffset={6}
              >
                <DropdownMenuLabel className="p-0 font-normal">
                  <div className="flex items-center gap-2 rounded-lg bg-muted/30 px-2 py-2 text-left text-sm">
                    <Avatar className="h-8 w-8 rounded-lg">
                      {userImageUrl ? (
                        <AvatarImage src={userImageUrl} alt={userName} />
                      ) : null}
                      <AvatarFallback className="rounded-lg bg-linear-to-br from-brand to-brand-strong text-xs font-semibold text-white">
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
                  <DropdownMenuItem asChild className="rounded-lg">
                    <Link href="/dashboard/account">
                      <UserCog />
                      Account
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <SignOutButton redirectUrl="/">
                  <DropdownMenuItem className="rounded-lg text-destructive focus:text-destructive">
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
