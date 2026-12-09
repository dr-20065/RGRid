import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Activity, LayoutDashboard, Map, Menu, Siren, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

const NAV = [
  { page: 1, label: "Main Dashboard", icon: LayoutDashboard, to: null },
  { page: 2, label: "Emergency Response", icon: Siren, to: null },
  { page: 3, label: "City Monitoring", icon: Map, to: "/city-monitoring" as const },
];

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid size-9 place-items-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
        <Zap className="size-5" strokeWidth={2.5} />
      </div>
      <div className="leading-tight">
        <div className="text-base font-extrabold tracking-tight text-sidebar-accent-foreground">ResQGrid</div>
        <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-sidebar-muted">Emergency & Power Ops</div>
      </div>
    </div>
  );
}

function NavList() {
  return (
    <nav className="flex flex-col gap-1">
      <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-muted">Operations</div>
      {NAV.map((item) =>
        item.to ? (
          <Link
            key={item.label}
            to={item.to}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent"
            activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground ring-1 ring-sidebar-border" }}
          >
            <item.icon className="size-4" />
            <span className="flex-1">{item.label}</span>
            <span className="text-[10px] text-sidebar-muted">P{item.page}</span>
          </Link>
        ) : (
          <div
            key={item.label}
            title="This page is not part of this project yet"
            className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-muted"
          >
            <item.icon className="size-4" />
            <span className="flex-1">{item.label}</span>
            <span className="text-[10px]">P{item.page}</span>
          </div>
        ),
      )}
    </nav>
  );
}

function SidebarBody() {
  return (
    <div className="flex h-full flex-col gap-8 bg-sidebar p-5 text-sidebar-foreground">
      <Brand />
      <NavList />
      <div className="mt-auto rounded-xl border border-sidebar-border bg-sidebar-accent/60 p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-sidebar-accent-foreground">
          <Activity className="size-3.5 text-status-normal" /> Grid feed online
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-sidebar-muted">
          Visakhapatnam region · simulated telemetry for demonstration
        </p>
      </div>
      <div className="flex items-center gap-3 border-t border-sidebar-border pt-4">
        <div className="grid size-9 place-items-center rounded-full bg-sidebar-accent text-xs font-bold text-sidebar-accent-foreground">
          EO
        </div>
        <div className="leading-tight">
          <div className="text-sm font-semibold text-sidebar-accent-foreground">Emergency Officer</div>
          <div className="text-[11px] text-sidebar-muted">GVMC Control Room</div>
        </div>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-background">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">
        <SidebarBody />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between bg-sidebar px-4 py-3 lg:hidden">
          <Brand />
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className={cn("w-72 border-sidebar-border p-0")}>
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <SidebarBody />
            </SheetContent>
          </Sheet>
        </header>
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
