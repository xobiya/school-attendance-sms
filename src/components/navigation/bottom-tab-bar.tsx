"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarCheck,
  CalendarDays,
  Users,
  History,
  BarChart3,
  Menu,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n/context";

interface BottomTabBarProps {
  role: "ADMIN" | "TEACHER" | "PRINCIPAL";
  onOpenMore: () => void;
}

interface TabItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

/**
 * Role-aware mobile bottom navigation bar (< 768px) with >= 44x44px touch targets.
 */
export function BottomTabBar({ role, onOpenMore }: BottomTabBarProps) {
  const pathname = usePathname();
  const { locale } = useI18n();

  const tabs: TabItem[] = React.useMemo(() => {
    if (role === "TEACHER") {
      return [
        {
          label: locale === "am" ? "ዋና" : "Home",
          href: "/dashboard",
          icon: LayoutDashboard,
        },
        {
          label: locale === "am" ? "መዝግብ" : "Attend",
          href: "/attendance",
          icon: CalendarCheck,
        },
        {
          label: locale === "am" ? "2 ሳምንት" : "Grid",
          href: "/attendance/overview",
          icon: CalendarDays,
        },
        {
          label: locale === "am" ? "ተማሪዎች" : "Students",
          href: "/students",
          icon: Users,
        },
      ];
    }

    if (role === "PRINCIPAL") {
      return [
        {
          label: locale === "am" ? "ዋና" : "Home",
          href: "/dashboard",
          icon: LayoutDashboard,
        },
        {
          label: locale === "am" ? "2 ሳምንት" : "Grid",
          href: "/attendance/overview",
          icon: CalendarDays,
        },
        {
          label: locale === "am" ? "ሪፖርት" : "Reports",
          href: "/reports",
          icon: BarChart3,
        },
        {
          label: locale === "am" ? "ተማሪዎች" : "Students",
          href: "/students",
          icon: Users,
        },
      ];
    }

    // ADMIN
    return [
      {
        label: locale === "am" ? "ዋና" : "Home",
        href: "/dashboard",
        icon: LayoutDashboard,
      },
      {
        label: locale === "am" ? "መዝግብ" : "Attend",
        href: "/attendance",
        icon: CalendarCheck,
      },
      {
        label: locale === "am" ? "መልእክት" : "SMS",
        href: "/notifications",
        icon: History,
      },
      {
        label: locale === "am" ? "ተማሪዎች" : "Students",
        href: "/students",
        icon: Users,
      },
    ];
  }, [role, locale]);

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 inset-x-0 z-40 border-t border-border bg-card/95 backdrop-blur-md md:hidden no-print pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 items-center h-16 px-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            tab.href === "/attendance"
              ? pathname === "/attendance"
              : pathname === tab.href ||
                (tab.href !== "/dashboard" && pathname.startsWith(tab.href));

          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex flex-col items-center justify-center gap-1 min-h-11 rounded-lg px-1 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isActive
                  ? "text-primary font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="size-5 shrink-0" />
              <span className="truncate max-w-full leading-none">{tab.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={onOpenMore}
          aria-label={locale === "am" ? "ተጨማሪ ምናሌ" : "More navigation options"}
          className="flex flex-col items-center justify-center gap-1 min-h-11 rounded-lg px-1 py-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Menu className="size-5 shrink-0" />
          <span className="leading-none">{locale === "am" ? "ተጨማሪ" : "More"}</span>
        </button>
      </div>
    </nav>
  );
}
