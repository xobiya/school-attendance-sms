"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  LayoutDashboard,
  School,
  Users,
  CalendarCheck,
  CalendarDays,
  History,
  LogOut,
  Shield,
  GraduationCap,
  Menu,
  X,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  FileText,
  Zap,
  BarChart3,
  Settings,
  Clock,
  Smartphone,
  Sliders,
  User,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageToggle } from "@/components/language-toggle";
import { RoleSwitcher } from "@/components/role-switcher";
import { BottomTabBar } from "@/components/navigation/bottom-tab-bar";
import { I18nProvider, useI18n } from "@/lib/i18n/context";
import { logoutAction } from "@/actions/auth.actions";
import { cn } from "@/lib/utils";

export type DashboardUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  role: "ADMIN" | "TEACHER" | "PRINCIPAL";
};

export type NavItem = {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | null;
  badgeColor?: string;
};

export type NavSection = {
  label: string;
  items: NavItem[];
};

interface DashboardShellProps {
  user: DashboardUser;
  children: React.ReactNode;
}

function subscribeToSidebar(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getSidebarSnapshot(): boolean {
  try {
    return localStorage.getItem("sidebar_collapsed") === "true";
  } catch {
    return false;
  }
}

function getSidebarServerSnapshot(): boolean {
  return false;
}

function ShellInner({ user, children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { locale } = useI18n();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [commandOpen, setCommandOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [collapsedOverride, setCollapsedOverride] = React.useState<boolean | null>(null);

  const storedCollapsed = React.useSyncExternalStore(
    subscribeToSidebar,
    getSidebarSnapshot,
    getSidebarServerSnapshot
  );

  const collapsed = collapsedOverride ?? storedCollapsed;

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsedOverride(next);
    try {
      localStorage.setItem("sidebar_collapsed", String(next));
    } catch {
      // ignore storage errors
    }
  };

  const [userMenuOpen, setUserMenuOpen] = React.useState(false);
  const userMenuRef = React.useRef<HTMLDivElement>(null);

  const [prevPathname, setPrevPathname] = React.useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
  }

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    if (userMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [userMenuOpen]);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setCommandOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const isAdmin = user.role === "ADMIN";
  const isPrincipal = user.role === "PRINCIPAL";
  const isTeacher = user.role === "TEACHER";

  // Strictly role-aware navigation sections
  const navSections: NavSection[] = React.useMemo(() => {
    const sections: NavSection[] = [
      {
        label: locale === "am" ? "አቴንዳንስ" : "Attendance",
        items: [
          {
            title: locale === "am" ? "ዳሽቦርድ" : "Dashboard",
            href: "/dashboard",
            icon: LayoutDashboard,
          },
          ...(!isPrincipal
            ? [
                {
                  title: locale === "am" ? "አቴንዳንስ መዝግብ" : "Take Attendance",
                  href: "/attendance",
                  icon: CalendarCheck,
                },
              ]
            : []),
          {
            title: locale === "am" ? "የ2 ሳምንት እይታ" : "Two-Week Grid",
            href: "/attendance/overview",
            icon: CalendarDays,
          },
          {
            title: locale === "am" ? "ልዩነቶችና እርማቶች" : "Exceptions & Late",
            href: "/attendance/exceptions",
            icon: Clock,
          },
        ],
      },
      {
        label: locale === "am" ? "ተማሪዎችና ክፍሎች" : "Classes & Students",
        items: [
          {
            title: locale === "am" ? "ክፍሎች" : "Classes",
            href: "/classes",
            icon: School,
          },
          {
            title: locale === "am" ? "የተማሪዎች ማውጫ" : "Students",
            href: "/students",
            icon: Users,
          },
          ...(isAdmin
            ? [
                {
                  title: locale === "am" ? "ወላጆችና አሳዳጊዎች" : "Guardians",
                  href: "/guardians",
                  icon: Users,
                },
              ]
            : []),
        ],
      },
    ];

    if (isAdmin || isPrincipal) {
      sections.push({
        label: locale === "am" ? "የወላጅ ማሳወቂያዎች" : "Notifications",
        items: [
          {
            title: locale === "am" ? "የመልእክት ታሪክ" : "SMS Logs",
            href: "/notifications",
            icon: History,
          },
          ...(isAdmin
            ? [
                {
                  title: locale === "am" ? "የኤስኤምኤስ ቴምፕሌቶች" : "SMS Templates",
                  href: "/notifications/templates",
                  icon: FileText,
                },
                {
                  title: locale === "am" ? "የመቅረት ፖሊሲዎች" : "Alert Policies",
                  href: "/settings/policies",
                  icon: Sliders,
                },
                {
                  title: locale === "am" ? "የሙከራ ኤስኤምኤስ" : "SMS Test Mode",
                  href: "/notifications/test",
                  icon: Zap,
                },
                {
                  title: locale === "am" ? "የSMSHub ውቅር" : "SMSHub Settings",
                  href: "/settings/smshub",
                  icon: Smartphone,
                },
              ]
            : []),
        ],
      });

      sections.push({
        label: locale === "am" ? "ሪፖርቶች" : "Reports",
        items: [
          {
            title: locale === "am" ? "የትምህርት ሪፖርቶች" : "Reports & Analytics",
            href: "/reports",
            icon: BarChart3,
          },
        ],
      });
    }

    if (isAdmin) {
      sections.push({
        label: locale === "am" ? "አስተዳደር" : "Administration",
        items: [
          {
            title: locale === "am" ? "መምህራንና ሠራተኞች" : "Teachers & Staff",
            href: "/teachers",
            icon: GraduationCap,
          },
          {
            title: locale === "am" ? "የኦዲት መዝገብ" : "Audit Logs",
            href: "/audit-logs",
            icon: Shield,
          },
          {
            title: locale === "am" ? "የት/ቤት ቅንብሮች" : "School Settings",
            href: "/settings",
            icon: Settings,
          },
        ],
      });
    }

    if (isTeacher) {
      sections.push({
        label: locale === "am" ? "መለያ" : "Account",
        items: [
          {
            title: locale === "am" ? "የግል መገለጫ" : "My Profile",
            href: "/profile",
            icon: User,
          },
        ],
      });
    }

    return sections;
  }, [locale, isAdmin, isPrincipal, isTeacher]);

  const allNavItems: NavItem[] = React.useMemo(
    () => navSections.flatMap((s) => s.items),
    [navSections]
  );

  const filteredCommandItems: NavItem[] = allNavItems.filter((i) =>
    i.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const isRouteActive = (href: string) => {
    if (href === "/attendance") return pathname === "/attendance";
    if (href === "/notifications") return pathname === "/notifications";
    if (href === "/settings") return pathname === "/settings";
    return pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col antialiased">
      {/* Top Universal Navbar */}
      <header className="sticky top-0 z-40 w-full border-b border-border bg-card/95 backdrop-blur-md no-print">
        <div className="flex h-14 items-center justify-between px-3 sm:px-6 gap-2">
          {/* Left: Brand & Mobile Trigger & Desktop Sidebar Toggle */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden inline-flex items-center justify-center size-11 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={locale === "am" ? "ምናሌ ክፈት" : "Open navigation menu"}
            >
              <Menu className="size-5" />
            </button>

            <button
              type="button"
              onClick={toggleCollapsed}
              className="hidden md:inline-flex items-center justify-center size-9 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
              aria-label={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
            >
              {collapsed ? (
                <PanelLeftOpen className="size-4" />
              ) : (
                <PanelLeftClose className="size-4" />
              )}
            </button>

            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 min-w-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="size-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0 shadow-xs">
                <Bell className="size-4" />
              </div>
              <span className="font-bold text-foreground text-sm tracking-tight truncate">
                {locale === "am" ? "የትምህርት ቤት አቴንዳንስ" : "School Attendance Management"}
              </span>
            </Link>
          </div>

          {/* Center: Search / Command Palette Shortcut */}
          <div className="hidden lg:flex items-center justify-center flex-1 max-w-sm mx-4">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="w-full h-9 flex items-center justify-between px-3 rounded-lg border border-border bg-muted/50 text-muted-foreground hover:bg-muted text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex items-center gap-2">
                <Search className="size-3.5" />
                <span>{locale === "am" ? "ገጾችን ይፈልጉ..." : "Search pages..."}</span>
              </span>
              <kbd className="inline-flex items-center px-1.5 py-0.5 rounded border border-border bg-card font-mono text-[10px] text-muted-foreground">
                Ctrl K
              </kbd>
            </button>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <RoleSwitcher currentRole={user.role} />
            <LanguageToggle />
            <ThemeToggle />

            {/* User Account Dropdown */}
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 min-h-11 sm:min-h-9 px-2 rounded-lg border border-border bg-muted/40 hover:bg-muted transition-colors text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-expanded={userMenuOpen}
                aria-label="User account menu"
              >
                <div className="size-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-xs shrink-0">
                  {user.name
                    ? user.name.slice(0, 2).toUpperCase()
                    : user.role.slice(0, 2)}
                </div>
                <div className="hidden md:flex flex-col text-left leading-tight">
                  <span className="font-semibold text-foreground max-w-[110px] truncate text-xs">
                    {user.name || user.role}
                  </span>
                  <span className="text-[10px] text-muted-foreground capitalize">
                    {user.role.toLowerCase()}
                  </span>
                </div>
                <ChevronDown className="size-3.5 text-muted-foreground hidden md:block" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-popover text-popover-foreground shadow-lg py-1.5 z-50 text-xs">
                  <div className="px-3 py-2 border-b border-border">
                    <p className="font-semibold truncate">
                      {user.name || "User Account"}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                      {user.email || "No email"}
                    </p>
                    <span className="mt-1.5 inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded bg-primary/10 text-primary">
                      {user.role}
                    </span>
                  </div>

                  <div className="py-1">
                    <Link
                      href="/profile"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2.5 hover:bg-muted font-medium transition-colors"
                    >
                      <User className="size-4 text-primary shrink-0" />
                      <span>{locale === "am" ? "የግል መገለጫ" : "My Profile"}</span>
                    </Link>
                  </div>

                  <div className="border-t border-border pt-1">
                    <form action={logoutAction}>
                      <button
                        type="submit"
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 text-destructive hover:bg-destructive/10 font-medium transition-colors text-left"
                      >
                        <LogOut className="size-4 shrink-0" />
                        <span>{locale === "am" ? "ውጣ" : "Sign out"}</span>
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Container: Sidebar + Content */}
      <div className="flex-1 flex w-full">
        {/* Desktop Fixed Collapsible Sidebar */}
        <aside
          aria-label="Primary navigation"
          className={cn(
            "hidden md:flex flex-col fixed top-14 bottom-0 left-0 z-30 border-r border-border bg-sidebar p-3 transition-all duration-200 ease-in-out no-print",
            collapsed ? "w-16" : "w-60"
          )}
        >
          <div className="space-y-4 overflow-y-auto flex-1 pr-0.5">
            {navSections.map((section) => (
              <div key={section.label} className="space-y-1">
                {!collapsed && (
                  <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {section.label}
                  </p>
                )}
                <nav className="space-y-0.5">
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const active = isRouteActive(item.href);

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        title={collapsed ? item.title : undefined}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex items-center rounded-lg text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          collapsed
                            ? "justify-center size-10 mx-auto"
                            : "justify-between px-2.5 py-2",
                          active
                            ? "bg-primary text-primary-foreground font-semibold shadow-2xs"
                            : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                        )}
                      >
                        <div className={cn("flex items-center min-w-0", collapsed ? "" : "gap-2.5")}>
                          <Icon className="size-4 shrink-0" />
                          {!collapsed && <span className="truncate">{item.title}</span>}
                        </div>
                      </Link>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>
        </aside>

        {/* Mobile Navigation Drawer Overlay */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs md:hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            <div
              className="fixed inset-y-0 left-0 w-72 bg-card p-4 shadow-xl flex flex-col justify-between border-r border-border"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="space-y-4 overflow-y-auto max-h-[calc(100vh-5rem)]">
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <div className="flex items-center gap-2.5">
                    <div className="size-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
                      <Bell className="size-4" />
                    </div>
                    <span className="font-bold text-foreground text-sm">
                      {locale === "am" ? "የትምህርት ቤት አቴንዳንስ" : "School Attendance Management"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close menu"
                    className="inline-flex items-center justify-center size-11 rounded-lg text-muted-foreground hover:bg-muted"
                  >
                    <X className="size-5" />
                  </button>
                </div>

                {navSections.map((sec) => (
                  <div key={sec.label} className="space-y-1">
                    <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {sec.label}
                    </p>
                    <nav className="space-y-0.5">
                      {sec.items.map((item) => {
                        const Icon = item.icon;
                        const active = isRouteActive(item.href);
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMobileMenuOpen(false)}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "flex items-center gap-2.5 min-h-11 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                              active
                                ? "bg-primary text-primary-foreground font-semibold"
                                : "text-foreground/80 hover:bg-muted"
                            )}
                          >
                            <Icon className="size-4 shrink-0" />
                            <span>{item.title}</span>
                          </Link>
                        );
                      })}
                    </nav>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-border">
                <form action={logoutAction}>
                  <Button
                    variant="ghost"
                    type="submit"
                    className="w-full min-h-11 justify-start gap-2.5 text-destructive hover:bg-destructive/10 text-sm px-3"
                  >
                    <LogOut className="size-4" />
                    <span>{locale === "am" ? "ውጣ" : "Sign out"}</span>
                  </Button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <main
          className={cn(
            "flex-1 p-4 pb-24 sm:p-6 sm:pb-24 md:pb-8 lg:p-8 w-full transition-all duration-200 min-h-[calc(100vh-3.5rem)]",
            collapsed ? "md:ml-16" : "md:ml-60"
          )}
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <BottomTabBar role={user.role} onOpenMore={() => setMobileMenuOpen(true)} />

      {/* Command Palette Modal (Ctrl+K) */}
      {commandOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-start justify-center pt-20 px-4"
          onClick={() => setCommandOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-card rounded-xl shadow-2xl border border-border overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 px-3.5 py-2.5 border-b border-border">
              <Search className="size-4 text-muted-foreground shrink-0" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={locale === "am" ? "ገጾችን ይፈልጉ..." : "Type to jump to a page..."}
                className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-border text-muted-foreground">
                ESC
              </kbd>
            </div>

            <div className="p-2 max-h-72 overflow-y-auto space-y-1">
              {filteredCommandItems.length === 0 ? (
                <div className="py-6 text-center text-xs text-muted-foreground">
                  No matching pages found.
                </div>
              ) : (
                filteredCommandItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => {
                        router.push(item.href);
                        setCommandOpen(false);
                      }}
                      className="w-full flex items-center justify-between min-h-11 px-3 py-2 rounded-lg text-sm hover:bg-muted text-foreground transition-colors text-left"
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="size-4 text-muted-foreground" />
                        <span className="font-medium">{item.title}</span>
                      </div>
                      <span className="text-[11px] font-mono text-muted-foreground">
                        {item.href}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function DashboardShell({ user, children }: DashboardShellProps) {
  return (
    <I18nProvider>
      <ShellInner user={user}>{children}</ShellInner>
    </I18nProvider>
  );
}
