"use client";

import { CalendarDays, ChartNoAxesColumn, ScanLine, Ticket } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@/lib/accounts";

const EVENTS = { href: "/", label: "Events", Icon: CalendarDays };
const TICKETS = { href: "/tickets", label: "My Tickets", Icon: Ticket };
const DASHBOARD = { href: "/dashboard", label: "Dashboard", Icon: ChartNoAxesColumn };
const SCANNER = { href: "/scan", label: "Scanner", Icon: ScanLine };

const LINKS: Record<Role, (typeof EVENTS)[]> = {
  fan: [EVENTS, TICKETS],
  organiser: [DASHBOARD, SCANNER, EVENTS],
  staff: [SCANNER, EVENTS],
};

export function Nav({ role }: { role: Role }) {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:static md:gap-1 md:border-0 md:pb-0">
      {LINKS[role].map(({ href, label, Icon }) => {
        const current = href === "/" ? path === "/" || path.startsWith("/events") : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className={`flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-bold whitespace-nowrap md:min-h-11 md:flex-row md:gap-2 md:px-3 md:text-sm ${current ? "text-accent" : "text-muted hover:text-ink"}`}
          >
            <Icon size={22} aria-hidden /> {label}
          </Link>
        );
      })}
    </nav>
  );
}
